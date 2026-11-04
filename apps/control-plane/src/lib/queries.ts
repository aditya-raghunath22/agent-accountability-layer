import "server-only";
import { sql } from "@/db/client";
import type { MandateRules } from "./mandate-types";
import { DEMO_TENANT } from "./seed-data";

export const TENANT = DEMO_TENANT.id;

// ---------------------------------------------------------------------------
// Reference data
// ---------------------------------------------------------------------------

export type Agent = {
  agent_id: string;
  name: string;
  platform: string;
  platform_label: string;
  owner_person_id: string;
  owner_name: string;
  owner_role: string;
  business_unit: string;
  cost_centre: string;
  workflow: string;
  role: string;
  description: string;
};

export async function getAgents(): Promise<Agent[]> {
  return sql<Agent[]>`
    select a.*, p.name as owner_name, p.role as owner_role
    from agents a left join people p on p.tenant_id = a.tenant_id and p.person_id = a.owner_person_id
    where a.tenant_id = ${TENANT} order by a.role, a.agent_id`;
}

export async function getPeople(): Promise<Map<string, { name: string; role: string }>> {
  const rows = await sql<{ person_id: string; name: string; role: string }[]>`
    select person_id, name, role from people where tenant_id = ${TENANT}`;
  return new Map(rows.map((r) => [r.person_id, { name: r.name, role: r.role }]));
}

export async function getFreshness() {
  const [row] = await sql<{ last_event: Date | null; last_received: Date | null; last_reconcile: Date | null; events: number; metrics_version: string | null }[]>`
    select (select max(occurred_at) from events where tenant_id = ${TENANT}) as last_event,
           (select max(received_at) from events where tenant_id = ${TENANT}) as last_received,
           (select max(finished_at) from reconcile_runs where tenant_id = ${TENANT}) as last_reconcile,
           (select count(*)::int from events where tenant_id = ${TENANT}) as events,
           (select metrics_version from reconcile_runs where tenant_id = ${TENANT} order by id desc limit 1) as metrics_version`;
  return row;
}

export async function getOpenExceptionCount(): Promise<{ total: number; high: number }> {
  const [row] = await sql<{ total: number; high: number }[]>`
    select count(*)::int as total, count(*) filter (where e.severity = 'high')::int as high
    from exceptions e left join exception_reviews r on r.tenant_id = e.tenant_id and r.exception_key = e.exception_key
    where e.tenant_id = ${TENANT} and coalesce(r.status, 'open') = 'open'`;
  return row ?? { total: 0, high: 0 };
}

// ---------------------------------------------------------------------------
// Scorecard metrics
// ---------------------------------------------------------------------------

export type Period = { key: string; label: string; from: string | null; to: string | null };

export async function getPeriods(): Promise<Period[]> {
  const months = await sql<{ month: string }[]>`select distinct month from runs where tenant_id = ${TENANT} order by month`;
  const periods: Period[] = [{ key: "all", label: "All data", from: null, to: null }];
  for (const { month } of months) {
    const [y, m] = month.split("-").map(Number);
    const next = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
    const label = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
    periods.push({ key: month, label, from: `${month}-01`, to: next });
  }
  return periods;
}

export type AgentMetrics = {
  key: string;
  agent_id: string;
  runs: number;
  completed: number;
  stp: number;
  takeovers: number;
  approvals: number;
  failed: number;
  pending: number;
  cost: number;
  cost_allocated: number;
  with_exceptions: number;
  with_writes: number;
  fully_evidenced: number;
  avg_confidence: number | null;
  median_cycle: number | null;
  model_calls: number;
};

const metricSelect = sql`
  count(*)::int as runs,
  count(*) filter (where completed)::int as completed,
  count(*) filter (where completed and not policy_approval and not human_takeover)::int as stp,
  count(*) filter (where human_takeover)::int as takeovers,
  count(*) filter (where policy_approval)::int as approvals,
  count(*) filter (where outcome = 'failed')::int as failed,
  count(*) filter (where outcome in ('awaiting_approval', 'in_progress'))::int as pending,
  coalesce(sum(workflow_cost), 0)::float8 as cost,
  coalesce(sum(cost_allocated), 0)::float8 as cost_allocated,
  count(*) filter (where exception_count > 0)::int as with_exceptions,
  count(*) filter (where writes_claimed > 0)::int as with_writes,
  count(*) filter (where writes_claimed > 0 and writes_confirmed = writes_claimed)::int as fully_evidenced,
  avg(confidence)::float8 as avg_confidence,
  (percentile_cont(0.5) within group (order by cycle_minutes) filter (where completed))::float8 as median_cycle,
  coalesce(sum(model_calls), 0)::int as model_calls`;

