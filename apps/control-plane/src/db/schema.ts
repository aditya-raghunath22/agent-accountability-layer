import {
  bigserial,
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

// ---------------------------------------------------------------------------
// Tenant configuration (system of record for the control plane)
// ---------------------------------------------------------------------------

export const tenants = pgTable("tenants", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const collectors = pgTable("collectors", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull().references(() => tenants.id),
  name: text("name").notNull(),
  location: text("location"),
  tokenHash: text("token_hash").notNull().unique(),
  tokenPrefix: text("token_prefix").notNull(),
  createdAt: ts("created_at").notNull().defaultNow(),
  lastSeenAt: ts("last_seen_at"),
  lastVersion: text("last_version"),
});

export const people = pgTable(
  "people",
  {
    tenantId: text("tenant_id").notNull().references(() => tenants.id),
    personId: text("person_id").notNull(),
    name: text("name").notNull(),
    role: text("role").notNull(),
  },
  (t) => [primaryKey({ columns: [t.tenantId, t.personId] })],
);

export const agents = pgTable(
  "agents",
  {
    tenantId: text("tenant_id").notNull().references(() => tenants.id),
    agentId: text("agent_id").notNull(),
    name: text("name").notNull(),
    platform: text("platform").notNull(),
    platformLabel: text("platform_label").notNull(),
    ownerPersonId: text("owner_person_id").notNull(),
    businessUnit: text("business_unit").notNull(),
    costCentre: text("cost_centre").notNull(),
    workflow: text("workflow").notNull(),
    role: text("role").notNull(), // "intake" (owns a workflow outcome) | "subagent"
    description: text("description").notNull(),
  },
  (t) => [primaryKey({ columns: [t.tenantId, t.agentId] })],
);

export const mandates = pgTable(
  "mandates",
  {
    id: serial("id").primaryKey(),
    tenantId: text("tenant_id").notNull().references(() => tenants.id),
    agentId: text("agent_id").notNull(),
    version: integer("version").notNull(),
    autonomyLevel: text("autonomy_level").notNull(),
    rules: jsonb("rules").notNull(),
    note: text("note"),
    createdBy: text("created_by").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
    isActive: boolean("is_active").notNull().default(true),
  },
  (t) => [uniqueIndex("mandates_agent_version").on(t.tenantId, t.agentId, t.version)],
);

// ---------------------------------------------------------------------------
// Evidence (append-only, idempotent by event_id)
// ---------------------------------------------------------------------------

export const ingestBatches = pgTable("ingest_batches", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull().references(() => tenants.id),
  collectorId: text("collector_id").notNull(),
  receivedAt: ts("received_at").notNull().defaultNow(),
  eventCount: integer("event_count").notNull(),
  accepted: integer("accepted").notNull(),
  duplicates: integer("duplicates").notNull(),
  rejected: integer("rejected").notNull(),
  payloadDigest: text("payload_digest").notNull(),
  collectorVersion: text("collector_version"),
});

export const events = pgTable(
  "events",
  {
    tenantId: text("tenant_id").notNull().references(() => tenants.id),
    eventId: text("event_id").notNull(),
    sourceSystem: text("source_system").notNull(),
    eventType: text("event_type").notNull(),
    occurredAt: ts("occurred_at").notNull(),
    observedAt: ts("observed_at").notNull(),
    receivedAt: ts("received_at").notNull().defaultNow(),
    batchId: text("batch_id").notNull(),
    agentId: text("agent_id"),
    runId: text("run_id"),
    payload: jsonb("payload").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.tenantId, t.eventId] }),
    index("events_tenant_time").on(t.tenantId, t.occurredAt),
    index("events_tenant_run").on(t.tenantId, t.runId),
  ],
);

// ---------------------------------------------------------------------------
// Derived (recomputed by reconciliation; safe to drop and rebuild)
// ---------------------------------------------------------------------------

export const runs = pgTable(
  "runs",
  {
    tenantId: text("tenant_id").notNull(),
    runId: text("run_id").notNull(),
    rootRunId: text("root_run_id").notNull(),
    parentRunId: text("parent_run_id"),
    agentId: text("agent_id").notNull(),
    agentVersion: text("agent_version"),
    platform: text("platform"),
    entity: text("entity"),
    initiatingUser: text("initiating_user"),
    effectiveIdentity: text("effective_identity"),
    identityType: text("identity_type"),
    startedAt: ts("started_at").notNull(),
    endedAt: ts("ended_at"),
    week: text("week").notNull(),
    month: text("month").notNull(),
    runtimeStatus: text("runtime_status").notNull(),
    outcome: text("outcome").notNull(),
    outcomeAt: ts("outcome_at"),
    completed: boolean("completed").notNull(),
    invoiceKey: text("invoice_key"),
    vendorRef: text("vendor_ref"),
    amountEur: doublePrecision("amount_eur"),
    invoiceClass: text("invoice_class"),
    erpDocRef: text("erp_doc_ref"),
    costMetered: doublePrecision("cost_metered").notNull(),
    costAllocated: doublePrecision("cost_allocated").notNull(),
    costTotal: doublePrecision("cost_total").notNull(),
    workflowCost: doublePrecision("workflow_cost").notNull(),
    modelCalls: integer("model_calls").notNull(),
    toolCalls: integer("tool_calls").notNull(),
    writesClaimed: integer("writes_claimed").notNull(),
    writesConfirmed: integer("writes_confirmed").notNull(),
    coverage: doublePrecision("coverage"),
    confidence: doublePrecision("confidence"),
    confidenceLabel: text("confidence_label").notNull(),
    policyApproval: boolean("policy_approval").notNull(),
    humanTakeover: boolean("human_takeover").notNull(),
    exceptionCount: integer("exception_count").notNull(),
    mandateFails: integer("mandate_fails").notNull(),
    mandateWarns: integer("mandate_warns").notNull(),
    cycleMinutes: doublePrecision("cycle_minutes"),
    childRunIds: jsonb("child_run_ids").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.tenantId, t.runId] }),
    index("runs_agent_time").on(t.tenantId, t.agentId, t.startedAt),
  ],
);

