"""SAP-like change documents (CDHDR/CDPOS flattened to CSV) -> one app.audit per CHANGENR.

Operation mapping:
  BELEG + I + BSTAT V              -> invoice_parked
  BELEG + I + BSTAT blank          -> invoice_posted
  BELEG + U + BSTAT V -> blank     -> parked_invoice_posted
  KRED  + I                        -> vendor_created
  KRED  + U                        -> vendor_updated (field bank_account when FNAME is IBAN/BANKN)
UDATE/UTIME are Europe/Berlin local time and are converted to UTC.
"""
from __future__ import annotations

import csv
import re
from collections import OrderedDict
from datetime import datetime, timezone

from zoneinfo import ZoneInfo

from ..catalogue import doc_ref
from ..redact import parse_amount
from . import Adapter, Unit

CHANNELS = {"RFC": "api", "DIALOG": "dialog", "BATCH": "batch"}
BANK_FIELDS = ("IBAN", "BANKN")


def belnr_from_objectid(objectid: str, bukrs: str) -> str:
    """OBJECTID for BELEG is MANDT(3)+BUKRS(4)+BELNR(10)+GJAHR(4); also accept a bare BELNR."""
    oid = (objectid or "").strip()
    m = re.match(r"^\d{3}%s(\d{10})\d{4}$" % re.escape(bukrs or ""), oid)
    if m:
        return m.group(1)
    if re.match(r"^\d{10}$", oid):
        return oid
    return oid


class ErpChangeLogAdapter(Adapter):
    name = "erp_change_log"
    source_system = "erp.change_log"
    file_pattern = "*.csv"

    def __init__(self, ctx, source):
        super().__init__(ctx, source)
        self.tz = ZoneInfo(source.get("timezone", "Europe/Berlin"))

    def files(self, pattern=None):
        files = super().files(pattern)
        return [f for f in files if not f.endswith("payment_run.csv")]

    def iter_units(self):
        for path in self.files("cdhdr_cdpos*.csv"):
            groups = OrderedDict()
            with open(path, "r", encoding="utf-8", newline="") as fh:
                for row in csv.DictReader(fh):
                    groups.setdefault(row["CHANGENR"], []).append(row)
            for changenr, rows in groups.items():
                yield self.unit(changenr, rows)

    def local_to_utc(self, udate, utime):
        naive = datetime.strptime("%s%s" % (udate.strip(), utime.strip().zfill(6)), "%Y%m%d%H%M%S")
        return naive.replace(tzinfo=self.tz).astimezone(timezone.utc)

    def unit(self, changenr, rows):
        h = rows[0]
        label = "CHANGENR %s %s %s" % (changenr, h.get("OBJECTCLAS"), h.get("TCODE"))
        objectclas = (h.get("OBJECTCLAS") or "").strip().upper()
        ind = (h.get("CHANGE_IND") or "").strip().upper()
        bstat = (h.get("BSTAT") or "").strip().upper()
        fnames = {(r.get("FNAME") or "").strip().upper(): r for r in rows}
        op = None
        if objectclas == "BELEG":
            if ind == "I":
                op = "invoice_parked" if bstat == "V" else "invoice_posted"
            elif ind == "U":
                b = fnames.get("BSTAT")
                if b and (b.get("VALUE_OLD") or "").strip().upper() == "V" and not (b.get("VALUE_NEW") or "").strip():
                    op = "parked_invoice_posted"
        elif objectclas == "KRED":
            op = {"I": "vendor_created", "U": "vendor_updated"}.get(ind)
        if op is None:
            return Unit(rows, [], label, skipped="unmapped change document")

        red = self.ctx.redactor
        bukrs = (h.get("BUKRS") or "").strip()
        lifnr = (h.get("LIFNR") or "").strip() or None
        ev = self.event("app.audit", changenr, self.local_to_utc(h["UDATE"], h["UTIME"]), rows)
        who = self.ctx.identities.resolve("erp", h.get("USERNAME"))
        ev.set("actor", {"effective_identity": who.id, "identity_type": who.system_of_record_type()})
        ev.set("tool", {"tool_id": "erp." + op, "operation": op, "operation_class": "write"})
        ev.set("action", {"result": "success"})
        ev.attr("entity", bukrs or None)
        ev.attr("channel", CHANNELS.get((h.get("CHANNEL") or "").strip().upper(), "unknown"))
        ev.attr("tcode", (h.get("TCODE") or "").strip() or None)
        ev.attr("vendor_ref", lifnr)
        ev.sensitive("financial")
        if who.kind in ("person", "unknown"):
            ev.sensitive("pii")

        if objectclas == "BELEG":
            belnr = belnr_from_objectid(h.get("OBJECTID"), bukrs)
            ev.set("object", {"system": "erp", "type": "invoice_doc", "ref": doc_ref(bukrs, belnr)})
            xblnr = (h.get("XBLNR") or "").strip()
            if xblnr:
                ev.attr("invoice_key", red.invoice_key(lifnr, xblnr))
                ev.redact("supplier_invoice_number", "hashed")
            if (h.get("WRBTR") or "").strip():
                ev.attr("amount_eur", parse_amount(h["WRBTR"], "."))
            if any((r.get("FNAME") or "").strip().upper() == "SGTXT" for r in rows):
                ev.redact("SGTXT", "dropped")
        else:
            ev.set("object", {"system": "erp", "type": "vendor", "ref": lifnr or (h.get("OBJECTID") or "").strip()})
            bank = fnames.get("IBAN") or fnames.get("BANKN")
            if bank is not None:
                ev.attr("field", "bank_account")
                old = (bank.get("VALUE_OLD") or "").strip()
                new = (bank.get("VALUE_NEW") or "").strip()
                ev.attr("old_value_hash", red.iban_hash(old) if old else None)
                ev.attr("new_value_hash", red.iban_hash(new) if new else None)
                ev.redact("iban", "hashed")
            for fname in ("NAME1", "STRAS", "STCEG", "BANKN"):
                if fname in fnames and not (fname == "BANKN" and "IBAN" not in fnames):
                    ev.redact(fname, "dropped")
            if op == "vendor_updated" and bank is None:
                ev.attr("field", (rows[0].get("FNAME") or "").strip().lower() or None)
        if h.get("USERNAME"):
            ev.redact("USERNAME", "masked")
        return Unit(rows, [ev], label)
