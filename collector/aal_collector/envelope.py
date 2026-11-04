"""Canonical envelope construction (contracts/event-envelope.schema.json, EVENTS.md)."""
from __future__ import annotations

import hashlib
import json
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from . import SCHEMA_VERSION

UTC = timezone.utc

ENVELOPE_ORDER = [
    "schema_version", "event_id", "tenant_id", "source_system", "source_event_id", "event_type",
    "occurred_at", "observed_at", "agent", "run", "actor", "tool", "object", "action", "approval", "cost",
    "outcome", "attributes", "correlation", "sensitivity", "redactions", "provenance",
]


def event_id(tenant_id: str, source_system: str, source_event_id: str) -> str:
    digest = hashlib.sha256(("%s|%s|%s" % (tenant_id, source_system, source_event_id)).encode("utf-8")).hexdigest()
    return "evt_" + digest[:32]


def canonical_json(obj: Any) -> str:
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def raw_digest(raw: Any) -> str:
    return "sha256:" + hashlib.sha256(canonical_json(raw).encode("utf-8")).hexdigest()


def iso(dt: datetime) -> str:
    """ISO-8601 UTC with millisecond precision and Z."""
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=UTC)
    dt = dt.astimezone(UTC)
    return dt.strftime("%Y-%m-%dT%H:%M:%S") + ".%03dZ" % (dt.microsecond // 1000)


def parse_iso(text: str) -> datetime:
    """Parse ISO timestamps with Z / offsets / no zone (treated as UTC)."""
    s = text.strip()
    if s.endswith("Z") or s.endswith("z"):
        s = s[:-1] + "+00:00"
    if "." in s:
        head, rest = s.split(".", 1)
        frac = ""
        i = 0
        while i < len(rest) and rest[i].isdigit():
            frac += rest[i]
            i += 1
        s = head + "." + (frac + "000000")[:6] + rest[i:]
    dt = datetime.fromisoformat(s)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=UTC)
    return dt.astimezone(UTC)


def from_unix_nanos(n: int) -> datetime:
    return datetime(1970, 1, 1, tzinfo=UTC) + timedelta(microseconds=int(n) // 1000)


def strip_none(d: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    if d is None:
        return None
    out = {k: v for k, v in d.items() if v is not None}
    return out or None


class EventBuilder:
    """Accumulates one canonical event. Optional blocks that are None are omitted from the output."""

    def __init__(self, ctx, adapter, event_type: str, source_event_id: str, occurred_at: datetime, raw: Any):
        self.ctx = ctx
        self.adapter = adapter
        self.event_type = event_type
        self.source_event_id = str(source_event_id)
        self.occurred_at = occurred_at
        self.raw = raw
        self.blocks: Dict[str, Any] = {}
        self.attributes: Dict[str, Any] = {}
        self.hints: Dict[str, Any] = {}
        self._redactions: List[Dict[str, str]] = []
        self._sensitivity: List[str] = []

    # -- mutation helpers ---------------------------------------------------------------------------
    def set(self, block: str, value: Optional[Dict[str, Any]]):
        self.blocks[block] = value
        return self

    def attr(self, key: str, value: Any):
        if value is not None and value != "":
            self.attributes[key] = value
        return self

    def hint(self, key: str, value: Any):
        if value is not None and value != "":
            self.hints[key] = value
        return self

    def redact(self, field: str, action: str):
        entry = {"field": field, "action": action}
        if entry not in self._redactions:
            self._redactions.append(entry)
        return self

    def sensitive(self, *tags: str):
        for t in tags:
            if t not in self._sensitivity:
                self._sensitivity.append(t)
        return self

    # -- output ---------------------------------------------------------------------------------------
    def build(self) -> Dict[str, Any]:
        ctx = self.ctx
        source_system = self.adapter.source_system
        attributes = ctx.redactor.enforce_allow_list(self.attributes, self)
        env: Dict[str, Any] = {
            "schema_version": SCHEMA_VERSION,
            "event_id": event_id(ctx.tenant_id, source_system, self.source_event_id),
            "tenant_id": ctx.tenant_id,
            "source_system": source_system,
            "source_event_id": self.source_event_id,
            "event_type": self.event_type,
            "occurred_at": iso(self.occurred_at),
            "observed_at": iso(ctx.observed_at(self.occurred_at)),
        }
        for block in ("agent", "run", "actor", "tool", "object", "action", "approval", "cost", "outcome"):
            value = strip_none(self.blocks.get(block))
            if value is not None:
                env[block] = value
        if attributes:
            env["attributes"] = attributes
        if self.hints:
            env["correlation"] = {"hints": dict(self.hints)}
        env["sensitivity"] = sorted(self._sensitivity)
        env["redactions"] = list(self._redactions)
        env["provenance"] = {
            "collector_id": ctx.collector_id,
            "adapter": self.adapter.name,
            "adapter_version": self.adapter.version,
            "raw_digest": raw_digest(self.raw),
        }
        return {k: env[k] for k in ENVELOPE_ORDER if k in env}
