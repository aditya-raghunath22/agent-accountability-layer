"""aal-collector command line interface."""
from __future__ import annotations

import argparse
import json
import os
import sys

from . import __version__


def _out(s: str) -> None:
    sys.stdout.write(s)


def _err(s: str) -> None:
    sys.stdout.flush()
    sys.stderr.write(s)
    sys.stderr.flush()


def _load_config(path):
    from .config import Config, ConfigError
    try:
        return Config.load(path)
    except ConfigError as exc:
        _err("config error: %s\n" % exc)
        sys.exit(2)


def _rel(path):
    try:
        rel = os.path.relpath(path)
    except ValueError:
        return path
    return path if rel.startswith("..") else rel


def cmd_simulate(args) -> int:
    from .simulate import print_summary, simulate
    manifest = simulate(args.out, seed=args.seed)
    print_summary(manifest, args.out)
    return 0


def cmd_run(args) -> int:
    from .pipeline import collect, print_summary, write_jsonl
    config = _load_config(args.config)
    mode = "dry-run" if args.dry_run else ("spool only" if args.no_ship else "spool + ship")
    _out("aal-collector %s | tenant %s | collector %s | mode: %s\n" % (__version__, config.tenant_id,
                                                                    config.collector_id, mode))
    try:
        result = collect(config, only=args.source or None)
    except (FileNotFoundError, ValueError) as exc:
        _err("error: %s\n" % exc)
        return 2
    print_summary(result, _out)
    if result.invalid or result.blocked:
        _out("WARNING: %d invalid and %d DLP-blocked events were NOT exported.\n" % (result.invalid, result.blocked))

    if args.dry_run:
        out = config.dry_run_output
        write_jsonl(result.envelopes, out)
        _out("\nDry run: wrote %d outbound envelopes to %s (nothing spooled or shipped)\n"
             % (len(result.envelopes), _rel(out)))
        return 0

    from .spool import Spool
    spool = Spool(config.spool_path)
    inserted, ignored = spool.add(result.envelopes)
    _out("\nSpool %s: %d new events queued, %d already known (idempotent re-run)\n"
         % (_rel(config.spool_path), inserted, ignored))
    if args.no_ship:
        counts = spool.counts()
        _out("Not shipping (--no-ship). Spool: pending=%d sent=%d rejected=%d\n"
             % (counts["pending"], counts["sent"], counts["rejected"]))
        return 0
    return _ship(config, spool)


def _ship(config, spool) -> int:
    from .ship import Shipper, ShipError
    shipper = Shipper(config, spool, write=_out)
    _out("Shipping pending events to %s/api/v1/ingest (batch size %d)\n"
         % (config.control_plane["endpoint"], config.control_plane["batch_size"]))
    try:
        report = shipper.ship()
    except ShipError as exc:
        _err("error: %s\n" % exc)
        counts = spool.counts()
        _err("spool: pending=%d sent=%d rejected=%d\n" % (counts["pending"], counts["sent"], counts["rejected"]))
        return exc.exit_code
    _out("Shipped %d events in %d batches: accepted %d, duplicates %d, rejected %d\n"
         % (report["events"], report["batches"], report["accepted"], report["duplicates"], report["rejected"]))
    _out("Reconcile: POST %s/api/v1/reconcile\n" % config.control_plane["endpoint"])
    response = shipper.reconcile()
    if response is not None:
        _out(json.dumps(response, indent=2, ensure_ascii=False) + "\n")
    return 0


def cmd_ship(args) -> int:
    from .spool import Spool
    config = _load_config(args.config)
    spool = Spool(config.spool_path)
    return _ship(config, spool)


def cmd_status(args) -> int:
    from .spool import Spool
    config = _load_config(args.config)
    if not os.path.exists(config.spool_path):
        _out("spool %s does not exist yet (run `run` first)\n" % _rel(config.spool_path))
        return 0
    spool = Spool(config.spool_path)
    c = spool.counts()
    _out("spool %s\n" % _rel(config.spool_path))
    _out("  pending   %8d\n  sent      %8d\n  rejected  %8d\n" % (c["pending"], c["sent"], c["rejected"]))
    last = spool.last_ship()
    if last:
        _out("last ship activity: %s %s %s\n" % last)
    err = spool.last_error()
    _out("last error: %s\n" % ("%s %s %s" % err if err else "none"))
    for event_id, error in spool.rejected_sample(3):
        _out("  rejected %s: %s\n" % (event_id, (error or "")[:200]))
    return 0