const periodFilter = (p?: Period) =>
  p?.from ? sql`and started_at >= ${p.from}::date and started_at < ${p.to}::date` : sql``;

/** Workflow-level metrics for agents that own an outcome (root runs; cost includes delegated sub-agents). */
export async function getAgentMetrics(p?: Period, groupBy: "agent" | "version" | "class" | "week" = "agent"): Promise<AgentMetrics[]> {
  const key =
    groupBy === "version" ? sql`coalesce(agent_version, '?')` : groupBy === "class" ? sql`coalesce(invoice_class, 'unknown')` : groupBy === "week" ? sql`week` : sql`agent_id`;
  return sql<AgentMetrics[]>`
    select agent_id, ${key} as key, ${metricSelect}
    from runs where tenant_id = ${TENANT} and parent_run_id is null ${periodFilter(p)}
    group by agent_id, ${key} order by agent_id, ${key}`;
}

export async function getSubagentMetrics(p?: Period) {
  return sql<{ agent_id: string; runs: number; completed: number; cost: number; failed: number; with_exceptions: number; approvals: number }[]>`
    select agent_id, count(*)::int as runs, count(*) filter (where completed)::int as completed,
           coalesce(sum(cost_total), 0)::float8 as cost, count(*) filter (where outcome = 'failed')::int as failed,
           count(*) filter (where exception_count > 0)::int as with_exceptions,
           count(*) filter (where policy_approval)::int as approvals
    from runs where tenant_id = ${TENANT} and parent_run_id is not null ${periodFilter(p)}
    group by agent_id`;
}

export async function getCompliance(p?: Period) {
  return sql<{ agent_id: string; rule_type: string; pass: number; fail: number; warn: number }[]>`
    select agent_id, rule_type,
           count(*) filter (where result = 'pass')::int as pass,
           count(*) filter (where result = 'fail')::int as fail,
           count(*) filter (where result = 'warn')::int as warn
    from mandate_checks where tenant_id = ${TENANT} ${p?.from ? sql`and at >= ${p.from}::date and at < ${p.to}::date` : sql``}
    group by agent_id, rule_type`;
}

export async function getTotalSpend(p?: Period) {
  const [row] = await sql<{ total: number; metered: number; allocated: number }[]>`
    select coalesce(sum(cost_total), 0)::float8 as total, coalesce(sum(cost_metered), 0)::float8 as metered,
           coalesce(sum(cost_allocated), 0)::float8 as allocated
    from runs where tenant_id = ${TENANT} ${periodFilter(p)}`;
  return row;
}

export async function getWeeklyOutcomes() {
  return sql<{ week: string; outcome: string; n: number }[]>`
    select week, outcome, count(*)::int as n from runs
    where tenant_id = ${TENANT} and parent_run_id is null group by week, outcome order by week`;
}

export async function getMonthlySpendCurve(agentId: string, month: string) {
  return sql<{ day: string; spend: number }[]>`
    select to_char(date_trunc('day', started_at at time zone 'Europe/Berlin'), 'YYYY-MM-DD') as day,
           sum(cost_total)::float8 as spend
    from runs where tenant_id = ${TENANT} and agent_id = ${agentId} and month = ${month}
    group by 1 order by 1`;
}

export async function getVersionTimeline() {
  return sql<{ agent_id: string; agent_version: string; first_seen: Date; runs: number }[]>`
    select agent_id, agent_version, min(started_at) as first_seen, count(*)::int as runs
    from runs where tenant_id = ${TENANT} group by agent_id, agent_version order by agent_id, first_seen`;
}

// ---------------------------------------------------------------------------
// Runs
// ---------------------------------------------------------------------------

