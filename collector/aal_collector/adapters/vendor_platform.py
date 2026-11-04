"""Vendor agent platform: monthly session exports (sessions-YYYY-MM.json) + billing (billing-YYYY-MM.csv).

Session -> run.started / run.completed (cost = credits x credit price, basis metered).
Action  -> tool.call (delegated human identity, no system-of-record refs in results).
Billing "Platform fee" line -> cost.allocated (one per month, no run). Credit lines are not exported:
they are already reported per run on run.completed.
"""
from __future__ import annotations

import csv
import json
import os
from datetime import datetime

from ..catalogue import apply_tool_call
from ..envelope import UTC, parse_iso
from ..redact import EMAIL_IN_TEXT_RE, code_or_none, parse_amount
from . import Adapter, Unit

OPERATIONS = {
    ("outlook", "getemail"): "mail.read_message",
    ("outlook", "reademail"): "mail.read_message",
    ("outlook", "sendemail"): "mail.send_message",
    ("excel", "appendrow"): "sheets.append_row",
    ("sap", "getvendor"): "erp.lookup_vendor",
    ("sap", "createvendor"): "erp.create_vendor",
    ("sap", "updatevendor"): "erp.update_vendor",
    ("sap", "parkincominginvoice"): "erp.park_invoice",
    ("sap", "postincominginvoice"): "erp.post_invoice",
    ("approvals", "createapprovaltask"): "approval.request",
    ("approvals", "escalatetohuman"): "workflow.escalate_to_human",
    ("agents", "invokeagent"): "agent.delegate",
}
OUTCOMES = {"succeeded": "success", "failed": "failure", "timedout": "timeout"}
SESSION_STATUS = {"resolved": "completed", "escalated": "escalated", "failed": "failed"}


