"""In-house orchestrator: OpenTelemetry GenAI-style spans (JSON lines, one file per day).

invoke_agent span -> run.started + run.completed, chat span -> model.call, execute_tool span -> tool.call.
run_id = "run_" + trace_id. Child runs carry app.parent_trace_id: a 32-hex trace id (orchestrator parent)
maps to run_<id>, anything else (vendor platform session id) maps to vps_<id>.
"""
from __future__ import annotations

import json
import re
from typing import Any, Dict, Optional

from ..catalogue import apply_tool_call
from ..envelope import from_unix_nanos
from ..redact import EMAIL_IN_TEXT_RE, code_or_none
from . import Adapter, Unit

TRACE_ID_RE = re.compile(r"^[0-9a-f]{32}$")
RUN_STATUSES = ("completed", "escalated", "failed")


def parent_run_id(parent_ref: Optional[str]) -> Optional[str]:
    if not parent_ref:
        return None
    p = str(parent_ref).strip()
    if TRACE_ID_RE.match(p.lower()):
        return "run_" + p.lower()
    return "vps_" + p


def _json(value) -> Dict[str, Any]:
    if isinstance(value, dict):
        return value
    if not value:
        return {}
    try:
        parsed = json.loads(value)
    except (TypeError, ValueError):
        return {}
    return parsed if isinstance(parsed, dict) else {}


def error_code(message: Optional[str]) -> Optional[str]:
    """Keep only a machine code from a free-text status message ('extraction_error: ...' -> 'extraction_error')."""
    if not message:
        return None
    head = str(message).split(":", 1)[0].strip()
    return code_or_none(head.lower()) or "error"


