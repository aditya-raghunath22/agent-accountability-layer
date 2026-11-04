"""Workbook activity log (CSV) -> app.audit (row_appended).

Cell values never leave the network. If the source config declares the tracker column layout, the
vendor id + supplier invoice number cells are turned into the keyed `invoice_key` before being dropped.
"""
from __future__ import annotations

import csv
import json
import re

from ..envelope import parse_iso
from . import Adapter, Unit

EVENTS = {"rowappended": "row_appended", "row_appended": "row_appended", "rowsappended": "row_appended",
          "append": "row_appended"}
DEFAULT_COLUMNS = ["received_on", "vendor_id", "vendor_name", "supplier_invoice_no", "amount", "currency",
                   "invoice_class", "status"]
ROW_RE = re.compile(r"[A-Za-z]+(\d+)")


class SheetsActivityAdapter(Adapter):
    name = "sheets_activity"
    source_system = "sheets.workbook_audit"
    file_pattern = "*.csv"

    def __init__(self, ctx, source):
        super().__init__(ctx, source)
        self.columns = source.get("columns") or DEFAULT_COLUMNS
        keys = source.get("key_columns") or {}
        self.vendor_col = keys.get("vendor_id", "vendor_id")
        self.sin_col = keys.get("supplier_invoice_number", "supplier_invoice_no")

    def iter_units(self):
        for path in self.files():
            with open(path, "r", encoding="utf-8", newline="") as fh:
                for row in csv.DictReader(fh):
                    yield self.unit(row)

    def unit(self, row):
        label = "%s %s" % (row.get("event"), row.get("event_id"))
        operation = EVENTS.get(str(row.get("event", "")).strip().lower())
        if operation is None:
            return Unit(row, [], label, skipped="unsupported event")
        workbook = (row.get("workbook") or "").strip()
        rng = (row.get("range") or "").split("!", 1)[-1]
        m = ROW_RE.search(rng)
        ref = "%s!R%s" % (workbook, m.group(1)) if (workbook and m) else None
        ev = self.event("app.audit", row["event_id"], parse_iso(row["timestamp"]), row)
        who = self.ctx.identities.resolve("sheets", row.get("actor_email"))
        ev.set("actor", {"effective_identity": who.id, "identity_type": who.system_of_record_type()})
        ev.set("tool", {"tool_id": "sheets." + operation, "operation": operation, "operation_class": "write"})
        ev.set("object", {"system": "sheets", "type": "sheet_row", "ref": ref})
        ev.set("action", {"result": "success"})
        ev.attr("workbook", workbook or None)
        values = None
        try:
            values = json.loads(row.get("new_values") or "null")
        except ValueError:
            values = None
        if isinstance(values, list) and len(values) == len(self.columns):
            cells = dict(zip(self.columns, values))
            key = self.ctx.redactor.invoice_key(cells.get(self.vendor_col), cells.get(self.sin_col))
            ev.attr("invoice_key", key)
            if cells.get(self.sin_col):
                ev.redact("supplier_invoice_number", "hashed")
        if row.get("new_values"):
            ev.redact("new_values", "dropped")
        if row.get("actor_email"):
            ev.redact("actor_email", "masked")
        ev.sensitive("financial", "pii")
        return Unit(row, [ev], label)
