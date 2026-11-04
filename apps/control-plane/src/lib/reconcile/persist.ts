import type postgres from "postgres";
import { sql as defaultSql } from "@/db/client";
import type { Envelope } from "../envelope";
import type { MandateRules } from "../mandate-types";
import { METRICS_VERSION, reconcile, type MandateInput } from "./engine";

type Sql = postgres.Sql | postgres.TransactionSql;

/**
 * Dates are sent as ISO strings: inside the Next.js server runtime `instanceof Date` can fail across
 * module realms, which breaks the driver's type inference.
 */
export const toDbValue = (v: unknown) =>
  v != null && typeof v === "object" && typeof (v as Date).toISOString === "function" ? (v as Date).toISOString() : v;

export async function insertChunked(tx: Sql, table: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const cols = Object.keys(rows[0]);
  const size = Math.max(1, Math.floor(30000 / cols.length));
  for (let i = 0; i < rows.length; i += size) {
    const chunk = rows.slice(i, i + size).map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, toDbValue(v)])));
    await tx`insert into ${tx(table)} ${tx(chunk as Record<string, postgres.ParameterOrJSON<never>>[], cols)}`;
  }
}

export async function loadActiveMandates(sql: Sql, tenantId: string): Promise<Map<string, MandateInput>> {
  const rows = await sql<{ agent_id: string; version: number; rules: MandateRules }[]>`
    select agent_id, version, rules from mandates where tenant_id = ${tenantId} and is_active`;
  return new Map(rows.map((r) => [r.agent_id, { version: r.version, rules: r.rules }]));
}

export type ReconcileSummary = {
  status: "ok";
  tenant_id: string;
  metrics_version: string;
  events: number;
  runs: number;
  workflows: number;
  exceptions: number;
  duration_ms: number;
};

