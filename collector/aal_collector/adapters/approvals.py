"""Approval / manual-handling tasks (JSON list) -> approval.requested + approval.decided."""
from __future__ import annotations

import json

from ..catalogue import approval_type
from ..envelope import parse_iso
from ..redact import code_or_none, parse_amount
from . import Adapter, Unit

DECISIONS = {"approved": "approved", "rejected": "rejected", "completed": "completed"}
OBJECT_TYPES = {"BKPF": "invoice_doc", "LFA1": "vendor"}


class ApprovalsAdapter(Adapter):
    name = "approvals"
    source_system = "approvals.workflow"
    file_pattern = "*.json"

    def iter_units(self):
        for path in self.files():
            with open(path, "r", encoding="utf-8") as fh:
                data = json.load(fh)
            tasks = data.get("tasks", []) if isinstance(data, dict) else data
            for task in tasks:
                yield self.unit(task)

    def unit(self, task):
        task_id = str(task["taskId"])
        label = "task %s %s" % (task_id, task.get("type"))
        red = self.ctx.redactor
        subject = task.get("subject") or {}
        meta = task.get("metadata") or {}
        otype = OBJECT_TYPES.get(str(subject.get("objectType", "")).upper())
        key = (subject.get("objectKey") or "").strip() or None
        obj = {"system": "erp", "type": otype, "ref": key} if otype else {"system": "approvals", "type": "task",
                                                                          "ref": task_id}
        atype = approval_type(task.get("type"))
        vendor_id = meta.get("vendorId") or (key if otype == "vendor" else None)
        entity = meta.get("companyCode") or (key.split("-", 1)[0] if otype == "invoice_doc" and key and "-" in key else None)
        assignee = self.ctx.identities.resolve("approvals", task.get("assignee"))

        def common(ev):
            ev.set("object", obj)
            ev.attr("approval_type", atype)
            ev.attr("entity", entity)
            ev.attr("vendor_ref", vendor_id)
            ev.attr("invoice_key", red.invoice_key(vendor_id, meta.get("supplierInvoiceNo")))
            if meta.get("amount") is not None:
                ev.attr("amount_eur", parse_amount(meta.get("amount"), "."))
            if atype == "manual_handling":
                ev.attr("reason", code_or_none(meta.get("reason")))
            if atype == "bank_change":
                ev.attr("field", "bank_account")
                if meta.get("iban"):
                    ev.attr("new_value_hash", red.iban_hash(meta["iban"]))
            if meta.get("supplierInvoiceNo"):
                ev.redact("metadata.supplierInvoiceNo", "hashed")
            if meta.get("iban"):
                ev.redact("metadata.iban", "hashed")
            if task.get("comment"):
                ev.redact("comment", "dropped")
            ev.redact("requestedBy", "masked")
            ev.redact("assignee", "masked")
            ev.sensitive("financial", "pii")

        events = []
        requester = self.ctx.identities.resolve("approvals", task.get("requestedBy"))
        req = self.event("approval.requested", "%s:requested" % task_id, parse_iso(task["requestedAt"]), task)
        req.set("actor", {"effective_identity": requester.id, "identity_type": requester.system_of_record_type()})
        req.set("approval", {"approval_id": task_id, "decision": "requested", "approver_id": assignee.id})
        common(req)
        events.append(req)

        decision = DECISIONS.get(str(task.get("status", "")).lower())
        if decision and task.get("decidedAt"):
            dec = self.event("approval.decided", "%s:decided" % task_id, parse_iso(task["decidedAt"]), task)
            dec.set("actor", {"effective_identity": assignee.id, "identity_type": assignee.system_of_record_type()})
            dec.set("approval", {"approval_id": task_id, "decision": decision, "approver_id": assignee.id})
            common(dec)
            events.append(dec)
        return Unit(task, events, label)
