import assert from "node:assert/strict";
import { test } from "node:test";
import type { Envelope } from "../envelope";
import type { MandateRules } from "../mandate-types";
import { reconcile, type MandateInput } from "./engine";

let n = 0;
const base = (over: Partial<Envelope>): Envelope =>
  ({
    schema_version: "1.0",
    event_id: `evt_${(n++).toString(16).padStart(32, "0")}`,
    tenant_id: "t",
    source_system: "agent_runtime.orchestrator",
    source_event_id: String(n),
    event_type: "tool.call",
    occurred_at: "2026-10-01T08:00:00.000Z",
    observed_at: "2026-11-04T06:00:00.000Z",
    provenance: { collector_id: "c", adapter: "test", adapter_version: "1", raw_digest: `sha256:${"0".repeat(64)}` },
    ...over,
  }) as Envelope;

const agent = { agent_id: "ap-intake-de", agent_version: "2.4.0", platform: "orchestrator" };
const actor = { effective_identity: "agent:ap-intake-de", identity_type: "agent_service_principal" };
const at = (s: number) => new Date(Date.parse("2026-10-01T08:00:00.000Z") + s * 1000).toISOString();

function runStart(runId: string, s = 0) {
  return base({ event_type: "run.started", occurred_at: at(s), agent, run: { run_id: runId }, actor: { ...actor, initiating_user_id: "person:p_kbauer" }, attributes: { entity: "DE01", trigger: "mailbox" } });
}
function runEnd(runId: string, s: number, status = "completed") {
  return base({ event_type: "run.completed", occurred_at: at(s), agent, run: { run_id: runId }, attributes: { status } });
}
function post(runId: string, s: number, doc: string | null, attrs: Record<string, string | number>, result = "success") {
  return base({
    occurred_at: at(s),
    agent,
    run: { run_id: runId, step_id: `s${n}` },
    actor,
    tool: { tool_id: "erp.post_invoice", operation: "post_invoice", operation_class: "write" },
    object: { system: "erp", type: "invoice_doc", ref: doc },
    action: { result, external_ref: doc },
    attributes: attrs,
  });
}
function erpPosted(s: number, doc: string, who: string, attrs: Record<string, string | number>) {
  return base({
    source_system: "erp.change_log",
    event_type: "app.audit",
    occurred_at: at(s),
    actor: { effective_identity: who, identity_type: who.startsWith("agent:") ? "agent_service_principal" : "user" },
    tool: { tool_id: "erp.invoice_posted", operation: "invoice_posted", operation_class: "write" },
    object: { system: "erp", type: "invoice_doc", ref: doc },
    attributes: { channel: "api", ...attrs },
  });
}

const rules: MandateRules = {
  allowedTools: ["erp.post_invoice", "erp.park_invoice", "approval.request"],
  approvalThresholdEur: 10000,
  sensitiveFieldsRequireApproval: [],
  spendCapRunEur: 2.5,
  spendCapMonthEur: 450,
  identityMode: "agent_identity",
};
const mandates = new Map<string, MandateInput>([["ap-intake-de", { version: 1, rules }]]);

test("direct reference confirms a claimed ERP posting", () => {
  const attrs = { invoice_key: "inv_a", vendor_ref: "V1", amount_eur: 500 };
  const res = reconcile([runStart("run_a"), post("run_a", 10, "DE01-1", attrs), erpPosted(11, "DE01-1", "agent:ap-intake-de", attrs), runEnd("run_a", 12)], mandates);
  const run = res.runs.find((r) => r.runId === "run_a")!;
  assert.equal(run.writesClaimed, 1);
  assert.equal(run.writesConfirmed, 1);
  assert.equal(run.outcome, "posted");
  assert.equal(run.confidenceLabel, "high");
  const step = res.steps.find((s) => s.toolId === "erp.post_invoice")!;
  assert.equal(step.evidenceStatus, "confirmed");
  assert.equal(step.linkMethod, "direct_ref");
});

test("a claimed write with no record is unconfirmed and raises an exception", () => {
  const attrs = { invoice_key: "inv_b", vendor_ref: "V1", amount_eur: 500 };
  const res = reconcile([runStart("run_b"), post("run_b", 10, "DE01-404", attrs), runEnd("run_b", 12)], mandates);
  assert.equal(res.runs[0].outcome, "unconfirmed");
  assert.equal(res.runs[0].confidenceLabel, "gap");
  assert.ok(res.exceptions.some((e) => e.type === "unconfirmed_write"));
});

test("posting above the threshold without approval is a mandate breach", () => {
  const attrs = { invoice_key: "inv_c", vendor_ref: "V1", amount_eur: 12450 };
  const res = reconcile([runStart("run_c"), post("run_c", 10, "DE01-2", attrs), erpPosted(11, "DE01-2", "agent:ap-intake-de", attrs), runEnd("run_c", 12)], mandates);
  const breach = res.exceptions.find((e) => e.exceptionKey.startsWith("mandate:approval_threshold:"));
  assert.ok(breach);
  assert.equal(breach.severity, "high");
});

test("timeout + retry that posts twice is detected as a duplicate posting", () => {
  const attrs = { invoice_key: "inv_d", vendor_ref: "V2", amount_eur: 8940 };
  const res = reconcile(
    [
      runStart("run_d"),
      post("run_d", 10, null, attrs, "timeout"),
      erpPosted(12, "NL01-1", "agent:ap-intake-de", attrs),
      post("run_d", 70, null, attrs, "success"),
      erpPosted(71, "NL01-2", "agent:ap-intake-de", attrs),
      runEnd("run_d", 80),
    ],
    mandates,
  );
  const statuses = res.steps.filter((s) => s.toolId === "erp.post_invoice").map((s) => s.evidenceStatus);
  assert.deepEqual(statuses, ["contradicted", "confirmed"]);
  const dup = res.exceptions.find((e) => e.type === "duplicate_posting");
  assert.ok(dup);
  assert.deepEqual((dup.evidence as { docRefs: string[] }).docRefs, ["NL01-1", "NL01-2"]);
});

test("an ERP write by an agent identity with no run is unattributed", () => {
  const res = reconcile([erpPosted(0, "DE01-9", "agent:ap-intake-de", { invoice_key: "inv_e", vendor_ref: "V3", amount_eur: 100, tcode: "FB60" })], mandates);
  assert.ok(res.exceptions.some((e) => e.type === "unattributed_write"));
});

test("a person's ERP write is never flagged as unattributed", () => {
  const res = reconcile([erpPosted(0, "DE01-10", "person:p_tweber", { invoice_key: "inv_f", vendor_ref: "V3", amount_eur: 100 })], mandates);
  assert.equal(res.exceptions.filter((e) => e.type === "unattributed_write").length, 0);
});