class VendorPlatformAdapter(Adapter):
    name = "vendor_platform"
    source_system = "agent_runtime.vendor_platform"

    def __init__(self, ctx, source):
        super().__init__(ctx, source)
        self.names = {}
        for agent_id, meta in (ctx.config.agents or {}).items():
            for n in [meta.get("vendor_agent_name")] + list(meta.get("vendor_agent_names") or []):
                if n:
                    self.names[n.strip().lower()] = agent_id
        vp = (ctx.config.pricing or {}).get("vendor_platform") or {}
        self.credit_price = float(vp.get("credit_price_eur", 0.0))
        self.credit_price_ref = vp.get("price_ref")

    def agent_id(self, name):
        if not name:
            return "unmapped:vendor_platform"
        return self.names.get(name.strip().lower()) or "unmapped:%s" % name.strip()

    def files(self, pattern=None):
        files = super().files(pattern)
        if os.path.isfile(self.path) and pattern:
            ext = os.path.splitext(pattern)[1]
            files = [f for f in files if f.endswith(ext)]
        return files

    def iter_units(self):
        for path in self.files("sessions-*.json"):
            with open(path, "r", encoding="utf-8") as fh:
                data = json.load(fh)
            sessions = data.get("sessions", []) if isinstance(data, dict) else data
            for session in sessions:
                yield from self.session_units(session)
        for path in self.files("billing-*.csv"):
            with open(path, "r", encoding="utf-8", newline="") as fh:
                for row in csv.DictReader(fh):
                    yield self.billing_unit(row)

    # ------------------------------------------------------------------------------------------------
    def session_units(self, session):
        header = {k: v for k, v in session.items() if k != "actions"}
        sid = session["sessionId"]
        agent_id = self.agent_id(session.get("agentName"))
        meta = self.ctx.config.agents.get(agent_id) or {}
        entity = meta.get("entity")
        agent = {"agent_id": agent_id, "agent_version": session.get("agentVersion"), "platform": "vendor_platform"}
        run = {"run_id": "vps_" + sid}
        person = self.ctx.identities.resolve("vendor_platform", session.get("onBehalfOf"))
        actor = {"initiating_user_id": person.id, "effective_identity": person.id,
                 "identity_type": "delegated_user" if person.kind == "person" else "unknown"}
        actions = session.get("actions") or []

        started = self.event("run.started", "%s:start" % sid, parse_iso(session["startedAt"]), header)
        started.set("agent", agent).set("run", run).set("actor", actor)
        trigger = session.get("trigger") or {}
        started.attr("entity", entity)
        started.attr("trigger", "mailbox" if trigger.get("type") == "email" else code_or_none(trigger.get("type")))
        if trigger.get("internetMessageId"):
            ref = self.ctx.redactor.message_ref(trigger["internetMessageId"])
            started.attr("message_ref", ref)
            started.set("object", {"system": "mail", "type": "email", "ref": ref})
            started.redact("trigger.internetMessageId", "hashed")
        if session.get("onBehalfOf"):
            started.redact("onBehalfOf", "masked")
        started.sensitive("pii")

        ended_at = session.get("endedAt") or session["startedAt"]
        completed = self.event("run.completed", "%s:end" % sid, parse_iso(ended_at), header)
        completed.set("agent", agent).set("run", run).set("actor", actor)
        status = SESSION_STATUS.get(str(session.get("status", "")).lower(), "failed")
        completed.attr("status", status)
        completed.attr("entity", entity)
        reasons = [code_or_none((a.get("inputs") or {}).get("reason")) for a in actions
                   if str(a.get("operation", "")).lower() == "escalatetohuman"]
        if status != "completed" and reasons:
            completed.attr("reason", reasons[-1])
        credits = session.get("creditsConsumed")
        if credits is not None:
            completed.set("cost", {"amount": round(float(credits) * self.credit_price, 6), "currency": "EUR",
                                   "basis": "metered", "credits": float(credits), "price_ref": self.credit_price_ref})
        if session.get("onBehalfOf"):
            completed.redact("onBehalfOf", "masked")
        completed.sensitive("pii")

        yield Unit(header, [started, completed], "session %s" % sid)

        attempts = {}
        for action in actions:
            prev = action.get("retryOf")
            attempts[action.get("actionId")] = attempts.get(prev, 1) + 1 if prev else 1
            yield self.action_unit(session, action, agent, run, actor, entity, attempts[action.get("actionId")])

    def action_unit(self, session, action, agent, run, actor, entity, attempt):
        sid = session["sessionId"]
        aid = action.get("actionId")
        label = "action %s %s.%s" % (aid, action.get("connector"), action.get("operation"))
        tool_id = OPERATIONS.get((str(action.get("connector", "")).lower(), str(action.get("operation", "")).lower()))
        if tool_id is None:
            return Unit(action, [], label, skipped="unmapped connector operation")
        ev = self.event("tool.call", "%s:%s" % (sid, aid), parse_iso(action["at"]), action)
        ev.set("agent", agent).set("run", dict(run, step_id=aid)).set("actor", actor)
        inputs = action.get("inputs") or {}
        outputs = action.get("outputs") or {}
        row = inputs.get("row") if isinstance(inputs.get("row"), dict) else {}
        child = outputs.get("childTraceId")
        system_tool = tool_id.startswith(("erp.", "approval.", "workflow."))
        facts = {
            "vendor_id": inputs.get("vendorId") or row.get("vendor_id"),
            "supplier_invoice_number": inputs.get("supplierInvoiceNo") or row.get("supplier_invoice_no"),
            "amount": inputs.get("amount") if tool_id != "sheets.append_row" else None,
            "amount_decimal": self.source.get("amount_decimal", ","),
            "company_code": inputs.get("companyCode") or (entity if system_tool else None),
            "invoice_class": inputs.get("invoiceClass") or row.get("invoice_class"),
            "message_id": inputs.get("messageId"),
            "recipients": inputs.get("to"),
            "iban_old": inputs.get("oldIban"),
            "iban_new": inputs.get("newIban") or inputs.get("iban"),
            "workbook": inputs.get("workbook"),
            "approval_type": inputs.get("type"),
            "reason": inputs.get("reason"),
            "child_run_id": ("run_" + child) if child else None,
            "child_agent_id": inputs.get("agent"),
            "attempt": attempt,
        }
        result = OUTCOMES.get(str(action.get("outcome", "")).lower(), "unknown")
        error = None
        if result in ("failure", "timeout"):
            error = "timeout" if result == "timeout" else "failed"
        apply_tool_call(ev, tool_id, facts, returns_refs=False, result=result, error=error)
        if action.get("retryOf"):
            ev.hint("retry_of_step", action["retryOf"])
        ev.hint("source_operation", "%s.%s" % (action.get("connector"), action.get("operation")))
        if inputs:
            ev.redact("inputs", "dropped")
        if outputs:
            ev.redact("outputs", "dropped")
        if EMAIL_IN_TEXT_RE.search(json.dumps(action, ensure_ascii=False)):
            ev.sensitive("pii")
        return Unit(action, [ev], label)

    def billing_unit(self, row):
        label = "billing %s %s" % (row.get("invoice_id"), row.get("line_item"))
        if (row.get("line_item") or "").strip().lower() != "platform fee":
            return Unit(row, [], label, skipped="metered credits already reported per run (run.completed.cost)")
        invoice_date = datetime.strptime(row["invoice_date"].strip(), "%Y-%m-%d").replace(tzinfo=UTC)
        agent_id = self.agent_id(row.get("agent_name"))
        ev = self.event("cost.allocated", "%s:%s:%s" % (row.get("invoice_id"), row.get("line_item"), row.get("agent_name")),
                        invoice_date, row)
        ev.set("agent", {"agent_id": agent_id, "platform": "vendor_platform"})
        ev.set("cost", {"amount": parse_amount(row.get("amount_eur"), "."), "currency": "EUR", "basis": "allocated",
                        "price_ref": "platform-fee@%s" % row.get("period")})
        ev.attr("period", row.get("period"))
        ev.attr("line_item", "Platform fee")
        ev.attr("allocation_hint", "by_run_count")
        ev.sensitive("financial")
        return Unit(row, [ev], label)
