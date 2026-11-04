export type AutonomyLevel = "L1" | "L2" | "L3" | "L4";

export const AUTONOMY_LABELS: Record<AutonomyLevel, string> = {
  L1: "L1 · Suggest only",
  L2: "L2 · Act with human approval",
  L3: "L3 · Act within limits",
  L4: "L4 · Autonomous",
};

export type MandateRules = {
  /** Tools the agent may call. Anything else is out of mandate. */
  allowedTools: string[];
  /** Invoices above this amount must be approved by a human before they are posted. */
  approvalThresholdEur: number | null;
  /** Fields whose change needs an approved request first (e.g. vendor bank account). */
  sensitiveFieldsRequireApproval: string[];
  spendCapRunEur: number | null;
  spendCapMonthEur: number | null;
  /** "agent_identity": must act under its own non-human identity. */
  identityMode: "agent_identity" | "delegated_allowed";
};

export const RULE_LABELS: Record<string, string> = {
  tool_allowlist: "Allowed tools",
  approval_threshold: "Approval above threshold",
  sensitive_field: "Sensitive field changes need approval",
  spend_cap_run: "Spend cap per run",
  spend_cap_month: "Monthly spend cap",
  identity_mode: "Acts under its own identity",
};

export const RULE_DESCRIPTIONS: Record<string, string> = {
  tool_allowlist: "Every tool call is checked against the allow-list in the mandate.",
  approval_threshold:
    "Invoice postings above the threshold need an approved request in the approvals system that was decided before the posting.",
  sensitive_field:
    "Changes to listed fields (such as a vendor bank account) need an approved request decided before the change.",
  spend_cap_run: "Total model and platform cost of a single run, including allocated cost.",
  spend_cap_month:
    "Cumulative agent spend in a calendar month. Runs that start after the cap is used up would have been stopped by an enforcing control.",
  identity_mode:
    "Writes made with a human's delegated credentials can't be told apart from that person's own actions in the system of record.",
};