export type RunListRow = {
  run_id: string;
  agent_id: string;
  agent_version: string | null;
  started_at: Date;
  vendor_ref: string | null;
  amount_eur: number | null;
  invoice_class: string | null;
  outcome: string;
  workflow_cost: number;
  writes_claimed: number;
  writes_confirmed: number;
  confidence: number | null;
  confidence_label: string;
  exception_count: number;
  mandate_fails: number;
  erp_doc_ref: string | null;
  parent_run_id: string | null;
  model_calls: number;
  child_run_ids: string[];
};

export type RunFilters = {
  agent?: string;
  outcome?: string;
  confidence?: string;
  flag?: string;
  q?: string;
  sub?: boolean;
  page?: number;
  sort?: string;
};

export async function listRuns(f: RunFilters) {
  const pageSize = 50;
  const page = Math.max(1, f.page ?? 1);
  const where = sql`
    tenant_id = ${TENANT}
    ${f.sub ? sql`` : sql`and parent_run_id is null`}
    ${f.agent ? sql`and agent_id = ${f.agent}` : sql``}
    ${f.outcome ? sql`and outcome = ${f.outcome}` : sql``}
    ${f.confidence ? sql`and confidence_label = ${f.confidence}` : sql``}
    ${f.flag === "exceptions" ? sql`and exception_count > 0` : f.flag === "mandate" ? sql`and mandate_fails > 0` : f.flag === "cost" ? sql`and workflow_cost > 2.5` : sql``}
    ${f.q ? sql`and (run_id ilike ${"%" + f.q + "%"} or vendor_ref ilike ${"%" + f.q + "%"} or erp_doc_ref ilike ${"%" + f.q + "%"} or invoice_key ilike ${"%" + f.q + "%"})` : sql``}`;
  const order =
    f.sort === "cost" ? sql`workflow_cost desc` : f.sort === "amount" ? sql`amount_eur desc nulls last` : f.sort === "exceptions" ? sql`exception_count desc, started_at desc` : sql`started_at desc`;
  const rows = await sql<RunListRow[]>`
    select run_id, agent_id, agent_version, started_at, vendor_ref, amount_eur, invoice_class, outcome, workflow_cost,
           writes_claimed, writes_confirmed, confidence, confidence_label, exception_count, mandate_fails, erp_doc_ref,
           parent_run_id, model_calls, child_run_ids
    from runs where ${where} order by ${order} limit ${pageSize} offset ${(page - 1) * pageSize}`;
  const [{ total }] = await sql<{ total: number }[]>`select count(*)::int as total from runs where ${where}`;
  return { rows, total, page, pageSize };
}

export type RunDetail = RunListRow & {
  root_run_id: string;
  platform: string | null;
  entity: string | null;
  initiating_user: string | null;
  effective_identity: string | null;
  identity_type: string | null;
  ended_at: Date | null;
  runtime_status: string;
  outcome_at: Date | null;
  invoice_key: string | null;
  cost_metered: number;
  cost_allocated: number;
  cost_total: number;
  coverage: number | null;
  policy_approval: boolean;
  human_takeover: boolean;
  mandate_warns: number;
  cycle_minutes: number | null;
  completed: boolean;
};

export async function getRun(runId: string) {
  const [run] = await sql<RunDetail[]>`select * from runs where tenant_id = ${TENANT} and run_id = ${runId}`;
  return run ?? null;
}

export async function getWorkflowRuns(rootRunId: string) {
  return sql<RunDetail[]>`select * from runs where tenant_id = ${TENANT} and root_run_id = ${rootRunId} order by started_at`;
}

export type StepRow = {
  seq: number;
  run_id: string | null;
  depth: number;
  at: Date;
  kind: string;
  lane: "agent" | "record" | "human";
  source_system: string;
  event_id: string;
  title: string;
  tool_id: string | null;
  operation_class: string | null;
  object_label: string | null;
  claimed_result: string | null;
  evidence_status: string;
  evidence_event_id: string | null;
  evidence_source: string | null;
  evidence_at: Date | null;
  link_method: string | null;
  link_confidence: number | null;
  identity: string | null;
  identity_type: string | null;
  cost: number | null;
  details: Record<string, unknown>;
};

