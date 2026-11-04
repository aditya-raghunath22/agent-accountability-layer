import unittest

from aal_collector.schema import Validator
from helpers import valid_envelope


class SchemaValidatorTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.v = Validator.from_file()

    def test_accepts_valid_envelope(self):
        self.assertEqual(self.v.errors(valid_envelope()), [])

    def test_accepts_null_optional_blocks(self):
        env = valid_envelope(agent=None, run=None, cost=None)
        self.assertEqual(self.v.errors(env), [])

    def test_rejects_missing_required(self):
        env = valid_envelope()
        del env["provenance"]
        errors = self.v.errors(env)
        self.assertTrue(any("provenance" in e for e in errors), errors)

    def test_rejects_bad_enum(self):
        errors = self.v.errors(valid_envelope(event_type="run.exploded"))
        self.assertTrue(any("event_type" in e for e in errors), errors)
        errors = self.v.errors(valid_envelope(actor={"identity_type": "robot"}))
        self.assertTrue(any("identity_type" in e for e in errors), errors)

    def test_rejects_extra_top_level_field(self):
        errors = self.v.errors(valid_envelope(raw_arguments="{...}"))
        self.assertTrue(any("raw_arguments" in e for e in errors), errors)

    def test_rejects_extra_nested_field_and_bad_pattern(self):
        env = valid_envelope(event_id="evt_XYZ")
        env["object"]["subject"] = "Rechnung RE-2026-08812"
        errors = self.v.errors(env)
        self.assertTrue(any("event_id" in e for e in errors), errors)
        self.assertTrue(any("subject" in e for e in errors), errors)

    def test_rejects_non_scalar_attribute_and_negative_cost(self):
        env = valid_envelope(attributes={"entity": {"nested": True}})
        self.assertTrue(self.v.errors(env))
        env = valid_envelope(cost={"amount": -1, "currency": "EUR", "basis": "metered"})
        self.assertTrue(any("minimum" in e for e in self.v.errors(env)))

    def test_type_checks(self):
        env = valid_envelope(cost={"amount": 0.5, "currency": "EUR", "basis": "metered", "input_tokens": True})
        self.assertTrue(self.v.errors(env), "booleans are not integers")
        env = valid_envelope(cost={"amount": 0.5, "currency": "EUR", "basis": "metered", "input_tokens": 12})
        self.assertEqual(self.v.errors(env), [])


if __name__ == "__main__":
    unittest.main()
