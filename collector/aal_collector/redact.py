"""Redaction / minimisation primitives.

Every value that could identify a supplier invoice, bank account, mailbox item or person is either
dropped, reduced (e-mail -> domain) or replaced by a keyed hash (HMAC-SHA256 with the customer's salt,
which never leaves the network). The control plane can correlate hashes across sources but cannot
reverse them.
"""
from __future__ import annotations

import hashlib
import hmac
import json
import re
from typing import Any, Dict, List, Optional

ALLOWED_ATTRIBUTES = frozenset([
    "entity", "trigger", "message_ref", "invoice_key", "vendor_ref", "amount_eur", "invoice_class", "field",
    "old_value_hash", "new_value_hash", "recipient_domain", "channel", "tcode", "approval_type", "child_run_id",
    "child_agent_id", "status", "reason", "purpose", "period", "line_item", "allocation_hint", "payment_doc",
    "paid_on", "workbook", "attempt",
])

CODE_RE = re.compile(r"^[a-z][a-z0-9_]{0,63}$")
EMAIL_IN_TEXT_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}")
IBAN_IN_TEXT_RE = re.compile(r"\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]){11,30}\b")


class Redactor:
    def __init__(self, salt: str, policy: Dict[str, Any]):
        if not salt:
            raise ValueError("hash salt required")
        self._key = salt.encode("utf-8")
        self.policy = policy
        self.denylist = set(policy.get("extra_attribute_denylist") or [])

    # -- keyed hashes -------------------------------------------------------------------------------
    def hmac_hex(self, message: str) -> str:
        return hmac.new(self._key, message.encode("utf-8"), hashlib.sha256).hexdigest()

    def invoice_key(self, vendor_id: Any, supplier_invoice_number: Any) -> Optional[str]:
        """inv_ + 16 hex of HMAC(salt, "{vendor_id}|{supplier_invoice_number}") (normalised: trimmed, upper-case)."""
        if not self.policy.get("hash_supplier_invoice_numbers", True):
            return None
        v = norm_token(vendor_id)
        s = norm_token(supplier_invoice_number)
        if not v or not s:
            return None
        return "inv_" + self.hmac_hex("%s|%s" % (v, s))[:16]

    def iban_hash(self, iban: Any) -> Optional[str]:
        if not self.policy.get("hash_ibans", True):
            return None
        n = re.sub(r"\s+", "", str(iban or "")).upper()
        if not n:
            return None
        return "iban_" + self.hmac_hex("iban|" + n)[:12]

    def message_ref(self, internet_message_id: Any) -> Optional[str]:
        if not self.policy.get("hash_message_ids", True):
            return None
        n = str(internet_message_id or "").strip().strip("<>").strip().lower()
        if not n:
            return None
        return "msg_" + self.hmac_hex("msg|" + n)[:12]

    def recipient_domain(self, address: Any) -> Optional[str]:
        if not self.policy.get("email_domain_only", True):
            return None
        a = str(address or "").strip()
        if "<" in a and ">" in a:
            a = a[a.index("<") + 1:a.index(">")]
        if "@" not in a:
            return None
        domain = a.rsplit("@", 1)[1].strip().lower().rstrip(".>")
        return domain or None

    # -- allow-list enforcement ---------------------------------------------------------------------
    def enforce_allow_list(self, attributes: Dict[str, Any], builder=None) -> Dict[str, Any]:
        out: Dict[str, Any] = {}
        for key, value in attributes.items():
            allowed = key in ALLOWED_ATTRIBUTES and key not in self.denylist
            scalar = value is None or isinstance(value, (str, int, float, bool))
            if allowed and scalar:
                out[key] = value
            elif builder is not None:
                builder.redact("attributes.%s" % key, "dropped")
        return out

    # -- outbound DLP -------------------------------------------------------------------------------
    def dlp_findings(self, envelope: Dict[str, Any]) -> List[str]:
        if not self.policy.get("outbound_dlp_scan", True):
            return []
        text = json.dumps(envelope, ensure_ascii=False)
        findings = []
        if EMAIL_IN_TEXT_RE.search(text):
            findings.append("email_address")
        if IBAN_IN_TEXT_RE.search(text):
            findings.append("iban")
        return findings


def norm_token(v: Any) -> str:
    return re.sub(r"\s+", "", str(v if v is not None else "")).upper()


def code_or_none(v: Any) -> Optional[str]:
    """Pass through machine codes (e.g. escalation reasons); drop anything that looks like free text."""
    if v is None:
        return None
    s = str(v).strip()
    return s if CODE_RE.match(s) else None


def parse_amount(value: Any, decimal: Optional[str] = None) -> Optional[float]:
    """Parse amounts such as '12.450,00' (de), '12,450.00' (en), '-12450.00', 12450 -> float (2 dp).

    `decimal` forces the decimal separator ("," or "."); otherwise the last separator followed by
    exactly two digits wins, falling back to "," for European sources.
    """
    if value is None or isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return round(float(value), 2)
    s = str(value).strip().replace("\u00a0", "").replace(" ", "").replace("EUR", "").replace("\u20ac", "")
    if not s:
        return None
    neg = s.startswith("-") or s.endswith("-")
    s = s.strip("+-")
    if decimal is None:
        last = max(s.rfind(","), s.rfind("."))
        if last >= 0 and len(s) - last - 1 in (1, 2):
            decimal = s[last]
        elif "," in s and "." not in s and s.count(",") == 1 and len(s) - s.rfind(",") - 1 != 3:
            decimal = ","
        else:
            decimal = "." if s.count(".") == 1 and "," not in s and len(s) - s.rfind(".") - 1 != 3 else ","
    thousands = "." if decimal == "," else ","
    s = s.replace(thousands, "")
    if decimal == ",":
        s = s.replace(",", ".")
    try:
        number = float(s)
    except ValueError:
        return None
    return round(-number if neg else number, 2)
