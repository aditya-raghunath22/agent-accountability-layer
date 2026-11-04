export type Tone = "green" | "amber" | "red" | "blue" | "slate" | "violet";

export const OUTCOMES: Record<string, { label: string; tone: Tone; help: string }> = {
  paid: { label: "Paid", tone: "green", help: "The agent posted the invoice (or it was posted after approval), and it has been paid." },
  posted: { label: "Posted", tone: "green", help: "Posted in the ERP and confirmed by its change log; awaiting the payment run." },
  awaiting_approval: { label: "Awaiting approval", tone: "blue", help: "Parked in the ERP, waiting for a human approver." },
  human_takeover: { label: "Human takeover", tone: "amber", help: "The agent escalated and a person finished the work." },
  failed: { label: "Failed", tone: "red", help: "The run failed and no one has completed the work yet." },
  unconfirmed: { label: "Unconfirmed", tone: "red", help: "The agent reported success, but the system of record shows no change." },
  rejected: { label: "Rejected", tone: "slate", help: "The approver rejected the invoice." },
  completed: { label: "Completed", tone: "green", help: "Sub-agent finished; its writes are confirmed." },
  in_progress: { label: "In progress", tone: "blue", help: "No end event yet." },
  no_outcome: { label: "No outcome", tone: "slate", help: "The run ended without a business outcome." },
};

export const EXCEPTION_TYPES: Record<string, { label: string; help: string }> = {
  mandate_breach: { label: "Mandate breach", help: "An action outside what the agent is allowed to do." },
  duplicate_posting: { label: "Duplicate posting", help: "The same supplier invoice was posted more than once." },
  bank_account_reuse: { label: "Bank account reuse", help: "The same new bank account was written to several vendors." },
  unattributed_write: { label: "Unattributed write", help: "The agent's identity changed data, but no agent run accounts for it." },
  unconfirmed_write: { label: "Unconfirmed write", help: "The agent reported a change that the system of record doesn't show." },
  contradicted_write: { label: "Contradicted write", help: "The agent reported a failure, but the change happened." },
  spend_cap_month: { label: "Monthly cap", help: "The agent's monthly spend cap was exceeded." },
  spend_cap_run: { label: "Run cost cap", help: "A single run cost more than the mandate allows." },
  low_confidence_link: { label: "Uncertain link", help: "Evidence was linked heuristically with low confidence." },
  delegated_identity: { label: "Delegated identity", help: "The agent acts with a person's credentials." },
};

export const EVIDENCE: Record<string, { label: string; tone: Tone; help: string }> = {
  confirmed: { label: "Confirmed", tone: "green", help: "The system of record shows this change." },
  unconfirmed: { label: "No record found", tone: "red", help: "The agent reported success, but no matching record exists." },
  contradicted: { label: "Contradicted", tone: "red", help: "The agent reported failure, but the record shows the change happened." },
  consistent_failure: { label: "No change (as reported)", tone: "slate", help: "The agent reported a failure and no change was recorded." },
  observed: { label: "Observed", tone: "slate", help: "A read that also appears in the source's audit log." },
  not_required: { label: "", tone: "slate", help: "Reads and compute steps need no independent evidence." },
  record: { label: "System record", tone: "violet", help: "This step comes from a system of record, not from the agent." },
};

export const LINK_METHODS: Record<string, { label: string; help: string }> = {
  direct_ref: { label: "Direct reference", help: "The agent's tool result returned the record's ID (document number, row, task ID)." },
  business_key: { label: "Business key", help: "Matched on a hashed business key (vendor + supplier invoice number) within a time window." },
  time_window: { label: "Time window", help: "Matched on identity and time proximity only. The weakest method." },
};

export const CONFIDENCE: Record<string, { label: string; tone: Tone }> = {
  high: { label: "High", tone: "green" },
  medium: { label: "Medium", tone: "amber" },
  low: { label: "Low", tone: "red" },
  gap: { label: "Evidence gap", tone: "red" },
  "n/a": { label: "n/a", tone: "slate" },
};

export const REVIEW_STATUS: Record<string, { label: string; tone: Tone }> = {
  open: { label: "Open", tone: "blue" },
  confirmed: { label: "Confirmed issue", tone: "red" },
  dismissed: { label: "Dismissed", tone: "slate" },
  escalated: { label: "Escalated to owner", tone: "amber" },
};

export const SEVERITY: Record<string, { label: string; tone: Tone }> = {
  high: { label: "High", tone: "red" },
  medium: { label: "Medium", tone: "amber" },
  low: { label: "Low", tone: "slate" },
};

export const INVOICE_CLASSES: Record<string, string> = {
  standard_po: "Standard PO",
  multi_line_po: "Multi-line PO",
  non_po: "Non-PO",
  unknown: "Unknown",
};

export const SOURCE_SHORT: Record<string, string> = {
  "agent_runtime.orchestrator": "Orchestrator",
  "agent_runtime.vendor_platform": "Vendor platform",
  "mail.exchange_audit": "Mailbox audit",
  "sheets.workbook_audit": "Workbook log",
  "erp.change_log": "ERP change log",
  "erp.payments": "ERP payments",
  "approvals.workflow": "Approvals",
};

export function identityLabel(id: string | null | undefined, people: Map<string, { name: string }>, agentNames: Map<string, string>): string {
  if (!id) return "–";
  if (id.startsWith("person:")) return people.get(id.slice(7))?.name ?? id.slice(7);
  if (id.startsWith("agent:")) return agentNames.get(id.slice(6)) ?? id.slice(6);
  if (id.startsWith("raw:")) return `${id.split(":").slice(2).join(":")} (unresolved)`;
  if (id.startsWith("system:")) {
    const s = id.slice(7).replace(/_/g, " ");
    return s.replace(/\b(erp|sap|ap)\b/gi, (m) => m.toUpperCase()).replace(/^./, (c) => c.toUpperCase());
  }
  return id;
}