class OrchestratorSpansAdapter(Adapter):
    name = "orchestrator_spans"
    source_system = "agent_runtime.orchestrator"
    file_pattern = "spans-*.jsonl"

    def iter_units(self):
        spans = []
        for path in self.files():
            with open(path, "r", encoding="utf-8") as fh:
                for line in fh:
                    line = line.strip()
                    if line:
                        spans.append(json.loads(line))
        roots = {}
        for s in spans:
            if not s.get("parent_span_id") and (s.get("attributes") or {}).get("gen_ai.operation.name") == "invoke_agent":
                roots[s["trace_id"]] = s
        for s in spans:
            yield self.unit(s, roots.get(s.get("trace_id")))

    # ------------------------------------------------------------------------------------------------
    def context(self, span, root):
        attrs = span.get("attributes") or {}
        rattrs = (root or {}).get("attributes") or {}
        agent_id = attrs.get("gen_ai.agent.id") or rattrs.get("gen_ai.agent.id") or \
            (span.get("resource") or {}).get("service.name")
        version = (span.get("resource") or {}).get("service.version")
        meta = self.ctx.config.agents.get(agent_id) or {}
        initiating = self.ctx.identities.resolve("orchestrator", rattrs.get("enduser.id"))
        if meta.get("identity") == "delegated":
            effective, id_type = initiating.id, "delegated_user"
        else:
            effective, id_type = "agent:%s" % agent_id, "agent_service_principal"
        return {
            "agent": {"agent_id": agent_id, "agent_version": version, "platform": "orchestrator"},
            "run_id": "run_" + span["trace_id"],
            "parent_run_id": parent_run_id(rattrs.get("app.parent_trace_id")),
            "initiating": initiating,
            "effective": effective,
            "identity_type": id_type,
            "entity": rattrs.get("app.entity") or meta.get("entity"),
        }

    def unit(self, span, root):
        attrs = span.get("attributes") or {}
        op = attrs.get("gen_ai.operation.name")
        label = "%s %s" % (span.get("name"), span.get("span_id"))
        if root is None and op != "invoke_agent":
            return Unit(span, [], label, skipped="orphan span (no invoke_agent root in export)")
        c = self.context(span, root or span)
        if op == "invoke_agent":
            return Unit(span, [self.run_started(span, c), self.run_completed(span, c)], label)
        if op == "chat":
            return Unit(span, [self.model_call(span, c)], label)
        if op == "execute_tool":
            return Unit(span, [self.tool_call(span, c)], label)
        return Unit(span, [], label, skipped="unsupported span operation %r" % op)

    def _actor(self, ev, c):
        ev.set("actor", {"initiating_user_id": c["initiating"].id, "effective_identity": c["effective"],
                         "identity_type": c["identity_type"]})
        if c["initiating"].raw:
            ev.redact("enduser.id", "masked")
            ev.sensitive("pii")

    def run_started(self, span, c):
        attrs = span.get("attributes") or {}
        ev = self.event("run.started", "%s:%s:start" % (span["trace_id"], span["span_id"]),
                        from_unix_nanos(span["start_time_unix_nano"]), span)
        ev.set("agent", c["agent"])
        ev.set("run", {"run_id": c["run_id"], "parent_run_id": c["parent_run_id"]})
        self._actor(ev, c)
        trigger = attrs.get("app.trigger.type") or ("delegation" if c["parent_run_id"] else "mailbox")
        ev.attr("entity", c["entity"])
        ev.attr("trigger", code_or_none(trigger))
        ev.attr("invoice_class", code_or_none(attrs.get("app.invoice.class")))
        msgid = attrs.get("app.trigger.message_id")
        if msgid:
            ref = self.ctx.redactor.message_ref(msgid)
            ev.attr("message_ref", ref)
            if trigger == "mailbox":
                ev.set("object", {"system": "mail", "type": "email", "ref": ref})
            ev.redact("app.trigger.message_id", "hashed")
            ev.sensitive("pii")
        return ev

    def run_completed(self, span, c):
        attrs = span.get("attributes") or {}
        ev = self.event("run.completed", "%s:%s:end" % (span["trace_id"], span["span_id"]),
                        from_unix_nanos(span["end_time_unix_nano"]), span)
        ev.set("agent", c["agent"])
        ev.set("run", {"run_id": c["run_id"], "parent_run_id": c["parent_run_id"]})
        self._actor(ev, c)
        status = attrs.get("app.run.status")
        if status not in RUN_STATUSES:
            status = "failed" if (span.get("status") or {}).get("code") == "ERROR" else "completed"
        ev.attr("status", status)
        ev.attr("reason", code_or_none(attrs.get("app.run.reason")))
        ev.attr("entity", c["entity"])
        code = (span.get("status") or {}).get("code")
        ev.set("action", {"result": "failure" if code == "ERROR" else "success",
                          "error": error_code((span.get("status") or {}).get("message")) if code == "ERROR" else None})
        if code == "ERROR" and (span.get("status") or {}).get("message"):
            ev.redact("status.message", "truncated")
        return ev

    def model_call(self, span, c):
        attrs = span.get("attributes") or {}
        ev = self.event("model.call", "%s:%s" % (span["trace_id"], span["span_id"]),
                        from_unix_nanos(span["start_time_unix_nano"]), span)
        ev.set("agent", c["agent"])
        ev.set("run", {"run_id": c["run_id"], "parent_run_id": c["parent_run_id"], "step_id": span["span_id"]})
        model = attrs.get("gen_ai.request.model") or attrs.get("gen_ai.response.model")
        tin = int(attrs.get("gen_ai.usage.input_tokens") or 0)
        tout = int(attrs.get("gen_ai.usage.output_tokens") or 0)
        amount, price_ref = self.ctx.model_cost(model, tin, tout)
        ev.set("cost", {"amount": amount, "currency": "EUR", "basis": "metered", "model": model,
                        "input_tokens": tin, "output_tokens": tout, "price_ref": price_ref})
        ev.attr("purpose", code_or_none(attrs.get("app.purpose")))
        if attrs.get("app.attempt") not in (None, ""):
            ev.attr("attempt", int(attrs["app.attempt"]))
        code = (span.get("status") or {}).get("code")
        ev.set("action", {"result": "failure" if code == "ERROR" else "success",
                          "error": error_code((span.get("status") or {}).get("message")) if code == "ERROR" else None})
        if code == "ERROR" and (span.get("status") or {}).get("message"):
            ev.redact("status.message", "truncated")
        for key in ("gen_ai.input.messages", "gen_ai.output.messages", "gen_ai.prompt", "gen_ai.completion"):
            if key in attrs:
                ev.redact(key, "dropped")
        return ev

    def tool_call(self, span, c):
        attrs = span.get("attributes") or {}
        ev = self.event("tool.call", "%s:%s" % (span["trace_id"], span["span_id"]),
                        from_unix_nanos(span["start_time_unix_nano"]), span)
        ev.set("agent", c["agent"])
        ev.set("run", {"run_id": c["run_id"], "parent_run_id": c["parent_run_id"], "step_id": span["span_id"]})
        self._actor(ev, c)
        raw_args = attrs.get("gen_ai.tool.call.arguments")
        raw_result = attrs.get("gen_ai.tool.call.result")
        args = _json(raw_args)
        result = _json(raw_result)
        tool_id = attrs.get("gen_ai.tool.name") or span.get("name", "").replace("execute_tool ", "")
        status = span.get("status") or {}
        message = status.get("message") or ""
        if status.get("code") == "ERROR":
            outcome = "timeout" if re.search(r"time(d)?\s?out", message, re.I) else "failure"
            error = error_code(message)
        else:
            outcome, error = "success", None
        facts = self.facts(tool_id, args, result, c)
        apply_tool_call(ev, tool_id, facts, returns_refs=True, result=outcome, error=error)
        if raw_args is not None:
            ev.redact("gen_ai.tool.call.arguments", "dropped")
        if raw_result is not None:
            ev.redact("gen_ai.tool.call.result", "dropped")
        if error and message:
            ev.redact("status.message", "truncated")
        if EMAIL_IN_TEXT_RE.search("%s %s" % (raw_args or "", raw_result or "")):
            ev.sensitive("pii")
        return ev

    def facts(self, tool_id, args, result, c):
        values = args.get("values") if isinstance(args.get("values"), dict) else {}
        context = args.get("context") if isinstance(args.get("context"), dict) else {}
        child = result.get("child_trace_id")
        return {
            "vendor_id": args.get("vendor_id") or values.get("vendor_id") or result.get("vendor_id")
            or context.get("vendor_id"),
            "supplier_invoice_number": args.get("supplier_invoice_number") or values.get("supplier_invoice_no"),
            "amount": args.get("amount") if tool_id != "sheets.append_row" else None,
            "amount_decimal": self.source.get("amount_decimal", ","),
            "company_code": args.get("company_code") or result.get("company_code") or
            (c["entity"] if tool_id.startswith(("erp.", "approval.", "workflow.")) else None),
            "invoice_class": args.get("invoice_class"),
            "message_id": args.get("message_id"),
            "sent_message_id": result.get("message_id"),
            "recipients": args.get("to"),
            "iban_old": args.get("old_iban"),
            "iban_new": args.get("new_iban") or args.get("iban"),
            "workbook": args.get("workbook"),
            "row": result.get("row"),
            "doc_number": result.get("document_number"),
            "task_id": result.get("task_id"),
            "approval_type": args.get("type"),
            "reason": args.get("reason"),
            "child_run_id": ("run_" + child) if child else None,
            "child_agent_id": args.get("agent_id"),
            "attempt": args.get("attempt"),
        }