def cmd_preview(args) -> int:
    from .adapters import adapter_name
    from .pipeline import Context, build_adapters, finalize
    from .schema import Validator
    config = _load_config(args.config)
    if adapter_name(args.source) is None:
        _err("unknown source %r\n" % args.source)
        return 2
    ctx = Context(config)
    validator = Validator.from_file(config.schema_path)
    adapters = build_adapters(ctx, [args.source])
    if not adapters:
        _err("source %r is not configured in %s\n" % (args.source, args.config))
        return 2
    shown = 0
    skipped = 0
    bar = "=" * 100
    for adapter in adapters:
        for unit in adapter.iter_units():
            if not unit.events:
                continue
            raw_text = json.dumps(unit.raw, indent=2, ensure_ascii=False)
            if args.match and args.match not in raw_text:
                continue
            if skipped < args.skip:
                skipped += 1
                continue
            shown += 1
            _out("%s\nRecord %d - %s - %s (adapter %s)\n%s\n" % (bar, shown, adapter.source_system, unit.label,
                                                                 adapter.name, bar))
            _out("\n--- RAW (stays in your network) " + "-" * 67 + "\n")
            _out(raw_text + "\n")
            for builder in unit.events:
                env, errors, findings = finalize(ctx, validator, builder)
                if errors:
                    status = "INVALID - would not be exported: " + "; ".join(errors)
                elif findings:
                    status = "BLOCKED by outbound DLP: " + ", ".join(findings)
                else:
                    status = "schema-valid, DLP clean"
                _out("\n--- EXPORTED (leaves your network) [%s | %s] " % (env["event_type"], status) + "-" * 10 + "\n")
                _out(json.dumps(env, indent=2, ensure_ascii=False) + "\n")
            _out("\n")
            if shown >= args.limit:
                return 0
    if shown == 0:
        _out("no matching records\n")
    return 0


def cmd_validate(args) -> int:
    from .schema import Validator
    validator = Validator.from_file(args.schema)
    bad = 0
    n = 0
    with open(args.file, "r", encoding="utf-8") as fh:
        for lineno, line in enumerate(fh, 1):
            if not line.strip():
                continue
            n += 1
            errors = validator.errors(json.loads(line))
            if errors:
                bad += 1
                if bad <= 10:
                    _out("line %d: %s\n" % (lineno, "; ".join(errors)))
    _out("%d events, %d invalid\n" % (n, bad))
    return 1 if bad else 0


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(prog="aal-collector",
                                     description="Agent Accountability Layer - customer-side collector")
    parser.add_argument("--version", action="version", version="aal-collector %s" % __version__)
    sub = parser.add_subparsers(dest="command")

    p = sub.add_parser("simulate", help="generate raw demo exports (Nordwind Logistics)")
    p.add_argument("--out", default="sample_sources")
    p.add_argument("--seed", type=int, default=42)
    p.set_defaults(func=cmd_simulate)

    p = sub.add_parser("run", help="read sources, normalise, redact, validate, spool and ship")
    p.add_argument("--config", required=True)
    p.add_argument("--dry-run", action="store_true", help="write envelopes to out/outbound.jsonl; no spool, no ship")
    p.add_argument("--no-ship", action="store_true", help="spool but do not ship")
    p.add_argument("--source", action="append", help="limit to a source (repeatable)")
    p.set_defaults(func=cmd_run)

    p = sub.add_parser("preview", help="show RAW record vs EXPORTED envelope side by side")
    p.add_argument("--config", required=True)
    p.add_argument("--source", required=True, help="source_system (e.g. erp.change_log) or adapter name")
    p.add_argument("--limit", type=int, default=2)
    p.add_argument("--skip", type=int, default=0, help="skip the first N matching records")
    p.add_argument("--match", help="only records whose raw JSON contains this text (e.g. KRED, TimedOut)")
    p.set_defaults(func=cmd_preview)

    p = sub.add_parser("ship", help="flush pending spool events to the control plane")
    p.add_argument("--config", required=True)
    p.set_defaults(func=cmd_ship)

    p = sub.add_parser("status", help="spool counts and last error")
    p.add_argument("--config", required=True)
    p.set_defaults(func=cmd_status)

    p = sub.add_parser("validate", help="validate a JSONL file of envelopes against the contract schema")
    p.add_argument("--file", required=True)
    p.add_argument("--schema", default=None)
    p.set_defaults(func=cmd_validate)

    args = parser.parse_args(argv)
    if not getattr(args, "func", None):
        parser.print_help()
        return 2
    try:
        return args.func(args)
    except BrokenPipeError:
        # output piped into `head` etc.
        devnull = os.open(os.devnull, os.O_WRONLY)
        os.dup2(devnull, sys.stdout.fileno())
        return 0


if __name__ == "__main__":
    sys.exit(main())
