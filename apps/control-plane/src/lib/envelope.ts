/** TypeScript view of contracts/event-envelope.schema.json (v1.0). */

export type Scalar = string | number | boolean | null;

export type Envelope = {
  schema_version: "1.0";
  event_id: string;
  tenant_id: string;
  source_system:
    | "agent_runtime.orchestrator"
    | "agent_runtime.vendor_platform"
    | "mail.exchange_audit"
    | "sheets.workbook_audit"
    | "erp.change_log"
    | "erp.payments"
    | "approvals.workflow";
  source_event_id: string;
  event_type:
    | "run.started"
    | "run.completed"
    | "model.call"
    | "tool.call"
    | "app.audit"
    | "approval.requested"
    | "approval.decided"
    | "outcome.updated"
    | "cost.allocated";
  occurred_at: string;
  observed_at: string;
  agent?: { agent_id: string; agent_version?: string | null; platform?: string | null } | null;
  run?: { run_id: string; parent_run_id?: string | null; step_id?: string | null } | null;
  actor?: { initiating_user_id?: string | null; effective_identity?: string | null; identity_type?: string | null } | null;
  tool?: { tool_id: string; operation?: string | null; operation_class: "read" | "write" | "send" | "approve" | "compute" } | null;
  object?: { system: string; type: string; ref?: string | null } | null;
  action?: { intent?: string | null; result: string; external_ref?: string | null; error?: string | null } | null;
  approval?: { approval_id: string; decision?: string | null; approver_id?: string | null } | null;
  cost?: {
    amount: number;
    currency: "EUR";
    basis: "metered" | "allocated";
    model?: string | null;
    input_tokens?: number | null;
    output_tokens?: number | null;
    credits?: number | null;
    price_ref?: string | null;
  } | null;
  outcome?: { ref: string; status: "paid" | "payment_blocked" | "reversed" } | null;
  attributes?: Record<string, Scalar>;
  correlation?: { hints?: Record<string, Scalar> } | null;
  sensitivity?: string[];
  redactions?: { field: string; action: string }[];
  provenance: { collector_id: string; adapter: string; adapter_version: string; raw_digest: string };
};

export const SOURCE_LABELS: Record<string, string> = {
  "agent_runtime.orchestrator": "Orchestrator traces",
  "agent_runtime.vendor_platform": "Vendor agent platform",
  "mail.exchange_audit": "Mailbox audit log",
  "sheets.workbook_audit": "Workbook activity log",
  "erp.change_log": "ERP change documents",
  "erp.payments": "ERP payment run",
  "approvals.workflow": "Approvals workflow",
};

export const SOURCE_KIND: Record<string, "runtime" | "record"> = {
  "agent_runtime.orchestrator": "runtime",
  "agent_runtime.vendor_platform": "runtime",
  "mail.exchange_audit": "record",
  "sheets.workbook_audit": "record",
  "erp.change_log": "record",
  "erp.payments": "record",
  "approvals.workflow": "record",
};
