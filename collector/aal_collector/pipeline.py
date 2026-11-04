"""Collection pipeline: adapters -> canonical envelope -> identity / redaction -> schema validation -> DLP."""
from __future__ import annotations

import json
import os
from collections import Counter, OrderedDict
from datetime import datetime, timezone
from typing import Any, Dict, Iterable, List, Optional

from .adapters import Unit, adapter_name, registry
from .config import Config
from .envelope import parse_iso
from .identity import IdentityResolver
from .redact import Redactor
from .schema import Validator


class Context:
    def __init__(self, config: Config):
        self.config = config
        self.tenant_id = config.tenant_id
        self.collector_id = config.collector_id
        self.redactor = Redactor(config.hash_salt, config.redaction)
        self.identities = IdentityResolver(config.identity_map, self.redactor)
        if config.collection_time:
            self.collection_time = parse_iso(config.collection_time)
        else:
            self.collection_time = datetime.now(timezone.utc)
        self.unpriced = Counter()
        models = (config.pricing or {}).get("models") or {}
        self.models = {k.lower(): v for k, v in models.items()}

    def observed_at(self, occurred: datetime) -> datetime:
        """When the collector read the record; never earlier than the record itself."""
        return occurred if occurred > self.collection_time else self.collection_time

    def model_cost(self, model: Optional[str], tokens_in: int, tokens_out: int):
        entry = self.models.get((model or "").lower())
        if entry is None and model:
            for name, e in self.models.items():
                if model.lower().startswith(name):
                    entry = e
                    break
        if entry is None:
            self.unpriced[model or "<none>"] += 1
            return 0.0, None
        amount = tokens_in * float(entry["input_per_1m_eur"]) / 1e6 + tokens_out * float(entry["output_per_1m_eur"]) / 1e6
        return round(amount, 6), entry.get("price_ref")


class SourceStats:
    def __init__(self, source_system: str, adapter: str):
        self.source_system = source_system
        self.adapter = adapter
        self.units = 0
        self.skipped = 0
        self.events = 0
        self.invalid = 0
        self.blocked = 0
        self.duplicates = 0


class CollectResult:
    def __init__(self):
        self.envelopes: List[Dict[str, Any]] = []
        self.sources: "OrderedDict[str, SourceStats]" = OrderedDict()
        self.event_types = Counter()
        self.by_source_type = Counter()
        self.redactions = Counter()
        self.failures: List[Dict[str, Any]] = []
        self.skip_reasons = Counter()
        self.unresolved: Dict[str, int] = {}
        self.unpriced: Dict[str, int] = {}

    @property
    def invalid(self) -> int:
        return sum(s.invalid for s in self.sources.values())

    @property
    def blocked(self) -> int:
        return sum(s.blocked for s in self.sources.values())


def build_adapters(ctx: Context, only: Optional[Iterable[str]] = None):
    reg = registry()
    wanted = None
    if only:
        wanted = set()
        for name in only:
            resolved = adapter_name(name)
            if resolved is None:
                raise ValueError("unknown source %r (use a source_system such as erp.change_log or an adapter name: %s)"
                                 % (name, ", ".join(sorted(reg))))
            wanted.add(resolved)
    adapters = []
    for src in ctx.config.sources:
        if not src.get("enabled", True):
            continue
        cls = reg.get(src["adapter"])
        if cls is None:
            raise ValueError("unknown adapter %r in config (known: %s)" % (src["adapter"], ", ".join(sorted(reg))))
        if wanted is not None and cls.name not in wanted:
            continue
        adapters.append(cls(ctx, src))
    return adapters


def finalize(ctx: Context, validator: Validator, builder):
    """Build one envelope and run the outbound gates. Returns (envelope, errors, dlp_findings)."""
    env = builder.build()
    errors = validator.errors(env)
    findings = ctx.redactor.dlp_findings(env) if not errors else []
    return env, errors, findings