export const runSteps = pgTable(
  "run_steps",
  {
    tenantId: text("tenant_id").notNull(),
    rootRunId: text("root_run_id").notNull(),
    seq: integer("seq").notNull(),
    runId: text("run_id"),
    depth: integer("depth").notNull(),
    at: ts("at").notNull(),
    kind: text("kind").notNull(),
    lane: text("lane").notNull(),
    sourceSystem: text("source_system").notNull(),
    eventId: text("event_id").notNull(),
    title: text("title").notNull(),
    toolId: text("tool_id"),
    operationClass: text("operation_class"),
    objectLabel: text("object_label"),
    claimedResult: text("claimed_result"),
    evidenceStatus: text("evidence_status").notNull(),
    evidenceEventId: text("evidence_event_id"),
    evidenceSource: text("evidence_source"),
    evidenceAt: ts("evidence_at"),
    linkMethod: text("link_method"),
    linkConfidence: doublePrecision("link_confidence"),
    identity: text("identity"),
    identityType: text("identity_type"),
    cost: doublePrecision("cost"),
    details: jsonb("details").notNull(),
  },
  (t) => [primaryKey({ columns: [t.tenantId, t.rootRunId, t.seq] })],
);

export const mandateChecks = pgTable(
  "mandate_checks",
  {
    id: serial("id").primaryKey(),
    tenantId: text("tenant_id").notNull(),
    agentId: text("agent_id").notNull(),
    mandateVersion: integer("mandate_version").notNull(),
    runId: text("run_id").notNull(),
    eventId: text("event_id"),
    ruleType: text("rule_type").notNull(),
    result: text("result").notNull(),
    detail: text("detail").notNull(),
    at: ts("at").notNull(),
  },
  (t) => [index("mandate_checks_agent").on(t.tenantId, t.agentId, t.ruleType)],
);

export const exceptions = pgTable(
  "exceptions",
  {
    tenantId: text("tenant_id").notNull(),
    exceptionKey: text("exception_key").notNull(),
    type: text("type").notNull(),
    severity: text("severity").notNull(),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    agentId: text("agent_id"),
    runId: text("run_id"),
    detectedAt: ts("detected_at").notNull(),
    evidence: jsonb("evidence").notNull(),
  },
  (t) => [primaryKey({ columns: [t.tenantId, t.exceptionKey] })],
);

// ---------------------------------------------------------------------------
// Human decisions and product audit trail (durable, never recomputed)
// ---------------------------------------------------------------------------

export const exceptionReviews = pgTable(
  "exception_reviews",
  {
    tenantId: text("tenant_id").notNull(),
    exceptionKey: text("exception_key").notNull(),
    status: text("status").notNull(),
    note: text("note"),
    reviewer: text("reviewer").notNull(),
    reviewedAt: ts("reviewed_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.tenantId, t.exceptionKey] })],
);

export const auditLog = pgTable(
  "audit_log",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    tenantId: text("tenant_id").notNull(),
    at: ts("at").notNull().defaultNow(),
    actor: text("actor").notNull(),
    action: text("action").notNull(),
    objectType: text("object_type").notNull(),
    objectId: text("object_id").notNull(),
    detail: jsonb("detail").notNull(),
  },
  (t) => [index("audit_log_tenant_time").on(t.tenantId, t.at)],
);

export const reconcileRuns = pgTable("reconcile_runs", {
  id: serial("id").primaryKey(),
  tenantId: text("tenant_id").notNull(),
  startedAt: ts("started_at").notNull(),
  finishedAt: ts("finished_at").notNull(),
  durationMs: integer("duration_ms").notNull(),
  metricsVersion: text("metrics_version").notNull(),
  eventsProcessed: integer("events_processed").notNull(),
  runsBuilt: integer("runs_built").notNull(),
  exceptionsFound: integer("exceptions_found").notNull(),
  stats: jsonb("stats").notNull(),
});