export async function runReconcile(tenantId: string, sql: postgres.Sql = defaultSql): Promise<ReconcileSummary> {
  const started = Date.now();
  const j = (v: unknown) => JSON.stringify(v);

  // One transaction holding a per-tenant advisory lock: concurrent reconciliations (e.g. on several serverless
  // instances) are serialized, and each one reads the evidence it writes from, so a stale pass can't win.
  const result = await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtext(${"aal-reconcile:" + tenantId}))`;
    const evRows = await tx<{ payload: Envelope }[]>`select payload from events where tenant_id = ${tenantId}`;
    const mandates = await loadActiveMandates(tx, tenantId);
    const result = reconcile(evRows.map((r) => r.payload), mandates);

    for (const t of ["runs", "run_steps", "mandate_checks", "exceptions"]) {
      await tx`delete from ${tx(t)} where tenant_id = ${tenantId}`;
    }
    await insertChunked(
      tx,
      "runs",
      result.runs.map((r) => ({
        tenant_id: tenantId,
        run_id: r.runId,
        root_run_id: r.rootRunId,
        parent_run_id: r.parentRunId,
        agent_id: r.agentId,
        agent_version: r.agentVersion,
        platform: r.platform,
        entity: r.entity,
        initiating_user: r.initiatingUser,
        effective_identity: r.effectiveIdentity,
        identity_type: r.identityType,
        started_at: r.startedAt,
        ended_at: r.endedAt,
        week: r.week,
        month: r.month,
        runtime_status: r.runtimeStatus,
        outcome: r.outcome,
        outcome_at: r.outcomeAt,
        completed: r.completed,
        invoice_key: r.invoiceKey,
        vendor_ref: r.vendorRef,
        amount_eur: r.amountEur,
        invoice_class: r.invoiceClass,
        erp_doc_ref: r.erpDocRef,
        cost_metered: r.costMetered,
        cost_allocated: r.costAllocated,
        cost_total: r.costTotal,
        workflow_cost: r.workflowCost,
        model_calls: r.modelCalls,
        tool_calls: r.toolCalls,
        writes_claimed: r.writesClaimed,
        writes_confirmed: r.writesConfirmed,
        coverage: r.coverage,
        confidence: r.confidence,
        confidence_label: r.confidenceLabel,
        policy_approval: r.policyApproval,
        human_takeover: r.humanTakeover,
        exception_count: r.exceptionCount,
        mandate_fails: r.mandateFails,
        mandate_warns: r.mandateWarns,
        cycle_minutes: r.cycleMinutes,
        child_run_ids: j(r.childRunIds),
      })),
    );
    await insertChunked(
      tx,
      "run_steps",
      result.steps.map((s) => ({
        tenant_id: tenantId,
        root_run_id: s.rootRunId,
        seq: s.seq,
        run_id: s.runId,
        depth: s.depth,
        at: s.at,
        kind: s.kind,
        lane: s.lane,
        source_system: s.sourceSystem,
        event_id: s.eventId,
        title: s.title,
        tool_id: s.toolId,
        operation_class: s.operationClass,
        object_label: s.objectLabel,
        claimed_result: s.claimedResult,
        evidence_status: s.evidenceStatus,
        evidence_event_id: s.evidenceEventId,
        evidence_source: s.evidenceSource,
        evidence_at: s.evidenceAt,
        link_method: s.linkMethod,
        link_confidence: s.linkConfidence,
        identity: s.identity,
        identity_type: s.identityType,
        cost: s.cost,
        details: j(s.details),
      })),
    );
    await insertChunked(
      tx,
      "mandate_checks",
      result.checks.map((c) => ({
        tenant_id: tenantId,
        agent_id: c.agentId,
        mandate_version: c.mandateVersion,
        run_id: c.runId,
        event_id: c.eventId,
        rule_type: c.ruleType,
        result: c.result,
        detail: c.detail,
        at: c.at,
      })),
    );
    await insertChunked(
      tx,
      "exceptions",
      result.exceptions.map((e) => ({
        tenant_id: tenantId,
        exception_key: e.exceptionKey,
        type: e.type,
        severity: e.severity,
        title: e.title,
        summary: e.summary,
        agent_id: e.agentId,
        run_id: e.runId,
        detected_at: e.detectedAt,
        evidence: j(e.evidence),
      })),
    );
    const duration = Date.now() - started;
    await tx`insert into reconcile_runs (tenant_id, started_at, finished_at, duration_ms, metrics_version, events_processed, runs_built, exceptions_found, stats)
             values (${tenantId}, ${new Date(started).toISOString()}::timestamptz, ${new Date().toISOString()}::timestamptz, ${duration}, ${METRICS_VERSION}, ${result.stats.events},
                     ${result.stats.runs}, ${result.stats.exceptions}, ${j(result.stats)}::text::jsonb)`;
    return result;
  });

  return {
    status: "ok",
    tenant_id: tenantId,
    metrics_version: METRICS_VERSION,
    events: result.stats.events,
    runs: result.stats.runs,
    workflows: result.stats.rootRuns,
    exceptions: result.stats.exceptions,
    duration_ms: Date.now() - started,
  };
}

// ---------------------------------------------------------------------------
// Coalescing scheduler: ingestion can arrive in bursts of batches. Within one process at most one
// reconciliation runs per tenant, and requests that arrive meanwhile collapse into one follow-up run.
// Across processes the advisory lock above serializes them. (Production would use a durable job queue.)
// ---------------------------------------------------------------------------

type State = { running: Promise<ReconcileSummary> | null; pending: boolean };
const g = globalThis as unknown as { __aalReconcile?: Map<string, State> };
const states = (g.__aalReconcile ??= new Map());

export function requestReconcile(tenantId: string): Promise<ReconcileSummary> {
  const st: State = states.get(tenantId) ?? { running: null, pending: false };
  states.set(tenantId, st);
  if (st.running) {
    // The running loop re-runs while `pending` is set, so its result already includes this request.
    st.pending = true;
    return st.running;
  }
  const loop = async (): Promise<ReconcileSummary> => {
    let summary: ReconcileSummary;
    do {
      st.pending = false;
      summary = await runReconcile(tenantId);
    } while (st.pending);
    return summary;
  };
  st.running = loop().finally(() => {
    st.running = null;
  });
  return st.running;
}