def collect(config: Config, only: Optional[Iterable[str]] = None, validator: Optional[Validator] = None,
            max_failures: int = 50) -> CollectResult:
    ctx = Context(config)
    validator = validator or Validator.from_file(config.schema_path)
    result = CollectResult()
    seen = set()
    for adapter in build_adapters(ctx, only):
        stats = result.sources.setdefault(adapter.name, SourceStats(adapter.source_system, adapter.name))
        for unit in adapter.iter_units():
            stats.units += 1
            if not unit.events:
                stats.skipped += 1
                result.skip_reasons["%s: %s" % (adapter.source_system, unit.skipped or "no events")] += 1
                continue
            for builder in unit.events:
                env, errors, findings = finalize(ctx, validator, builder)
                if errors:
                    stats.invalid += 1
                    if len(result.failures) < max_failures:
                        result.failures.append({"source_system": adapter.source_system,
                                                "source_event_id": builder.source_event_id,
                                                "event_type": builder.event_type, "errors": errors})
                    continue
                if findings:
                    stats.blocked += 1
                    if len(result.failures) < max_failures:
                        result.failures.append({"source_system": adapter.source_system,
                                                "source_event_id": builder.source_event_id,
                                                "event_type": builder.event_type,
                                                "errors": ["outbound DLP: %s" % ", ".join(findings)]})
                    continue
                if env["event_id"] in seen:
                    stats.duplicates += 1
                    continue
                seen.add(env["event_id"])
                stats.events += 1
                result.envelopes.append(env)
                result.event_types[env["event_type"]] += 1
                result.by_source_type[(env["source_system"], env["event_type"])] += 1
                for r in env.get("redactions", []):
                    result.redactions[(r["field"], r["action"])] += 1
    result.envelopes.sort(key=lambda e: (e["occurred_at"], e["event_id"]))
    result.unresolved = dict(ctx.identities.unresolved)
    result.unpriced = dict(ctx.unpriced)
    return result


def write_jsonl(envelopes: List[Dict[str, Any]], path: str) -> None:
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as fh:
        for env in envelopes:
            fh.write(json.dumps(env, ensure_ascii=False, separators=(",", ":")) + "\n")


def print_summary(result: CollectResult, write) -> None:
    write("\nEvents per source_system\n")
    write("  %-32s %8s %8s %8s %8s %8s\n" % ("source_system", "records", "events", "skipped", "invalid", "blocked"))
    totals = [0, 0, 0, 0, 0]
    for s in result.sources.values():
        write("  %-32s %8d %8d %8d %8d %8d\n" % (s.source_system, s.units, s.events, s.skipped, s.invalid, s.blocked))
        for i, v in enumerate((s.units, s.events, s.skipped, s.invalid, s.blocked)):
            totals[i] += v
    write("  %-32s %8d %8d %8d %8d %8d\n" % tuple(["TOTAL"] + totals))

    write("\nEvents per event_type\n")
    for et, n in sorted(result.event_types.items()):
        write("  %-32s %8d\n" % (et, n))

    write("\nEvents per source_system x event_type\n")
    for (ss, et), n in sorted(result.by_source_type.items()):
        write("  %-32s %-20s %8d\n" % (ss, et, n))

    write("\nRedactions (field / action)                   events\n")
    for (field, action), n in sorted(result.redactions.items(), key=lambda x: (-x[1], x[0])):
        write("  %-36s %-9s %8d\n" % (field, action, n))

    if result.skip_reasons:
        write("\nRecords intentionally not exported\n")
        for reason, n in sorted(result.skip_reasons.items()):
            write("  %-70s %6d\n" % (reason, n))
    if result.unresolved:
        write("\nUnresolved identities (kept as raw:<source>:<value>)\n")
        for label, n in sorted(result.unresolved.items()):
            write("  %-50s %6d\n" % (label, n))
    if result.unpriced:
        write("\nModels without a price in config.pricing (cost.amount = 0)\n")
        for model, n in sorted(result.unpriced.items()):
            write("  %-50s %6d\n" % (model, n))

    write("\nValidation failures: %d   DLP-blocked: %d\n" % (result.invalid, result.blocked))
    for f in result.failures[:10]:
        write("  %s %s %s\n" % (f["source_system"], f["event_type"], f["source_event_id"]))
        for e in f["errors"][:5]:
            write("      - %s\n" % e)
