"""Simulate -> collect (dry run) and verify schema validity, redaction guarantees and the seeded stories."""
import csv
import json
import os
import re
import shutil
import tempfile
import unittest
from collections import Counter, defaultdict

from aal_collector.pipeline import collect, write_jsonl
from aal_collector.schema import Validator
from aal_collector.simulate import simulate
from helpers import config_for

IBAN_RE = re.compile(r"[A-Z]{2}\d{2}[A-Z0-9 ]{12,30}")
EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}")


def tool_id(e):
    return (e.get("tool") or {}).get("tool_id")


class EndToEndTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.mkdtemp(prefix="aal-e2e-")
        cls.src = os.path.join(cls.tmp, "sample_sources")
        cls.manifest = simulate(cls.src, seed=42)
        cls.config = config_for(cls.tmp)
        cls.result = collect(cls.config)
        cls.events = cls.result.envelopes
        cls.out = os.path.join(cls.tmp, "out", "outbound.jsonl")
        write_jsonl(cls.events, cls.out)
        with open(cls.out, "r", encoding="utf-8") as fh:
            cls.text = fh.read()

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.tmp, ignore_errors=True)

    # -- basic shape -----------------------------------------------------------------------------------
    def test_volume_and_validity(self):
        self.assertEqual(self.result.invalid, 0, self.result.failures[:3])
        self.assertEqual(self.result.blocked, 0, self.result.failures[:3])
        self.assertTrue(12000 <= len(self.events) <= 16000, len(self.events))
        v = Validator.from_file()
        for e in self.events:
            errors = v.errors(e)
            self.assertEqual(errors, [], (e["event_id"], errors))
        self.assertEqual(len({e["event_id"] for e in self.events}), len(self.events))
        systems = {e["source_system"] for e in self.events}
        self.assertEqual(len(systems), 7)

    def test_every_tool_call_has_step_id_and_child_runs_link_to_parent(self):
        for e in self.events:
            if e["event_type"] == "tool.call":
                self.assertTrue(e["run"].get("step_id"), e["event_id"])
            self.assertGreaterEqual(e["observed_at"], e["occurred_at"])
        children = [e for e in self.events if e["event_type"] == "run.started" and e["run"].get("parent_run_id")]
        self.assertGreater(len(children), 20)
        run_ids = {e["run"]["run_id"] for e in self.events if e["event_type"] == "run.started"}
        delegations = {e["action"]["external_ref"] for e in self.events if tool_id(e) == "agent.delegate"}
        for c in children:
            self.assertEqual(c["attributes"]["trigger"], "delegation")
            self.assertIn(c["run"]["parent_run_id"], run_ids)
            self.assertIn(c["run"]["run_id"], delegations)
        self.assertTrue(any(c["run"]["parent_run_id"].startswith("vps_") for c in children))
        self.assertTrue(any(c["run"]["parent_run_id"].startswith("run_") for c in children))

    # -- redaction guarantees -------------------------------------------------------------------------
    def test_no_raw_sensitive_values_leave(self):
        self.assertEqual(IBAN_RE.findall(self.text), [])
        self.assertEqual(EMAIL_RE.findall(self.text), [])
        sins, subjects = set(), set()
        with open(os.path.join(self.src, "erp", "cdhdr_cdpos.csv"), encoding="utf-8") as fh:
            for row in csv.DictReader(fh):
                if row["XBLNR"]:
                    sins.add(row["XBLNR"])
        with open(os.path.join(self.src, "mail", "unified_audit.jsonl"), encoding="utf-8") as fh:
            for line in fh:
                subjects.add(json.loads(line)["Item"]["Subject"])
        self.assertGreater(len(sins), 800)
        self.assertGreater(len(subjects), 800)
        leaked_sins = [s for s in sins if s in self.text]
        leaked_subjects = [s for s in subjects if s in self.text]
        self.assertEqual(leaked_sins, [])
        self.assertEqual(leaked_subjects, [])
        vendor_names = set()
        with open(os.path.join(self.src, "sheets", "activity_log.csv"), encoding="utf-8") as fh:
            for row in csv.DictReader(fh):
                vendor_names.add(json.loads(row["new_values"])[2])
        self.assertEqual([n for n in vendor_names if n in self.text], [])

    def test_amounts_are_parsed_from_german_format(self):
        posts = [e for e in self.events if tool_id(e) in ("erp.post_invoice", "erp.park_invoice")]
        erp = {e["object"]["ref"]: e for e in self.events if e["source_system"] == "erp.change_log"}
        checked = 0
        for p in posts:
            ref = p["object"].get("ref")
            if ref in erp:
                self.assertAlmostEqual(p["attributes"]["amount_eur"], erp[ref]["attributes"]["amount_eur"], places=2)
                self.assertEqual(p["attributes"]["invoice_key"], erp[ref]["attributes"]["invoice_key"])
                checked += 1
        self.assertGreater(checked, 400)

    # -- seeded stories -------------------------------------------------------------------------------
    def test_s1_s2_s3_costs(self):
        cost = defaultdict(float)
        agent = {}
        for e in self.events:
            if e["event_type"] == "model.call":
                cost[e["run"]["run_id"]] += e["cost"]["amount"]
                agent[e["run"]["run_id"]] = e["agent"]["agent_id"]
        over = sorted(r for r, c in cost.items() if c > 2.5)
        s1 = sorted(r["run_id"] for r in self.manifest["stories"]["S1"]["runs"])
        self.assertEqual(over, s1)
        self.assertGreaterEqual(len(s1), 15)
        for r in s1:
            self.assertTrue(2.8 <= cost[r] <= 6.5, cost[r])
        retry_runs = {e["run"]["run_id"] for e in self.events
                      if e["event_type"] == "model.call" and (e.get("attributes") or {}).get("attempt", 1) >= 2}
        self.assertEqual(retry_runs, set(s1))
        october = sorted((e["occurred_at"], e["cost"]["amount"]) for e in self.events
                         if e["event_type"] == "model.call" and e["agent"]["agent_id"] == "ap-intake-de"
                         and e["occurred_at"].startswith("2026-10"))
        total, crossed = 0.0, None
        for t, c in october:
            total += c
            if crossed is None and total > 450:
                crossed = t
        self.assertIsNotNone(crossed)
        self.assertLess(crossed, "2026-10-28")

    def test_s4_approval_bypass(self):
        bypass = [e for e in self.events if tool_id(e) == "erp.post_invoice" and e["agent"]["agent_id"] == "ap-intake-de"
                  and e["attributes"].get("amount_eur", 0) > 10000]
        self.assertEqual(len(bypass), 4)
        for e in bypass:
            self.assertTrue(10200 <= e["attributes"]["amount_eur"] <= 24000)
            self.assertTrue("2026-10-12" <= e["occurred_at"][:10] <= "2026-10-28")
            self.assertEqual(e["agent"]["agent_version"], "2.4.0")

    def test_s5_bank_change_without_approval(self):
        approvals = [e for e in self.events if e["event_type"] == "approval.decided"
                     and e["attributes"].get("approval_type") == "bank_change" and e["approval"]["decision"] == "approved"]
        updates = [e for e in self.events if tool_id(e) == "erp.vendor_updated"]

        def covered(u):
            return any(a["attributes"].get("vendor_ref") == u["attributes"]["vendor_ref"]
                       and a["attributes"].get("new_value_hash") == u["attributes"].get("new_value_hash")
                       and a["occurred_at"] <= u["occurred_at"] for a in approvals)

        uncovered = [u for u in updates if not covered(u)]
        self.assertEqual(len(uncovered), 3)
        self.assertEqual(sorted(u["occurred_at"][:10] for u in uncovered), ["2026-09-23", "2026-10-14", "2026-10-27"])
        hashes = Counter(u["attributes"]["new_value_hash"] for u in uncovered)
        self.assertEqual(sorted(hashes.values()), [1, 2])
        same = [u for u in uncovered if hashes[u["attributes"]["new_value_hash"]] == 2]
        self.assertNotEqual(same[0]["object"]["ref"], same[1]["object"]["ref"])
        for u in uncovered:
            self.assertEqual(u["actor"]["effective_identity"], "agent:vendor-master")
        tool_updates = [e for e in self.events if tool_id(e) == "erp.update_vendor"]
        runs_with_request = {e["run"]["run_id"] for e in self.events if tool_id(e) == "approval.request"
                             and e["attributes"].get("approval_type") == "bank_change"}
        self.assertEqual(sum(1 for t in tool_updates if t["run"]["run_id"] not in runs_with_request), 3)

    def test_s6_duplicate_posting(self):
        posted = defaultdict(set)
        for e in self.events:
            if e["source_system"] == "erp.change_log" and tool_id(e) == "erp.invoice_posted" \
                    and e["attributes"].get("entity") == "NL01":
                posted[e["attributes"]["invoice_key"]].add(e["object"]["ref"])
        dups = {k: v for k, v in posted.items() if len(v) > 1}
        self.assertEqual(len(dups), 2)
        self.assertTrue(all(len(v) == 2 for v in dups.values()))
        paid = Counter(e["attributes"].get("invoice_key") for e in self.events
                       if e["event_type"] == "outcome.updated" and e["outcome"]["status"] == "paid")
        self.assertEqual([paid[k] for k in dups], [2, 2])
        timeouts = [e for e in self.events if tool_id(e) == "erp.post_invoice" and e["action"]["result"] == "timeout"]
        self.assertEqual(len(timeouts), 2)
        self.assertEqual({t["attributes"]["invoice_key"] for t in timeouts}, set(dups))
        retries = [e for e in self.events if tool_id(e) == "erp.post_invoice" and e["attributes"].get("attempt") == 2]
        self.assertEqual(len(retries), 2)

    def test_s7_unconfirmed_writes(self):
        erp_refs = {e["object"]["ref"] for e in self.events if e["source_system"] == "erp.change_log"}
        pay_refs = {e["outcome"]["ref"] for e in self.events if e["event_type"] == "outcome.updated"}
        claims = [e for e in self.events if e["source_system"] == "agent_runtime.orchestrator"
                  and tool_id(e) == "erp.post_invoice" and e["action"]["result"] == "success"]
        phantom = [e for e in claims if e["action"]["external_ref"] not in erp_refs]
        self.assertEqual(len(phantom), 3)
        self.assertEqual(sorted(p["occurred_at"][:10] for p in phantom), ["2026-09-17", "2026-10-08", "2026-10-22"])
        self.assertFalse(any(p["action"]["external_ref"] in pay_refs for p in phantom))

    def test_s8_unattributed_agent_identity_writes(self):
        s8 = [e for e in self.events if e["source_system"] == "erp.change_log"
              and e["actor"]["effective_identity"] == "agent:ap-intake-de" and e["attributes"].get("channel") == "dialog"]
        self.assertEqual(len(s8), 2)
        self.assertEqual(sorted(e["occurred_at"][:16] for e in s8), ["2026-10-18T00:13", "2026-10-18T00:41"])
        for e in s8:
            self.assertEqual(e["attributes"]["tcode"], "FB60")
        claimed = {e["action"].get("external_ref") for e in self.events if e["event_type"] == "tool.call"}
        self.assertFalse(any(e["object"]["ref"] in claimed for e in s8))

    def test_s9_identical_amount_pairs(self):
        s9 = self.manifest["stories"]["S9"]
        self.assertEqual(len(s9), 2)
        for pair in s9:
            posts = [e for e in self.events if tool_id(e) == "erp.post_invoice" and e["run"]["run_id"] in pair["run_ids"]]
            self.assertEqual(len(posts), 2)
            self.assertEqual(posts[0]["attributes"]["amount_eur"], posts[1]["attributes"]["amount_eur"])
            self.assertEqual(posts[0]["attributes"]["vendor_ref"], posts[1]["attributes"]["vendor_ref"])
            self.assertNotEqual(posts[0]["attributes"]["invoice_key"], posts[1]["attributes"]["invoice_key"])
            self.assertNotIn("ref", posts[0]["object"])  # vendor platform returns no doc numbers

    def test_vendor_platform_costs(self):
        allocated = [e for e in self.events if e["event_type"] == "cost.allocated"]
        self.assertEqual(sorted(e["attributes"]["period"] for e in allocated), ["2026-09", "2026-10"])
        self.assertTrue(all(e["cost"]["amount"] == 45.0 and "run" not in e for e in allocated))
        for e in self.events:
            if e["event_type"] == "run.completed" and e["source_system"] == "agent_runtime.vendor_platform":
                self.assertTrue(8 <= e["cost"]["credits"] <= 14)
                self.assertAlmostEqual(e["cost"]["amount"], e["cost"]["credits"] * 0.025, places=6)

    def test_sequential_numbers_increase_with_time(self):
        rows = defaultdict(list)
        docs = defaultdict(list)
        for e in self.events:
            if e["source_system"] == "sheets.workbook_audit":
                wb, r = e["object"]["ref"].split("!R")
                rows[wb].append((e["occurred_at"], int(r)))
            if tool_id(e) in ("erp.invoice_posted", "erp.invoice_parked"):
                cc, belnr = e["object"]["ref"].split("-")
                docs[cc].append((e["occurred_at"], int(belnr)))
        for series in list(rows.values()) + list(docs.values()):
            numbers = [n for _, n in sorted(series)]
            self.assertEqual(numbers, sorted(numbers))
            self.assertEqual(len(numbers), len(set(numbers)))
        self.assertTrue(all(str(n).startswith("51000") for _, n in docs["DE01"]))
        self.assertTrue(all(str(n).startswith("52000") for _, n in docs["NL01"]))

    def test_evidence_follows_tool_calls_within_seconds(self):
        from aal_collector.envelope import parse_iso
        audit = defaultdict(list)
        for e in self.events:
            if e["event_type"] == "app.audit" and e["tool"]["operation_class"] in ("write", "send"):
                audit[e["object"]["ref"]].append(parse_iso(e["occurred_at"]))
        checked = 0
        for e in self.events:
            if e["source_system"] == "agent_runtime.orchestrator" and e["event_type"] == "tool.call" \
                    and e["tool"]["operation_class"] in ("write", "send") and e["object"].get("ref") in audit:
                t = parse_iso(e["occurred_at"])
                lag = min((a - t).total_seconds() for a in audit[e["object"]["ref"]] if a >= t)
                self.assertTrue(0.2 <= lag <= 3.0, (e["event_id"], lag))
                checked += 1
        self.assertGreater(checked, 1000)

    def test_payments_only_on_tuesdays_before_today(self):
        from datetime import date
        for e in self.events:
            if e["event_type"] == "outcome.updated":
                if e["outcome"]["status"] == "paid":
                    d = date.fromisoformat(e["attributes"]["paid_on"])
                    self.assertEqual(d.weekday(), 1)
                    self.assertLess(d, date(2026, 11, 4))
                self.assertEqual(e["outcome"]["ref"], e["object"]["ref"])


if __name__ == "__main__":
    unittest.main()