export async function getSteps(rootRunId: string) {
  return sql<StepRow[]>`select * from run_steps where tenant_id = ${TENANT} and root_run_id = ${rootRunId} order by seq`;
}

export async function getEventPayloads(eventIds: string[]) {
  if (!eventIds.length) return new Map<string, Record<string, unknown>>();
  const rows = await sql<{ event_id: string; payload: Record<string, unknown> }[]>`
    select event_id, payload from events where tenant_id = ${TENANT} and event_id in ${sql(eventIds)}`;
  return new Map(rows.map((r) => [r.event_id, r.payload]));
}

// ---------------------------------------------------------------------------
// Exceptions
// ---------------------------------------------------------------------------

export type ExceptionRow = {
  exception_key: string;
  type: string;
  severity: "high" | "medium" | "low";
  title: string;
  summary: string;
  agent_id: string | null;
  run_id: string | null;
  root_run_id: string | null;
  detected_at: Date;
  evidence: Record<string, unknown>;
  status: string;
  note: string | null;
  reviewer: string | null;
  reviewed_at: Date | null;
};

export async function listExceptions(f: { status?: string; severity?: string; type?: string; agent?: string }) {
  const status = f.status ?? "open";
  return sql<ExceptionRow[]>`
    select e.exception_key, e.type, e.severity, e.title, e.summary, e.agent_id, e.run_id, r.root_run_id, e.detected_at, e.evidence,
           coalesce(v.status, 'open') as status, v.note, v.reviewer, v.reviewed_at
    from exceptions e
    left join exception_reviews v on v.tenant_id = e.tenant_id and v.exception_key = e.exception_key
    left join runs r on r.tenant_id = e.tenant_id and r.run_id = e.run_id
    where e.tenant_id = ${TENANT}
      ${status !== "all" ? sql`and coalesce(v.status, 'open') = ${status}` : sql``}
      ${f.severity ? sql`and e.severity = ${f.severity}` : sql``}
      ${f.type ? sql`and e.type = ${f.type}` : sql``}
      ${f.agent ? sql`and e.agent_id = ${f.agent}` : sql``}
    order by case e.severity when 'high' then 0 when 'medium' then 1 else 2 end, e.detected_at desc`;
}

export async function getExceptionCounts() {
  return sql<{ status: string; severity: string; type: string; n: number }[]>`
    select coalesce(v.status, 'open') as status, e.severity, e.type, count(*)::int as n
    from exceptions e left join exception_reviews v on v.tenant_id = e.tenant_id and v.exception_key = e.exception_key
    where e.tenant_id = ${TENANT} group by 1, 2, 3`;
}

export async function getException(key: string) {
  const [row] = await sql<ExceptionRow[]>`
    select e.exception_key, e.type, e.severity, e.title, e.summary, e.agent_id, e.run_id, r.root_run_id, e.detected_at, e.evidence,
           coalesce(v.status, 'open') as status, v.note, v.reviewer, v.reviewed_at
    from exceptions e
    left join exception_reviews v on v.tenant_id = e.tenant_id and v.exception_key = e.exception_key
    left join runs r on r.tenant_id = e.tenant_id and r.run_id = e.run_id
    where e.tenant_id = ${TENANT} and e.exception_key = ${key}`;
  return row ?? null;
}

export async function getExceptionsForRuns(runIds: string[]) {
  if (!runIds.length) return [];
  return sql<ExceptionRow[]>`
    select e.exception_key, e.type, e.severity, e.title, e.summary, e.agent_id, e.run_id, null as root_run_id, e.detected_at, e.evidence,
           coalesce(v.status, 'open') as status, v.note, v.reviewer, v.reviewed_at
    from exceptions e left join exception_reviews v on v.tenant_id = e.tenant_id and v.exception_key = e.exception_key
    where e.tenant_id = ${TENANT} and e.run_id in ${sql(runIds)}
    order by case e.severity when 'high' then 0 when 'medium' then 1 else 2 end`;
}

