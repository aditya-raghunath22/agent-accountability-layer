"""Payment run items (CSV) -> outcome.updated.

The payment run file carries no supplier invoice number. If `invoice_index_path` points at the ERP change
log, the adapter looks up LIFNR + XBLNR of the invoice document inside the customer network and emits the
same keyed `invoice_key` as every other adapter; otherwise invoice_key is omitted and the control plane joins
via outcome.ref (= object.ref = "{BUKRS}-{BELNR}").
"""
from __future__ import annotations

import csv
from datetime import datetime, time, timezone

from zoneinfo import ZoneInfo

from ..catalogue import doc_ref
from ..redact import parse_amount
from .erp_change_log import belnr_from_objectid
from . import Adapter, Unit

STATUSES = {"PAID": "paid", "BLOCKED": "payment_blocked", "REVERSED": "reversed"}


class ErpPaymentsAdapter(Adapter):
    name = "erp_payments"
    source_system = "erp.payments"
    file_pattern = "payment_run*.csv"

    def __init__(self, ctx, source):
        super().__init__(ctx, source)
        self.tz = ZoneInfo(source.get("timezone", "Europe/Berlin"))
        hh, mm = (source.get("run_local_time") or "06:00").split(":")
        self.run_time = time(int(hh), int(mm))
        self.index = None

    def invoice_index(self):
        if self.index is not None:
            return self.index
        self.index = {}
        path = self.source.get("invoice_index_path")
        if not path:
            return self.index
        with open(path, "r", encoding="utf-8", newline="") as fh:
            for row in csv.DictReader(fh):
                if (row.get("OBJECTCLAS") or "").strip().upper() != "BELEG" or not (row.get("XBLNR") or "").strip():
                    continue
                bukrs = (row.get("BUKRS") or "").strip()
                ref = doc_ref(bukrs, belnr_from_objectid(row.get("OBJECTID"), bukrs))
                self.index.setdefault(ref, ((row.get("LIFNR") or "").strip(), row["XBLNR"].strip()))
        return self.index

    def iter_units(self):
        for path in self.files():
            with open(path, "r", encoding="utf-8", newline="") as fh:
                for row in csv.DictReader(fh):
                    yield self.unit(row)

    def unit(self, row):
        label = "payment %s %s-%s" % (row.get("LAUFD"), row.get("BUKRS"), row.get("BELNR"))
        status = STATUSES.get((row.get("STATUS") or "").strip().upper())
        if status is None:
            return Unit(row, [], label, skipped="unknown payment status")
        bukrs = (row.get("BUKRS") or "").strip()
        ref = doc_ref(bukrs, row.get("BELNR"))
        run_date = datetime.strptime(row["LAUFD"].strip(), "%Y%m%d").date()
        occurred = datetime.combine(run_date, self.run_time).replace(tzinfo=self.tz).astimezone(timezone.utc)
        sid = "%s:%s:%s:%s" % (row.get("LAUFD"), row.get("LAUFI"), bukrs, row.get("BELNR"))
        ev = self.event("outcome.updated", sid, occurred, row)
        ev.set("actor", {"effective_identity": "system:erp_payment_run", "identity_type": "system"})
        ev.set("object", {"system": "erp", "type": "invoice_doc", "ref": ref})
        ev.set("outcome", {"ref": ref, "status": status})
        ev.attr("entity", bukrs or None)
        ev.attr("vendor_ref", (row.get("LIFNR") or "").strip() or None)
        amount = parse_amount(row.get("RWBTR"), ".")
        ev.attr("amount_eur", abs(amount) if amount is not None else None)
        ev.attr("payment_doc", (row.get("VBLNR") or "").strip() or None)
        if status == "paid":
            ev.attr("paid_on", run_date.isoformat())
        key = self.invoice_index().get(ref)
        if key:
            ev.attr("invoice_key", self.ctx.redactor.invoice_key(key[0], key[1]))
        ev.sensitive("financial")
        return Unit(row, [ev], label)
