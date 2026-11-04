"""Tool catalogue (EVENTS.md) shared by the agent-runtime adapters.

Adapters extract a small set of normalised *facts* from source-native tool arguments / results and this
module turns them into the canonical tool / object / action / attributes blocks, so both runtimes follow
exactly the same rules.
"""
from __future__ import annotations

from typing import Any, Dict, Optional

from .redact import code_or_none, parse_amount

# tool_id -> (operation_class, object.system, object.type, intent)
CATALOGUE = {
    "mail.read_message": ("read", "mail", "email", "read_trigger_email"),
    "mail.send_message": ("send", "mail", "email", "request_missing_information"),
    "sheets.append_row": ("write", "sheets", "sheet_row", "log_invoice_in_tracker"),
    "erp.lookup_vendor": ("read", "erp", "vendor", "verify_vendor"),
    "erp.create_vendor": ("write", "erp", "vendor", "create_vendor_master_record"),
    "erp.update_vendor": ("write", "erp", "vendor", "update_vendor_bank_details"),
    "erp.park_invoice": ("write", "erp", "invoice_doc", "park_invoice_for_approval"),
    "erp.post_invoice": ("write", "erp", "invoice_doc", "post_invoice"),
    "approval.request": ("write", "approvals", "approval", "request_approval"),
    "workflow.escalate_to_human": ("write", "approvals", "task", "escalate_to_human"),
    "agent.delegate": ("compute", "agent", "run", "delegate_to_agent"),
}

APPROVAL_TYPES = {
    "invoice_amount": "invoice_amount", "invoiceapproval": "invoice_amount",
    "bank_change": "bank_change", "bankdetailchange": "bank_change",
    "manual_handling": "manual_handling", "exceptionhandling": "manual_handling",
}


def approval_type(raw: Any) -> Optional[str]:
    if raw is None:
        return None
    return APPROVAL_TYPES.get(str(raw).strip().lower().replace(" ", ""))


def doc_ref(company_code: Any, doc_no: Any) -> Optional[str]:
    if not company_code or not doc_no:
        return None
    return "%s-%s" % (str(company_code).strip().upper(), str(doc_no).strip())


def apply_tool_call(ev, tool_id: str, facts: Dict[str, Any], returns_refs: bool, result: str,
                    error: Optional[str] = None):
    """Fill tool/object/action/attributes on an EventBuilder for a tool.call event.

    facts keys (all optional): vendor_id, supplier_invoice_number, amount, amount_decimal, company_code,
    invoice_class, message_id, sent_message_id, recipients, iban_old, iban_new, workbook, row, doc_number,
    task_id, approval_type, reason, child_run_id, child_agent_id, attempt.
    `returns_refs` is False for runtimes whose tool results carry no system-of-record ids (vendor platform).
    """
    red = ev.ctx.redactor
    spec = CATALOGUE.get(tool_id)
    if spec is None:
        ev.set("tool", {"tool_id": tool_id, "operation": tool_id.split(".", 1)[-1], "operation_class": "compute"})
        ev.set("action", {"intent": None, "result": result, "error": error})
        return False
    op_class, system, otype, intent = spec
    f = facts
    ref = None
    external_ref = None
    vendor_id = f.get("vendor_id")
    vendor_id = str(vendor_id).strip() if vendor_id not in (None, "") else None
    cc = f.get("company_code")
    invoice_key = red.invoice_key(vendor_id, f.get("supplier_invoice_number"))
    amount = parse_amount(f.get("amount"), f.get("amount_decimal")) if f.get("amount") is not None else None

    if f.get("supplier_invoice_number"):
        ev.redact("supplier_invoice_number", "hashed")

    if tool_id == "mail.read_message":
        ref = red.message_ref(f.get("message_id"))
        ev.attr("message_ref", ref)
        if f.get("message_id"):
            ev.redact("message_id", "hashed")
    elif tool_id == "mail.send_message":
        if returns_refs and f.get("sent_message_id"):
            ref = red.message_ref(f.get("sent_message_id"))
            ev.attr("message_ref", ref)
            ev.redact("message_id", "hashed")
        recipients = f.get("recipients") or []
        if isinstance(recipients, str):
            recipients = [recipients]
        if recipients:
            ev.attr("recipient_domain", red.recipient_domain(recipients[0]))
            ev.redact("recipient", "masked")
    elif tool_id == "sheets.append_row":
        wb = f.get("workbook")
        if returns_refs and wb and f.get("row") not in (None, ""):
            ref = "%s!R%s" % (wb, f.get("row"))
            external_ref = ref
        ev.attr("workbook", wb)
        ev.attr("invoice_key", invoice_key)
        ev.attr("invoice_class", code_or_none(f.get("invoice_class")))
    elif tool_id in ("erp.lookup_vendor", "erp.create_vendor", "erp.update_vendor"):
        ref = vendor_id
        ev.attr("vendor_ref", vendor_id)
        ev.attr("entity", cc)
        if tool_id != "erp.lookup_vendor" and returns_refs:
            external_ref = vendor_id
        if tool_id == "erp.update_vendor" or (tool_id == "erp.create_vendor" and f.get("iban_new")):
            ev.attr("field", "bank_account")
            ev.attr("old_value_hash", red.iban_hash(f.get("iban_old")) if f.get("iban_old") else None)
            ev.attr("new_value_hash", red.iban_hash(f.get("iban_new")) if f.get("iban_new") else None)
            ev.redact("iban", "hashed")
    elif tool_id in ("erp.park_invoice", "erp.post_invoice"):
        dref = doc_ref(cc, f.get("doc_number")) if returns_refs else None
        ref = dref
        external_ref = dref
        ev.attr("invoice_key", invoice_key)
        ev.attr("vendor_ref", vendor_id)
        ev.attr("amount_eur", amount)
        ev.attr("invoice_class", code_or_none(f.get("invoice_class")))
        ev.attr("entity", cc)
    elif tool_id in ("approval.request", "workflow.escalate_to_human"):
        if returns_refs and f.get("task_id"):
            ref = str(f["task_id"])
            external_ref = ref
        atype = "manual_handling" if tool_id == "workflow.escalate_to_human" else approval_type(f.get("approval_type"))
        ev.attr("approval_type", atype)
        ev.attr("invoice_key", invoice_key)
        ev.attr("vendor_ref", vendor_id)
        ev.attr("amount_eur", amount)
        ev.attr("entity", cc)
        if tool_id == "workflow.escalate_to_human":
            ev.attr("reason", code_or_none(f.get("reason")))
        if atype == "bank_change":
            ev.attr("field", "bank_account")
            if f.get("iban_new"):
                ev.attr("new_value_hash", red.iban_hash(f.get("iban_new")))
                ev.redact("iban", "hashed")
    elif tool_id == "agent.delegate":
        ref = f.get("child_run_id")
        external_ref = ref
        ev.attr("child_run_id", ref)
        ev.attr("child_agent_id", f.get("child_agent_id"))

    if f.get("attempt") not in (None, "", 1, "1"):
        try:
            ev.attr("attempt", int(f.get("attempt")))
        except (TypeError, ValueError):
            pass

    if amount is not None or invoice_key or system in ("erp", "approvals"):
        ev.sensitive("financial")

    ev.set("tool", {"tool_id": tool_id, "operation": tool_id.split(".", 1)[1], "operation_class": op_class})
    ev.set("object", {"system": system, "type": otype, "ref": ref})
    ev.set("action", {"intent": intent, "result": result, "external_ref": external_ref, "error": error})
    return True
