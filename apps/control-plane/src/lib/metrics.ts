import type { AgentMetrics } from "./queries";

export type Derived = ReturnType<typeof derive>;

export function derive(m: AgentMetrics) {
  const r = m.runs || 0;
  return {
    ...m,
    costPerCompleted: m.completed ? m.cost / m.completed : null,
    costPerRun: r ? m.cost / r : null,
    completionRate: r ? m.completed / r : null,
    stpRate: r ? m.stp / r : null,
    takeoverRate: r ? m.takeovers / r : null,
    approvalRate: r ? m.approvals / r : null,
    exceptionRate: r ? m.with_exceptions / r : null,
    coverage: m.with_writes ? m.fully_evidenced / m.with_writes : null,
  };
}

export function complianceFor(rows: { agent_id: string; rule_type: string; pass: number; fail: number; warn: number }[], agentId?: string) {
  const sel = agentId ? rows.filter((r) => r.agent_id === agentId) : rows;
  const pass = sel.reduce((s, r) => s + r.pass, 0);
  const fail = sel.reduce((s, r) => s + r.fail, 0);
  const warn = sel.reduce((s, r) => s + r.warn, 0);
  return { pass, fail, warn, rate: pass + fail ? pass / (pass + fail) : null };
}

/** Shown verbatim in the UI so every number can be traced to a definition. */
export const METRIC_DEFINITIONS: { name: string; formula: string; notes: string }[] = [
  {
    name: "Cost per completed invoice",
    formula: "Σ workflow cost of all runs ÷ runs whose invoice was posted or paid without a human takeover",
    notes:
      "Workflow cost = metered model/platform cost + allocated platform fees + cost of delegated sub-agent runs. Failed and escalated runs still count in the cost, which is the economic cost of an outcome.",
  },
  {
    name: "Straight-through rate",
    formula: "Runs completed with no human approval and no takeover ÷ all runs",
    notes: "Policy approvals (for example, invoices over €10k) count as human touch, even when the mandate requires them.",
  },
  {
    name: "Takeover rate",
    formula: "Runs escalated to a person, or failed ÷ all runs",
    notes: "The person's completion is linked from the ERP by invoice key, so the business outcome is still traced.",
  },
  {
    name: "Evidence coverage",
    formula: "Runs where every write the agent claimed is confirmed by a system of record ÷ runs with claimed writes",
    notes: "Writes are ERP postings, vendor changes, workbook rows, approval requests and escalations. Reads need no confirmation.",
  },
  {
    name: "Link confidence",
    formula: "Weakest evidence link among the run's financially material writes (ERP, approvals): direct reference 95%, business key 85%, time window 70%",
    notes: "−25 points if the record's identity disagrees with the runtime's; −10 for delegated identities; capped at 50% when several records match.",
  },
  {
    name: "Mandate compliance",
    formula: "Passed checks ÷ (passed + failed checks), under the agent's active mandate",
    notes: "Warnings (such as a delegated identity) are reported separately. When you change a mandate, all historical evidence is re-evaluated.",
  },
  {
    name: "Exception rate",
    formula: "Runs with at least one exception (including in sub-agent runs) ÷ all runs",
    notes: "Agent-level exceptions, such as a monthly cap or a delegated identity, aren't tied to a single run.",
  },
];