export async function getAuditTrail(objectId?: string, limit = 50) {
  return sql<{ id: number; at: Date; actor: string; action: string; object_type: string; object_id: string; detail: Record<string, unknown> }[]>`
    select id, at, actor, action, object_type, object_id, detail from audit_log
    where tenant_id = ${TENANT} ${objectId ? sql`and object_id = ${objectId}` : sql``}
    order by at desc, id desc limit ${limit}`;
}

// ---------------------------------------------------------------------------
// Mandates
// ---------------------------------------------------------------------------

export type MandateRow = {
  id: number;
  agent_id: string;
  version: number;
  autonomy_level: string;
  rules: MandateRules;
  note: string | null;
  created_by: string;
  created_at: Date;
  is_active: boolean;
};

export async function getMandates() {
  return sql<MandateRow[]>`select * from mandates where tenant_id = ${TENANT} order by agent_id, version desc`;
}

// ---------------------------------------------------------------------------
// Evidence sources
// ---------------------------------------------------------------------------

export async function getSourceStats() {
  return sql<{ source_system: string; events: number; first: Date; last: Date; event_types: string[] }[]>`
    select source_system, count(*)::int as events, min(occurred_at) as first, max(occurred_at) as last,
           array_agg(distinct event_type) as event_types
    from events where tenant_id = ${TENANT} group by source_system order by source_system`;
}

export async function getLinkStats() {
  return sql<{ evidence_source: string; link_method: string; n: number; avg_conf: number }[]>`
    select evidence_source, link_method, count(*)::int as n, avg(link_confidence)::float8 as avg_conf
    from run_steps where tenant_id = ${TENANT} and evidence_source is not null and link_method is not null
    group by 1, 2 order by 1, 2`;
}

export async function getEvidenceStatusStats() {
  return sql<{ evidence_status: string; n: number }[]>`
    select evidence_status, count(*)::int as n from run_steps
    where tenant_id = ${TENANT} and kind in ('tool_call') and operation_class in ('write', 'send')
    group by 1`;
}

export async function getRedactionStats() {
  return sql<{ field: string; action: string; n: number }[]>`
    select r->>'field' as field, r->>'action' as action, count(*)::int as n
    from events e, jsonb_array_elements(coalesce(e.payload->'redactions', '[]'::jsonb)) r
    where e.tenant_id = ${TENANT} group by 1, 2 order by n desc`;
}

export async function getCollectors() {
  return sql<{ id: string; name: string; location: string | null; token_prefix: string; last_seen_at: Date | null; last_version: string | null }[]>`
    select id, name, location, token_prefix, last_seen_at, last_version from collectors where tenant_id = ${TENANT}`;
}

export async function getRecentBatches(limit = 12) {
  return sql<{ id: string; received_at: Date; event_count: number; accepted: number; duplicates: number; rejected: number; payload_digest: string }[]>`
    select id, received_at, event_count, accepted, duplicates, rejected, payload_digest from ingest_batches
    where tenant_id = ${TENANT} order by received_at desc limit ${limit}`;
}

export async function getBatchTotals() {
  const [row] = await sql<{ batches: number; received: number; accepted: number; duplicates: number; rejected: number }[]>`
    select count(*)::int as batches, coalesce(sum(event_count), 0)::int as received, coalesce(sum(accepted), 0)::int as accepted,
           coalesce(sum(duplicates), 0)::int as duplicates, coalesce(sum(rejected), 0)::int as rejected
    from ingest_batches where tenant_id = ${TENANT}`;
  return row;
}

export async function getReconcileRuns(limit = 5) {
  return sql<{ id: number; finished_at: Date; duration_ms: number; metrics_version: string; events_processed: number; runs_built: number; exceptions_found: number; stats: Record<string, number> }[]>`
    select id, finished_at, duration_ms, metrics_version, events_processed, runs_built, exceptions_found, stats
    from reconcile_runs where tenant_id = ${TENANT} order by id desc limit ${limit}`;
}

export async function getUnattributedAudit() {
  const [row] = await sql<{ total: number; linked: number }[]>`
    select (stats->>'auditEvents')::int as total, (stats->>'auditLinked')::int as linked
    from reconcile_runs where tenant_id = ${TENANT} order by id desc limit 1`;
  return row ?? null;
}
