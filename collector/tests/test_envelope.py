import hashlib
import unittest
from datetime import datetime, timezone

from aal_collector.config import DEFAULT_REDACTION
from aal_collector.envelope import event_id, iso, parse_iso, raw_digest
from aal_collector.redact import Redactor, parse_amount


class EnvelopeHelpersTest(unittest.TestCase):
    def test_event_id_is_deterministic_and_follows_contract(self):
        a = event_id("nordwind", "erp.change_log", "0004410001")
        b = event_id("nordwind", "erp.change_log", "0004410001")
        expected = "evt_" + hashlib.sha256(b"nordwind|erp.change_log|0004410001").hexdigest()[:32]
        self.assertEqual(a, b)
        self.assertEqual(a, expected)
        self.assertNotEqual(a, event_id("nordwind", "erp.payments", "0004410001"))

    def test_raw_digest_is_key_order_independent(self):
        self.assertEqual(raw_digest({"a": 1, "b": [1, 2]}), raw_digest({"b": [1, 2], "a": 1}))
        self.assertRegex(raw_digest({"x": "y"}), r"^sha256:[a-f0-9]{64}$")

    def test_iso_and_parse(self):
        dt = datetime(2026, 10, 6, 8, 14, 3, 120456, tzinfo=timezone.utc)
        self.assertEqual(iso(dt), "2026-10-06T08:14:03.120Z")
        self.assertEqual(iso(parse_iso("2026-10-06T10:14:03.120+02:00")), "2026-10-06T08:14:03.120Z")
        self.assertEqual(iso(parse_iso("2026-10-06T08:14:03")), "2026-10-06T08:14:03.000Z")


class RedactionTest(unittest.TestCase):
    def setUp(self):
        self.r = Redactor("test-salt", dict(DEFAULT_REDACTION))

    def test_german_amounts(self):
        self.assertEqual(parse_amount("12.450,00", ","), 12450.0)
        self.assertEqual(parse_amount("12.450,00"), 12450.0)
        self.assertEqual(parse_amount("101,78"), 101.78)
        self.assertEqual(parse_amount("1.234.567,89"), 1234567.89)
        self.assertEqual(parse_amount("-12450.00", "."), -12450.0)
        self.assertEqual(parse_amount("12,450.00"), 12450.0)
        self.assertEqual(parse_amount(4312.5), 4312.5)

    def test_invoice_key_is_stable_across_formatting(self):
        k1 = self.r.invoice_key("V100234", "RE-2026-08812")
        k2 = self.r.invoice_key(" v100234 ", "re-2026-08812 ")
        self.assertEqual(k1, k2)
        self.assertRegex(k1, r"^inv_[a-f0-9]{16}$")
        self.assertNotEqual(k1, Redactor("other-salt", dict(DEFAULT_REDACTION)).invoice_key("V100234", "RE-2026-08812"))

    def test_iban_and_message_refs(self):
        self.assertEqual(self.r.iban_hash("DE89 3704 0044 0532 0130 00"), self.r.iban_hash("DE89370400440532013000"))
        self.assertRegex(self.r.iban_hash("DE89370400440532013000"), r"^iban_[a-f0-9]{12}$")
        self.assertEqual(self.r.message_ref("<abc@x.de>"), self.r.message_ref("abc@X.de"))
        self.assertEqual(self.r.recipient_domain("Rechnung <billing@krause.de>"), "krause.de")

    def test_allow_list_enforcement(self):
        dropped = []

        class B:
            def redact(self, field, action):
                dropped.append((field, action))

        out = self.r.enforce_allow_list({"entity": "DE01", "vendor_name": "Krause GmbH", "amount_eur": 1.0,
                                         "status": {"nested": 1}}, B())
        self.assertEqual(out, {"entity": "DE01", "amount_eur": 1.0})
        self.assertIn(("attributes.vendor_name", "dropped"), dropped)
        self.assertIn(("attributes.status", "dropped"), dropped)

    def test_disabling_a_hash_never_exports_the_raw_value(self):
        policy = dict(DEFAULT_REDACTION, hash_ibans=False, hash_supplier_invoice_numbers=False)
        r = Redactor("s", policy)
        self.assertIsNone(r.iban_hash("DE89370400440532013000"))
        self.assertIsNone(r.invoice_key("V1", "RE-1"))

    def test_dlp_scan(self):
        self.assertEqual(self.r.dlp_findings({"a": "inv_0123abcd"}), [])
        self.assertIn("iban", self.r.dlp_findings({"a": "DE89 3704 0044 0532 0130 00"}))
        self.assertIn("email_address", self.r.dlp_findings({"a": "billing@krause.de"}))


if __name__ == "__main__":
    unittest.main()
