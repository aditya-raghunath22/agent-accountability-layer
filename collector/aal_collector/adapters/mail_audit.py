"""Microsoft-365-unified-audit-like mailbox audit (JSON lines) -> app.audit.

MailItemsAccessed -> mail_accessed (read), Send -> mail_sent (send). Subjects are dropped, message ids
hashed, recipients reduced to their domain, user ids resolved to canonical principals.
"""
from __future__ import annotations

import json

from ..envelope import parse_iso
from . import Adapter, Unit

OPERATIONS = {"mailitemsaccessed": ("mail_accessed", "read"), "send": ("mail_sent", "send")}


class MailAuditAdapter(Adapter):
    name = "mail_audit"
    source_system = "mail.exchange_audit"
    file_pattern = "*.jsonl"

    def iter_units(self):
        for path in self.files():
            with open(path, "r", encoding="utf-8") as fh:
                for line in fh:
                    line = line.strip()
                    if line:
                        yield self.unit(json.loads(line))

    def unit(self, rec):
        label = "%s %s" % (rec.get("Operation"), rec.get("Id"))
        op = OPERATIONS.get(str(rec.get("Operation", "")).lower())
        if op is None:
            return Unit(rec, [], label, skipped="unsupported operation")
        operation, op_class = op
        red = self.ctx.redactor
        item = rec.get("Item") or {}
        ev = self.event("app.audit", rec["Id"], parse_iso(rec["CreationTime"]), rec)
        who = self.ctx.identities.resolve("mail", rec.get("UserId"))
        ev.set("actor", {"effective_identity": who.id, "identity_type": who.system_of_record_type()})
        ref = red.message_ref(item.get("InternetMessageId"))
        ev.set("tool", {"tool_id": "mail." + operation, "operation": operation, "operation_class": op_class})
        ev.set("object", {"system": "mail", "type": "email", "ref": ref})
        ev.set("action", {"result": "success"})
        ev.attr("message_ref", ref)
        recipients = item.get("Recipients") or []
        if recipients:
            ev.attr("recipient_domain", red.recipient_domain(recipients[0]))
            ev.redact("Item.Recipients", "masked")
        if item.get("InternetMessageId"):
            ev.redact("Item.InternetMessageId", "hashed")
        if "Subject" in item:
            ev.redact("Item.Subject", "dropped")
        if rec.get("UserId"):
            ev.redact("UserId", "masked")
        if rec.get("MailboxOwnerUPN"):
            ev.redact("MailboxOwnerUPN", "dropped")
        if rec.get("ClientIPAddress"):
            ev.redact("ClientIPAddress", "dropped")
        ev.sensitive("pii")
        return Unit(rec, [ev], label)
