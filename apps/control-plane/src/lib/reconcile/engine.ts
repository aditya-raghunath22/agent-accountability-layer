/**
 * Workflow reconstruction engine (pure; no I/O).
 *
 * Input: canonical events for one tenant + the active mandate per agent.
 * Output: runs, timeline steps, mandate checks and exceptions.
 *
 * The core idea from ADR-001: the runtime says what an agent *attempted*; the system of record says what
 * actually *changed*. Every write an agent claims is matched against independent evidence, and every match
 * records how it was made (direct reference, business key, or time window) and how confident it is.
 */
import type { Envelope } from "../envelope";
import type { MandateRules } from "../mandate-types";
import { eur } from "../format";

export const METRICS_VERSION = "2026.11-1";

export type MandateInput = { version: number; rules: MandateRules };

export type EvidenceStatus =
  | "confirmed" // runtime claimed success and the system of record agrees
  | "unconfirmed" // runtime claimed success; no record found
  | "contradicted" // runtime claimed failure/timeout; the record shows it happened
  | "consistent_failure" // runtime claimed failure; no record (as expected)
  | "observed" // a read with a matching audit record (not required)
  | "not_required" // reads/compute: no independent evidence expected
  | "record"; // the step *is* system-of-record evidence (human action, approval, payment)

export type RunRow = {
  runId: string;
  rootRunId: string;
  parentRunId: string | null;
  agentId: string;
  agentVersion: string | null;
  platform: string | null;
  entity: string | null;
  initiatingUser: string | null;
  effectiveIdentity: string | null;
  identityType: string | null;
  startedAt: Date;
  endedAt: Date | null;
  week: string;
  month: string;
  runtimeStatus: string;
  outcome: string;
  outcomeAt: Date | null;
  completed: boolean;
  invoiceKey: string | null;
  vendorRef: string | null;
  amountEur: number | null;
  invoiceClass: string | null;
  erpDocRef: string | null;
  costMetered: number;
  costAllocated: number;
  costTotal: number;
  workflowCost: number;
  modelCalls: number;
  toolCalls: number;
  writesClaimed: number;
  writesConfirmed: number;
  coverage: number | null;
  confidence: number | null;
  confidenceLabel: string;
  policyApproval: boolean;
  humanTakeover: boolean;
  exceptionCount: number;
  mandateFails: number;
  mandateWarns: number;
  cycleMinutes: number | null;
  childRunIds: string[];
};

export type StepRow = {
  rootRunId: string;
  seq: number;
  runId: string | null;
  depth: number;
  at: Date;
  kind: string;
  lane: "agent" | "record" | "human";
  sourceSystem: string;
  eventId: string;
  title: string;
  toolId: string | null;
  operationClass: string | null;
  objectLabel: string | null;
  claimedResult: string | null;
  evidenceStatus: EvidenceStatus;
  evidenceEventId: string | null;
  evidenceSource: string | null;
  evidenceAt: Date | null;
  linkMethod: string | null;
  linkConfidence: number | null;
  identity: string | null;
  identityType: string | null;
  cost: number | null;
  details: Record<string, unknown>;
};

export type CheckRow = {
  agentId: string;
  mandateVersion: number;
  runId: string;
  eventId: string | null;
  ruleType: string;
  result: "pass" | "fail" | "warn";
  detail: string;
  at: Date;
};

export type ExceptionRow = {
  exceptionKey: string;
  type: string;
  severity: "high" | "medium" | "low";
  title: string;
  summary: string;
  agentId: string | null;
  runId: string | null;
  detectedAt: Date;
  evidence: Record<string, unknown>;
};

export type ReconcileResult = {
  runs: RunRow[];
  steps: StepRow[];
  checks: CheckRow[];
  exceptions: ExceptionRow[];
  stats: Record<string, number>;
};

// ---------------------------------------------------------------------------

type Ev = Envelope & { _t: number };

type Link = {
  evidence: Ev;
  method: "direct_ref" | "business_key" | "time_window";
  confidence: number;
  candidates: number;
  windowCandidates?: number;
  identityAgrees: boolean;
};

type ToolEval = { tc: Ev; status: EvidenceStatus; link: Link | null };

type RunAgg = {
  runId: string;
  parentRunId: string | null;
  agentId: string;
  agentVersion: string | null;
  platform: string | null;
  entity: string | null;
  initiatingUser: string | null;
  effectiveIdentity: string | null;
  identityType: string | null;
  startedAt: number;
  endedAt: number | null;
  runtimeStatus: string;
  reason: string | null;
  triggerRef: string | null;
  started: Ev | null;
  completedEv: Ev | null;
  modelCalls: Ev[];
  toolCalls: Ev[];
  costMetered: number;
  costAllocated: number;
  children: string[];
  // filled during linking
  evals: Map<string, ToolEval>;
  extraSteps: { ev: Ev; kind: string; lane: StepRow["lane"]; title: string; method?: string; confidence?: number }[];
  erpDocRef: string | null;
  postedAt: number | null;
  awaitingApproval: boolean;
  approvalRejected: boolean;
  humanCompleted: boolean;
  paid: Ev | null;
};

const WRITE_EXPECT: Record<string, { kind: "audit" | "approval"; ops?: string[] }> = {
  "sheets.append_row": { kind: "audit", ops: ["row_appended"] },
  "erp.post_invoice": { kind: "audit", ops: ["invoice_posted"] },
  "erp.park_invoice": { kind: "audit", ops: ["invoice_parked"] },
  "erp.create_vendor": { kind: "audit", ops: ["vendor_created"] },
  "erp.update_vendor": { kind: "audit", ops: ["vendor_updated"] },
  "mail.send_message": { kind: "audit", ops: ["mail_sent"] },
  "approval.request": { kind: "approval" },
  "workflow.escalate_to_human": { kind: "approval" },
};

export const TOOL_TITLES: Record<string, string> = {
  "mail.read_message": "Read supplier email",
  "mail.send_message": "Emailed supplier",
  "sheets.append_row": "Logged invoice in AP tracker",
  "erp.lookup_vendor": "Looked up vendor in ERP",
  "erp.create_vendor": "Created vendor in ERP",
  "erp.update_vendor": "Changed vendor master data",
  "erp.park_invoice": "Parked invoice for approval",
  "erp.post_invoice": "Posted invoice to ERP",
  "approval.request": "Requested human approval",
  "workflow.escalate_to_human": "Escalated to a person",
  "agent.delegate": "Delegated to sub-agent",
};

const OP_TITLES: Record<string, string> = {
  invoice_posted: "Invoice posted in ERP",
  invoice_parked: "Invoice parked in ERP",
  parked_invoice_posted: "Parked invoice posted in ERP",
  vendor_created: "Vendor created in ERP",
  vendor_updated: "Vendor updated in ERP",
  row_appended: "Row appended to workbook",
  mail_accessed: "Mailbox item accessed",
  mail_sent: "Email sent",
};

const ERP_INVOICE_OPS = new Set(["invoice_posted", "invoice_parked", "parked_invoice_posted"]);
const FINANCIAL_TOOLS = new Set([
  "erp.post_invoice",
  "erp.park_invoice",
  "erp.create_vendor",
  "erp.update_vendor",
  "approval.request",
  "workflow.escalate_to_human",
]);

const t = (iso: string) => Date.parse(iso);
const attr = (e: Envelope, k: string) => (e.attributes ? e.attributes[k] : undefined);
const sattr = (e: Envelope, k: string): string | null => {
  const v = attr(e, k);
  return v == null ? null : String(v);
};
const nattr = (e: Envelope, k: string): number | null => {
  const v = attr(e, k);
  return typeof v === "number" ? v : v == null ? null : Number(v);
};
const objKey = (o: { system: string; type: string; ref?: string | null }, ref?: string | null) =>
  `${o.system}:${o.type}:${ref ?? o.ref ?? ""}`;
const pushMap = <K, V>(m: Map<K, V[]>, k: K, v: V) => {
  const a = m.get(k);
  if (a) a.push(v);
  else m.set(k, [v]);
};
const round = (n: number, d = 6) => Math.round(n * 10 ** d) / 10 ** d;

function weekStart(ms: number): string {
  const d = new Date(ms);
  const day = (d.getUTCDay() + 6) % 7; // Monday = 0
  const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day));
  return m.toISOString().slice(0, 10);
}
const monthOf = (ms: number) => new Date(ms).toISOString().slice(0, 7);

function workbookOf(e: Envelope): string | null {
  const w = sattr(e, "workbook");
  if (w) return w;
  const ref = e.object?.ref;
  return ref && ref.includes("!") ? ref.split("!")[0] : null;
}

function confidenceLabel(c: number | null, gaps: number): string {
  if (gaps > 0) return "gap";
  if (c == null) return "n/a";
  if (c >= 0.9) return "high";
  if (c >= 0.7) return "medium";
  return "low";
}

export function reconcile(
  input: Envelope[],
  mandates: Map<string, MandateInput>,
  opts: { asOf?: Date } = {},
): ReconcileResult {
  const events: Ev[] = input.map((e) => ({ ...e, _t: t(e.occurred_at) })).sort((a, b) => a._t - b._t);
  const asOf = opts.asOf ?? new Date(Math.max(...events.map((e) => t(e.observed_at)), 0));

  // ---- 1. Partition --------------------------------------------------------
  const runs = new Map<string, RunAgg>();
  const audits: Ev[] = [];
  const approvalReqs: Ev[] = [];
  const approvalDecs: Ev[] = [];
  const outcomes: Ev[] = [];
  const allocations: Ev[] = [];

  const getRun = (e: Ev): RunAgg => {
    const id = e.run!.run_id;
    let r = runs.get(id);
    if (!r) {
      r = {
        runId: id,
        parentRunId: e.run!.parent_run_id ?? null,
        agentId: e.agent?.agent_id ?? "unknown",
        agentVersion: e.agent?.agent_version ?? null,
        platform: e.agent?.platform ?? null,
        entity: null,
        initiatingUser: null,
        effectiveIdentity: null,
        identityType: null,
        startedAt: e._t,
        endedAt: null,
        runtimeStatus: "running",
        reason: null,
        triggerRef: null,
        started: null,
        completedEv: null,
        modelCalls: [],
        toolCalls: [],
        costMetered: 0,
        costAllocated: 0,
        children: [],
        evals: new Map(),
        extraSteps: [],
        erpDocRef: null,
        postedAt: null,
        awaitingApproval: false,
        approvalRejected: false,
        humanCompleted: false,
        paid: null,
      };
      runs.set(id, r);
    }
    return r;
  };

  for (const e of events) {
    switch (e.event_type) {
      case "run.started": {
        const r = getRun(e);
        r.started = e;
        r.startedAt = e._t;
        r.parentRunId = e.run?.parent_run_id ?? r.parentRunId;
        r.agentVersion = e.agent?.agent_version ?? r.agentVersion;
        r.platform = e.agent?.platform ?? r.platform;
        r.entity = sattr(e, "entity");
        r.initiatingUser = e.actor?.initiating_user_id ?? null;
        r.effectiveIdentity = e.actor?.effective_identity ?? null;
        r.identityType = e.actor?.identity_type ?? null;
        r.triggerRef = sattr(e, "message_ref") ?? (e.object?.type === "email" ? (e.object.ref ?? null) : null);
        break;
      }
      case "run.completed": {
        const r = getRun(e);
        r.completedEv = e;
        r.endedAt = e._t;
        r.runtimeStatus = sattr(e, "status") ?? "completed";
        r.reason = sattr(e, "reason");
        if (e.cost) r.costMetered += e.cost.amount;
        break;
      }
      case "model.call": {
        const r = getRun(e);
        r.modelCalls.push(e);
        if (e.cost) r.costMetered += e.cost.amount;
        break;
      }
      case "tool.call": {
        const r = getRun(e);
        r.toolCalls.push(e);
        if (!r.effectiveIdentity && e.actor?.effective_identity) {
          r.effectiveIdentity = e.actor.effective_identity;
          r.identityType = e.actor.identity_type ?? null;
        }
        break;
      }
      case "app.audit":
        audits.push(e);
        break;
      case "approval.requested":
        approvalReqs.push(e);
        break;
      case "approval.decided":
        approvalDecs.push(e);
        break;
      case "outcome.updated":
        outcomes.push(e);
        break;
      case "cost.allocated":
        allocations.push(e);
        break;
    }
  }

  // Parent/child structure
  for (const r of runs.values()) {
    if (r.parentRunId && runs.has(r.parentRunId)) runs.get(r.parentRunId)!.children.push(r.runId);
  }
  const rootOf = (r: RunAgg): RunAgg => {
    let cur = r;
    const seen = new Set<string>();
    while (cur.parentRunId && runs.has(cur.parentRunId) && !seen.has(cur.runId)) {
      seen.add(cur.runId);
      cur = runs.get(cur.parentRunId)!;
    }
    return cur;
  };
  // Inherit business attributes for child runs from their parent where missing
  for (const r of runs.values()) {
    if (r.parentRunId && runs.has(r.parentRunId)) {
      const p = runs.get(r.parentRunId)!;
      r.entity = r.entity ?? p.entity;
      r.initiatingUser = r.initiatingUser ?? p.initiatingUser;
    }
  }

  // ---- 2. Index system-of-record evidence ---------------------------------
  const auditByObj = new Map<string, Ev[]>();
  const auditByInvoiceKey = new Map<string, Ev[]>();
  const auditByVendor = new Map<string, Ev[]>();
  const auditByWorkbook = new Map<string, Ev[]>();
  const mailSent: Ev[] = [];
  for (const a of audits) {
    if (a.object) pushMap(auditByObj, objKey(a.object), a);
    const op = a.tool?.operation ?? "";
    const ik = sattr(a, "invoice_key");
    if (ik && ERP_INVOICE_OPS.has(op)) pushMap(auditByInvoiceKey, ik, a);
    if (op.startsWith("vendor_")) {
      const v = sattr(a, "vendor_ref") ?? a.object?.ref ?? null;
      if (v) pushMap(auditByVendor, v, a);
    }
    if (op === "row_appended") {
      const wb = workbookOf(a);
      if (wb) pushMap(auditByWorkbook, wb, a);
    }
    if (op === "mail_sent") mailSent.push(a);
  }
  const approvalsById = new Map<string, { req: Ev | null; dec: Ev | null }>();
  for (const a of approvalReqs) {
    const id = a.approval!.approval_id;
    approvalsById.set(id, { req: a, dec: approvalsById.get(id)?.dec ?? null });
  }
  for (const a of approvalDecs) {
    const id = a.approval!.approval_id;
    const cur = approvalsById.get(id);
    approvalsById.set(id, { req: cur?.req ?? null, dec: a });
  }
  const outcomesByRef = new Map<string, Ev[]>();
  for (const o of outcomes) pushMap(outcomesByRef, o.outcome!.ref, o);

  const claimed = new Map<string, string>(); // evidence event_id -> tool call event_id

  // ---- 3. Link claimed writes to evidence ----------------------------------
  const allToolCalls: { r: RunAgg; tc: Ev }[] = [];
  for (const r of runs.values()) for (const tc of r.toolCalls) allToolCalls.push({ r, tc });
  allToolCalls.sort((a, b) => a.tc._t - b.tc._t);

  const identityAgrees = (tc: Ev, ev: Ev) =>
    !!tc.actor?.effective_identity && tc.actor.effective_identity === ev.actor?.effective_identity;

  const pickNearest = (tc: Ev, cands: Ev[]) =>
    cands.reduce((best, c) => (Math.abs(c._t - tc._t) < Math.abs(best._t - tc._t) ? c : best), cands[0]);

  const finishLink = (tc: Ev, ev: Ev, method: Link["method"], base: number, candidates: number, windowCandidates?: number): Link => {
    let c = base;
    const agrees = identityAgrees(tc, ev);
    if (method !== "direct_ref") {
      if (!agrees) c -= 0.25;
      if (tc.actor?.identity_type === "delegated_user") c -= 0.1;
      if (candidates > 1) c = Math.min(c, 0.5);
    }
    return { evidence: ev, method, confidence: round(Math.max(0.05, c), 2), candidates, windowCandidates, identityAgrees: agrees };
  };

  const directLink = (tc: Ev): Link | null => {
    const spec = WRITE_EXPECT[tc.tool!.tool_id];
    if (!spec) return null;
    const ref = tc.action?.external_ref ?? tc.object?.ref ?? null;
    if (!ref) return null;
    if (spec.kind === "approval") {
      const ap = approvalsById.get(ref);
      if (ap?.req && !claimed.has(ap.req.event_id)) return finishLink(tc, ap.req, "direct_ref", 0.95, 1);
      return null;
    }
    if (!tc.object) return null;
    const cands = (auditByObj.get(objKey(tc.object, ref)) ?? []).filter(
      (a) => spec.ops!.includes(a.tool?.operation ?? "") && !claimed.has(a.event_id),
    );
    if (!cands.length) return null;
    return finishLink(tc, pickNearest(tc, cands), "direct_ref", 0.95, 1);
  };

  const inWindow = (tc: Ev, ev: Ev, before: number, after: number) => ev._t >= tc._t - before && ev._t <= tc._t + after;

  const keyLink = (tc: Ev): Link | null => {
    const tool = tc.tool!.tool_id;
    const spec = WRITE_EXPECT[tool];
    if (!spec) return null;
    if (spec.kind === "approval") {
      const type = sattr(tc, "approval_type");
      const ik = sattr(tc, "invoice_key");
      const vr = sattr(tc, "vendor_ref");
      const cands = approvalReqs.filter(
        (a) =>
          !claimed.has(a.event_id) &&
          inWindow(tc, a, 60_000, 15 * 60_000) &&
          (!type || sattr(a, "approval_type") === type) &&
          ((ik && sattr(a, "invoice_key") === ik) || (!ik && vr && sattr(a, "vendor_ref") === vr)),
      );
      if (cands.length) return finishLink(tc, pickNearest(tc, cands), "business_key", 0.85, cands.length);
      // No business key (e.g. extraction failed before the invoice was read): same task type, same requester, close in time
      const byRequester = approvalReqs.filter(
        (a) =>
          !claimed.has(a.event_id) &&
          inWindow(tc, a, 60_000, 5 * 60_000) &&
          (!type || sattr(a, "approval_type") === type) &&
          identityAgrees(tc, a),
      );
      if (!byRequester.length) return null;
      return finishLink(tc, pickNearest(tc, byRequester), "time_window", 0.7, byRequester.length);
    }
    const ops = spec.ops!;
    if (tool === "erp.post_invoice" || tool === "erp.park_invoice") {
      const ik = sattr(tc, "invoice_key");
      if (!ik) return null;
      const cands = (auditByInvoiceKey.get(ik) ?? []).filter(
        (a) => ops.includes(a.tool?.operation ?? "") && !claimed.has(a.event_id) && inWindow(tc, a, 120_000, 30 * 60_000),
      );
      if (!cands.length) return null;
      // How ambiguous would a pure time-window match have been? (same operation, same identity, ±10 min)
      const windowCandidates = audits.filter(
        (a) =>
          ops.includes(a.tool?.operation ?? "") &&
          a.actor?.effective_identity === tc.actor?.effective_identity &&
          inWindow(tc, a, 10 * 60_000, 10 * 60_000),
      ).length;
      return finishLink(tc, pickNearest(tc, cands), "business_key", 0.85, cands.length, windowCandidates);
    }
    if (tool === "erp.create_vendor" || tool === "erp.update_vendor") {
      const vr = sattr(tc, "vendor_ref") ?? tc.object?.ref ?? null;
      if (!vr) return null;
      const field = sattr(tc, "field");
      const cands = (auditByVendor.get(vr) ?? []).filter(
        (a) =>
          ops.includes(a.tool?.operation ?? "") &&
          !claimed.has(a.event_id) &&
          (!field || sattr(a, "field") === field) &&
          inWindow(tc, a, 120_000, 30 * 60_000),
      );
      if (!cands.length) return null;
      return finishLink(tc, pickNearest(tc, cands), "business_key", 0.85, cands.length);
    }
    if (tool === "sheets.append_row") {
      const wb = workbookOf(tc);
      const pool = wb ? (auditByWorkbook.get(wb) ?? []) : audits.filter((a) => a.tool?.operation === "row_appended");
      const cands = pool.filter(
        (a) => !claimed.has(a.event_id) && identityAgrees(tc, a) && inWindow(tc, a, 30_000, 5 * 60_000),
      );
      if (!cands.length) return null;
      return finishLink(tc, pickNearest(tc, cands), "time_window", 0.7, cands.length);
    }
    if (tool === "mail.send_message") {
      const cands = mailSent.filter(
        (a) => !claimed.has(a.event_id) && identityAgrees(tc, a) && inWindow(tc, a, 30_000, 5 * 60_000),
      );
      if (!cands.length) return null;
      return finishLink(tc, pickNearest(tc, cands), "time_window", 0.7, cands.length);
    }
    return null;
  };

  const statusFor = (tc: Ev, link: Link | null): EvidenceStatus => {
    const result = tc.action?.result ?? "unknown";
    const success = result === "success";
    if (link) return success ? "confirmed" : "contradicted";
    return success ? "unconfirmed" : "consistent_failure";
  };

  // Pass A: direct references (strongest evidence claims first)
  for (const { r, tc } of allToolCalls) {
    const cls = tc.tool?.operation_class;
    if (cls !== "write" && cls !== "send") continue;
    const link = directLink(tc);
    if (link) {
      claimed.set(link.evidence.event_id, tc.event_id);
      r.evals.set(tc.event_id, { tc, status: statusFor(tc, link), link });
    }
  }
  // Trigger evidence: the mailbox access that started the run (linked before reads can claim it)
  for (const r of runs.values()) {
    if (!r.triggerRef) continue;
    const cands = (auditByObj.get(`mail:email:${r.triggerRef}`) ?? []).filter(
      (a) => a.tool?.operation === "mail_accessed" && !claimed.has(a.event_id) && a._t <= r.startedAt + 60_000,
    );
    if (cands.length) {
      const ev = cands[cands.length - 1];
      claimed.set(ev.event_id, `trigger:${r.runId}`);
      r.extraSteps.push({ ev, kind: "trigger", lane: "record", title: "Mailbox audit: supplier email opened", method: "direct_ref", confidence: 0.95 });
    }
  }

  // Pass B: business keys and time windows for the rest
  for (const { r, tc } of allToolCalls) {
    if (r.evals.has(tc.event_id)) continue;
    const cls = tc.tool?.operation_class;
    if (cls === "write" || cls === "send") {
      const link = keyLink(tc);
      if (link) claimed.set(link.evidence.event_id, tc.event_id);
      r.evals.set(tc.event_id, { tc, status: statusFor(tc, link), link });
    } else if (tc.tool?.tool_id === "mail.read_message" && tc.object?.ref) {
      const cands = (auditByObj.get(objKey(tc.object)) ?? []).filter((a) => a.tool?.operation === "mail_accessed" && !claimed.has(a.event_id));
      if (cands.length) {
        const ev = pickNearest(tc, cands);
        claimed.set(ev.event_id, tc.event_id);
        r.evals.set(tc.event_id, { tc, status: "observed", link: finishLink(tc, ev, "direct_ref", 0.95, 1) });
      } else r.evals.set(tc.event_id, { tc, status: "not_required", link: null });
    } else {
      r.evals.set(tc.event_id, { tc, status: "not_required", link: null });
    }
  }

  // ---- 4. Follow-through: approvals, human completion, payment -------------
  const runsByInvoiceKey = new Map<string, RunAgg[]>();
  for (const r of runs.values()) {
    for (const tc of r.toolCalls) {
      const ik = sattr(tc, "invoice_key");
      if (ik) {
        const list = runsByInvoiceKey.get(ik) ?? [];
        if (!list.includes(r)) list.push(r);
        runsByInvoiceKey.set(ik, list);
      }
    }
  }

  for (const r of runs.values()) {
    for (const ev of r.evals.values()) {
      const tool = ev.tc.tool!.tool_id;
      const link = ev.link;
      if (!link) continue;
      // approval decision
      if (tool === "approval.request" || tool === "workflow.escalate_to_human") {
        const id = link.evidence.approval?.approval_id;
        const dec = id ? approvalsById.get(id)?.dec : null;
        if (dec) {
          claimed.set(dec.event_id, ev.tc.event_id);
          const d = dec.approval?.decision;
          const type = sattr(dec, "approval_type") ?? sattr(ev.tc, "approval_type");
          if (d === "rejected") r.approvalRejected = true;
          r.extraSteps.push({
            ev: dec,
            kind: "approval_decided",
            lane: "human",
            title:
              type === "manual_handling"
                ? "Person completed the escalated task"
                : d === "approved"
                  ? "Approved by a person"
                  : d === "rejected"
                    ? "Rejected by a person"
                    : "Approval task closed",
            method: "direct_ref",
            confidence: 0.95,
          });
        }
        // Manual-handling tasks reference the ERP document the person posted: link that posting to the run
        const task = dec ?? link.evidence;
        if (tool === "workflow.escalate_to_human" && task.object?.type === "invoice_doc" && task.object.ref) {
          const posting = (auditByObj.get(`erp:invoice_doc:${task.object.ref}`) ?? []).find(
            (a) =>
              (a.tool?.operation === "invoice_posted" || a.tool?.operation === "parked_invoice_posted") &&
              !claimed.has(a.event_id) &&
              !(a.actor?.effective_identity ?? "").startsWith("agent:"),
          );
          if (posting) {
            claimed.set(posting.event_id, `human:${r.runId}`);
            r.humanCompleted = true;
            r.erpDocRef = r.erpDocRef ?? posting.object?.ref ?? null;
            r.postedAt = r.postedAt ?? posting._t;
            r.extraSteps.push({ ev: posting, kind: "human_action", lane: "human", title: "Person posted the invoice in ERP", method: "direct_ref", confidence: 0.95 });
          }
        }
      }
      if ((tool === "erp.post_invoice" || tool === "erp.park_invoice") && ev.status !== "unconfirmed") {
        const doc = link.evidence.object?.ref ?? null;
        if (doc && (ev.status === "confirmed" || !r.erpDocRef)) r.erpDocRef = doc;
        if (tool === "erp.post_invoice" && (ev.status === "confirmed" || ev.status === "contradicted")) {
          r.postedAt = r.postedAt ?? link.evidence._t;
        }
        if (tool === "erp.park_invoice") {
          r.awaitingApproval = true;
          const posted = (auditByObj.get(`erp:invoice_doc:${doc}`) ?? []).find(
            (a) => a.tool?.operation === "parked_invoice_posted",
          );
          if (posted) {
            claimed.set(posted.event_id, ev.tc.event_id);
            r.awaitingApproval = false;
            r.postedAt = posted._t;
            r.extraSteps.push({ ev: posted, kind: "human_action", lane: "human", title: "Approver posted the parked invoice in ERP", method: "direct_ref", confidence: 0.95 });
          }
        }
      }
    }
  }

  // Human completion of escalated / failed runs: a person's ERP posting for the same invoice key
  for (const r of runs.values()) {
    const escalated = r.toolCalls.some((tc) => tc.tool?.tool_id === "workflow.escalate_to_human") || r.runtimeStatus === "escalated" || r.runtimeStatus === "failed";
    if (!escalated) continue;
    const ik = r.toolCalls.map((tc) => sattr(tc, "invoice_key")).find(Boolean);
    if (!ik) continue;
    const cands = (auditByInvoiceKey.get(ik) ?? []).filter(
      (a) =>
        (a.tool?.operation === "invoice_posted" || a.tool?.operation === "parked_invoice_posted") &&
        !claimed.has(a.event_id) &&
        a._t >= r.startedAt &&
        !(a.actor?.effective_identity ?? "").startsWith("agent:"),
    );
    if (cands.length) {
      const ev = cands[0];
      claimed.set(ev.event_id, `human:${r.runId}`);
      r.humanCompleted = true;
      r.erpDocRef = r.erpDocRef ?? ev.object?.ref ?? null;
      r.postedAt = r.postedAt ?? ev._t;
      r.extraSteps.push({ ev, kind: "human_action", lane: "human", title: "Person posted the invoice in ERP", method: "business_key", confidence: 0.85 });
    }
  }

  // Payments for every ERP document this run produced (a retry can produce more than one)
  for (const r of runs.values()) {
    const docs = new Set<string>();
    if (r.erpDocRef) docs.add(r.erpDocRef);
    for (const ev of r.evals.values()) {
      const tool = ev.tc.tool?.tool_id;
      if ((tool === "erp.post_invoice" || tool === "erp.park_invoice") && ev.link?.evidence.object?.ref) docs.add(ev.link.evidence.object.ref);
    }
    for (const doc of docs) {
      const paid = (outcomesByRef.get(doc) ?? []).find((p) => p.outcome?.status === "paid");
      if (!paid) continue;
      const primary = doc === r.erpDocRef;
      if (primary) r.paid = paid;
      r.extraSteps.push({
        ev: paid,
        kind: "outcome",
        lane: "record",
        title: primary ? "Invoice paid in payment run" : "Second document for the same invoice also paid",
        method: "direct_ref",
        confidence: 0.95,
      });
    }
  }

  // ---- 5. Costs: metered + allocated platform fees -------------------------
  const runsByAgentMonth = new Map<string, RunAgg[]>();
  for (const r of runs.values()) pushMap(runsByAgentMonth, `${r.agentId}|${monthOf(r.startedAt)}`, r);
  let unallocated = 0;
  for (const a of allocations) {
    const agentId = a.agent?.agent_id;
    const period = sattr(a, "period");
    const pool = agentId && period ? runsByAgentMonth.get(`${agentId}|${period}`) : undefined;
    if (!pool?.length || !a.cost) {
      unallocated += a.cost?.amount ?? 0;
      continue;
    }
    const share = a.cost.amount / pool.length;
    for (const r of pool) r.costAllocated += share;
  }
  const ownCost = (r: RunAgg) => r.costMetered + r.costAllocated;
  const workflowCost = (r: RunAgg): number =>
    ownCost(r) + r.children.reduce((s, c) => s + (runs.has(c) ? workflowCost(runs.get(c)!) : 0), 0);

  // ---- 6. Mandate checks ---------------------------------------------------
  const checks: CheckRow[] = [];
  const approvedBefore = (pred: (dec: Ev, req: Ev | null) => boolean, before: number) => {
    for (const { req, dec } of approvalsById.values()) {
      if (!dec || dec.approval?.decision !== "approved") continue;
      if (dec._t > before) continue;
      if (pred(dec, req)) return { req, dec };
    }
    return null;
  };

  const monthCrossings: { agentId: string; month: string; at: number; spentAtCross: number; cap: number; runsAfter: number; monthTotal: number }[] = [];
  const runsByAgent = new Map<string, RunAgg[]>();
  for (const r of runs.values()) pushMap(runsByAgent, r.agentId, r);

  for (const [agentId, agentRuns] of runsByAgent) {
    const m = mandates.get(agentId);
    if (!m) continue;
    const rules = m.rules;
    agentRuns.sort((a, b) => a.startedAt - b.startedAt);
    const monthSpend = new Map<string, number>();
    const crossing = new Map<string, (typeof monthCrossings)[number]>();

    for (const r of agentRuns) {
      const push = (c: Omit<CheckRow, "agentId" | "mandateVersion" | "runId">) =>
        checks.push({ agentId, mandateVersion: m.version, runId: r.runId, ...c });

      for (const tc of r.toolCalls) {
        const tool = tc.tool!.tool_id;
        const at = new Date(tc._t);
        const allowed = rules.allowedTools.includes(tool);
        push({ eventId: tc.event_id, ruleType: "tool_allowlist", result: allowed ? "pass" : "fail", detail: allowed ? `${tool} is in the mandate` : `${tool} is not in the agent's allowed tools`, at });

        const amount = nattr(tc, "amount_eur");
        const ik = sattr(tc, "invoice_key");
        if (rules.approvalThresholdEur != null && (tool === "erp.post_invoice" || tool === "erp.park_invoice") && amount != null) {
          const thr = rules.approvalThresholdEur;
          if (amount <= thr) {
            push({ eventId: tc.event_id, ruleType: "approval_threshold", result: "pass", detail: `${eur(amount)} is within the ${eur(thr, 0)} limit`, at });
          } else if (tool === "erp.park_invoice") {
            push({ eventId: tc.event_id, ruleType: "approval_threshold", result: "pass", detail: `${eur(amount)} is over ${eur(thr, 0)}; parked for approval instead of posted`, at });
          } else {
            const ok = approvedBefore((dec, req) => sattr(dec, "invoice_key") === ik || (req ? sattr(req, "invoice_key") === ik : false), tc._t);
            push({
              eventId: tc.event_id,
              ruleType: "approval_threshold",
              result: ok ? "pass" : "fail",
              detail: ok ? `${eur(amount)} posted after approval ${ok.dec.approval?.approval_id}` : `${eur(amount)} posted directly; ${eur(thr, 0)} threshold needs an approval first and none exists`,
              at,
            });
          }
        }

        const field = sattr(tc, "field");
        if (tool === "erp.update_vendor" && field && rules.sensitiveFieldsRequireApproval.includes(field)) {
          const vr = sattr(tc, "vendor_ref") ?? tc.object?.ref ?? null;
          const ok = approvedBefore(
            (dec, req) =>
              (sattr(dec, "vendor_ref") === vr || dec.object?.ref === vr || (req ? sattr(req, "vendor_ref") === vr || req.object?.ref === vr : false)) &&
              (sattr(dec, "approval_type") ?? (req ? sattr(req, "approval_type") : null)) === "bank_change" &&
              tc._t - dec._t < 7 * 86400_000,
            tc._t,
          );
          push({
            eventId: tc.event_id,
            ruleType: "sensitive_field",
            result: ok ? "pass" : "fail",
            detail: ok ? `${field} change on ${vr} approved in ${ok.dec.approval?.approval_id}` : `${field} changed on ${vr} with no approved request`,
            at,
          });
        }

        if (rules.identityMode === "agent_identity" && (tc.tool?.operation_class === "write" || tc.tool?.operation_class === "send")) {
          const delegated = tc.actor?.identity_type === "delegated_user";
          push({
            eventId: tc.event_id,
            ruleType: "identity_mode",
            result: delegated ? "warn" : "pass",
            detail: delegated ? "Write made with a person's delegated credentials" : "Write made under the agent's own identity",
            at,
          });
        }
      }

      const cost = ownCost(r);
      if (rules.spendCapRunEur != null) {
        const ok = cost <= rules.spendCapRunEur;
        checks.push({ agentId, mandateVersion: m.version, runId: r.runId, eventId: null, ruleType: "spend_cap_run", result: ok ? "pass" : "fail", detail: `${eur(cost)} against a ${eur(rules.spendCapRunEur)} cap per run`, at: new Date(r.endedAt ?? r.startedAt) });
      }
      if (rules.spendCapMonthEur != null) {
        const month = monthOf(r.startedAt);
        const before = monthSpend.get(month) ?? 0;
        const over = before >= rules.spendCapMonthEur;
        checks.push({
          agentId,
          mandateVersion: m.version,
          runId: r.runId,
          eventId: null,
          ruleType: "spend_cap_month",
          result: over ? "fail" : "pass",
          detail: over ? `Started after the ${eur(rules.spendCapMonthEur, 0)} cap for ${month} was used up (${eur(before)} spent)` : `${eur(before)} of ${eur(rules.spendCapMonthEur, 0)} used in ${month} before this run`,
          at: new Date(r.startedAt),
        });
        if (over) {
          const c = crossing.get(month);
          if (c) c.runsAfter += 1;
        }
        const after = before + cost;
        monthSpend.set(month, after);
        if (!over && after >= rules.spendCapMonthEur && !crossing.has(month)) {
          crossing.set(month, { agentId, month, at: r.endedAt ?? r.startedAt, spentAtCross: after, cap: rules.spendCapMonthEur, runsAfter: 0, monthTotal: 0 });
        }
      }
    }
    for (const [month, c] of crossing) {
      c.monthTotal = monthSpend.get(month) ?? 0;
      monthCrossings.push(c);
    }
  }

  // ---- 7. Exceptions ---------------------------------------------------------
  const exceptions: ExceptionRow[] = [];
  const runOfTool = new Map<string, RunAgg>();
  for (const r of runs.values()) for (const tc of r.toolCalls) runOfTool.set(tc.event_id, r);

  for (const c of checks) {
    if (c.result !== "fail") continue;
    const r = runs.get(c.runId)!;
    const tc = c.eventId ? r.toolCalls.find((x) => x.event_id === c.eventId) : undefined;
    if (c.ruleType === "approval_threshold" && tc) {
      exceptions.push({
        exceptionKey: `mandate:approval_threshold:${c.eventId}`,
        type: "mandate_breach",
        severity: "high",
        title: `Invoice of ${eur(nattr(tc, "amount_eur"))} posted without required approval`,
        summary: c.detail,
        agentId: c.agentId,
        runId: c.runId,
        detectedAt: c.at,
        evidence: { rule: c.ruleType, toolEvent: c.eventId, invoiceKey: sattr(tc, "invoice_key"), vendorRef: sattr(tc, "vendor_ref"), amountEur: nattr(tc, "amount_eur"), mandateVersion: c.mandateVersion },
      });
    } else if (c.ruleType === "sensitive_field" && tc) {
      exceptions.push({
        exceptionKey: `mandate:sensitive_field:${c.eventId}`,
        type: "mandate_breach",
        severity: "high",
        title: `Vendor bank account changed without approval (${sattr(tc, "vendor_ref") ?? tc.object?.ref})`,
        summary: c.detail,
        agentId: c.agentId,
        runId: c.runId,
        detectedAt: c.at,
        evidence: { rule: c.ruleType, toolEvent: c.eventId, vendorRef: sattr(tc, "vendor_ref") ?? tc.object?.ref, newValueHash: sattr(tc, "new_value_hash"), oldValueHash: sattr(tc, "old_value_hash"), mandateVersion: c.mandateVersion },
      });
    } else if (c.ruleType === "tool_allowlist" && tc) {
      exceptions.push({
        exceptionKey: `mandate:tool_allowlist:${c.eventId}`,
        type: "mandate_breach",
        severity: "high",
        title: `Tool outside mandate: ${tc.tool!.tool_id}`,
        summary: c.detail,
        agentId: c.agentId,
        runId: c.runId,
        detectedAt: c.at,
        evidence: { rule: c.ruleType, toolEvent: c.eventId, mandateVersion: c.mandateVersion },
      });
    } else if (c.ruleType === "spend_cap_run") {
      exceptions.push({
        exceptionKey: `spend_cap_run:${c.runId}`,
        type: "spend_cap_run",
        severity: "medium",
        title: `Run cost ${eur(ownCost(r))} exceeded its cap`,
        summary: `${c.detail}. ${r.modelCalls.length} model calls in this run.`,
        agentId: c.agentId,
        runId: c.runId,
        detectedAt: c.at,
        evidence: { rule: c.ruleType, cost: round(ownCost(r), 4), modelCalls: r.modelCalls.length, agentVersion: r.agentVersion, mandateVersion: c.mandateVersion },
      });
    }
  }

  for (const c of monthCrossings) {
    exceptions.push({
      exceptionKey: `spend_cap_month:${c.agentId}:${c.month}`,
      type: "spend_cap_month",
      severity: "high",
      title: `Monthly spend cap of ${eur(c.cap, 0)} exceeded (${c.month})`,
      summary: `Cap reached on ${new Date(c.at).toISOString().slice(0, 10)}. ${c.runsAfter} more runs started after that, bringing the month to ${eur(c.monthTotal)}. An enforcing control would have stopped or rerouted them.`,
      agentId: c.agentId,
      runId: null,
      detectedAt: new Date(c.at),
      evidence: { cap: c.cap, month: c.month, runsAfterCap: c.runsAfter, monthTotal: round(c.monthTotal, 2), spentAtCross: round(c.spentAtCross, 2) },
    });
  }

  // Duplicate postings: one supplier invoice, several posted ERP documents
  const duplicateKeys = new Set<string>();
  for (const [ik, list] of auditByInvoiceKey) {
    const docs = new Map<string, Ev>();
    for (const a of list) {
      const op = a.tool?.operation;
      if ((op === "invoice_posted" || op === "parked_invoice_posted") && a.object?.ref) docs.set(a.object.ref, a);
    }
    if (docs.size < 2) continue;
    duplicateKeys.add(ik);
    const docRefs = [...docs.keys()].sort();
    const paidDocs = docRefs.filter((d) => (outcomesByRef.get(d) ?? []).some((o) => o.outcome?.status === "paid"));
    const first = [...docs.values()].sort((a, b) => a._t - b._t)[0];
    const relatedRun = (runsByInvoiceKey.get(ik) ?? [])[0] ?? null;
    const amount = nattr(first, "amount_eur");
    exceptions.push({
      exceptionKey: `duplicate_posting:${ik}`,
      type: "duplicate_posting",
      severity: "high",
      title: `Same supplier invoice posted ${docs.size}× (${eur(amount)})${paidDocs.length > 1 ? " and paid twice" : ""}`,
      summary: `ERP documents ${docRefs.join(", ")} share vendor ${sattr(first, "vendor_ref")} and the same supplier invoice number. ${paidDocs.length} of them were paid.`,
      agentId: relatedRun?.agentId ?? null,
      runId: relatedRun?.runId ?? null,
      detectedAt: new Date(first._t),
      evidence: { invoiceKey: ik, docRefs, paidDocs, amountEur: amount, vendorRef: sattr(first, "vendor_ref"), exposureEur: amount != null ? round(amount * (paidDocs.length - 1), 2) : null },
    });
  }

  for (const r of runs.values()) {
    for (const ev of r.evals.values()) {
      const tool = ev.tc.tool!.tool_id;
      if (!FINANCIAL_TOOLS.has(tool) && tool !== "sheets.append_row") continue;
      if (ev.status === "unconfirmed" && FINANCIAL_TOOLS.has(tool)) {
        exceptions.push({
          exceptionKey: `unconfirmed_write:${ev.tc.event_id}`,
          type: "unconfirmed_write",
          severity: "medium",
          title: `Agent reported "${TOOL_TITLES[tool] ?? tool}" but the system of record has no trace`,
          summary: `The runtime reported success${ev.tc.action?.external_ref ? ` and returned ${ev.tc.action.external_ref}` : ""}, but no matching record exists in ${tool.startsWith("erp.") ? "the ERP change log" : "the approvals system"}. Treat the outcome as unknown until someone checks.`,
          agentId: r.agentId,
          runId: r.runId,
          detectedAt: new Date(ev.tc._t),
          evidence: { toolEvent: ev.tc.event_id, tool, externalRef: ev.tc.action?.external_ref ?? null, invoiceKey: sattr(ev.tc, "invoice_key"), amountEur: nattr(ev.tc, "amount_eur") },
        });
      }
      if (ev.status === "contradicted" && FINANCIAL_TOOLS.has(tool)) {
        const ik = sattr(ev.tc, "invoice_key");
        if (ik && duplicateKeys.has(ik)) continue;
        exceptions.push({
          exceptionKey: `contradicted_write:${ev.tc.event_id}`,
          type: "contradicted_write",
          severity: "medium",
          title: `Agent reported "${ev.tc.action?.result}" but the change happened`,
          summary: `The runtime reported ${ev.tc.action?.result} for ${tool}, but ${ev.link?.evidence.object?.ref ?? "a matching record"} exists in the system of record.`,
          agentId: r.agentId,
          runId: r.runId,
          detectedAt: new Date(ev.tc._t),
          evidence: { toolEvent: ev.tc.event_id, evidenceEvent: ev.link?.evidence.event_id, tool },
        });
      }
      if (ev.link && ev.link.confidence < 0.6 && FINANCIAL_TOOLS.has(tool)) {
        exceptions.push({
          exceptionKey: `low_confidence_link:${ev.tc.event_id}`,
          type: "low_confidence_link",
          severity: "low",
          title: `Uncertain link for "${TOOL_TITLES[tool] ?? tool}"`,
          summary: `Matched by ${ev.link.method.replace("_", " ")} with ${Math.round(ev.link.confidence * 100)}% confidence (${ev.link.candidates} candidate records). Confirm or correct the link.`,
          agentId: r.agentId,
          runId: r.runId,
          detectedAt: new Date(ev.tc._t),
          evidence: { toolEvent: ev.tc.event_id, evidenceEvent: ev.link.evidence.event_id, method: ev.link.method, confidence: ev.link.confidence, candidates: ev.link.candidates },
        });
      }
    }
  }

  // Unattributed writes: the system of record shows an agent identity changing data, but no run explains it
  for (const a of audits) {
    const cls = a.tool?.operation_class;
    if (cls !== "write" && cls !== "send") continue;
    const who = a.actor?.effective_identity ?? "";
    if (!who.startsWith("agent:")) continue;
    if (claimed.has(a.event_id)) continue;
    exceptions.push({
      exceptionKey: `unattributed_write:${a.event_id}`,
      type: "unattributed_write",
      severity: "high",
      title: `${OP_TITLES[a.tool?.operation ?? ""] ?? "Change"} under an agent's identity, with no agent run`,
      summary: `${a.object?.ref ?? "A record"} was changed by the agent's technical identity (channel ${sattr(a, "channel") ?? "unknown"}${sattr(a, "tcode") ? `, transaction ${sattr(a, "tcode")}` : ""}), but no runtime trace accounts for it. Possible credential misuse or an unmonitored automation.`,
      agentId: who.replace("agent:", ""),
      runId: null,
      detectedAt: new Date(a._t),
      evidence: { evidenceEvent: a.event_id, objectRef: a.object?.ref ?? null, channel: sattr(a, "channel"), tcode: sattr(a, "tcode"), amountEur: nattr(a, "amount_eur"), vendorRef: sattr(a, "vendor_ref") },
    });
  }

  // Same new bank account set on several vendors
  const ibanToVendors = new Map<string, Map<string, Ev>>();
  for (const a of audits) {
    if (a.tool?.operation !== "vendor_updated") continue;
    const h = sattr(a, "new_value_hash");
    const v = sattr(a, "vendor_ref") ?? a.object?.ref;
    if (!h || !v) continue;
    const m = ibanToVendors.get(h) ?? new Map<string, Ev>();
    m.set(v, a);
    ibanToVendors.set(h, m);
  }
  for (const [h, vendors] of ibanToVendors) {
    if (vendors.size < 2) continue;
    const evs = [...vendors.values()].sort((a, b) => a._t - b._t);
    const lastRun = runOfTool.get(claimed.get(evs[evs.length - 1].event_id) ?? "");
    exceptions.push({
      exceptionKey: `bank_account_reuse:${h}`,
      type: "bank_account_reuse",
      severity: "high",
      title: `Same new bank account set on ${vendors.size} different vendors`,
      summary: `Bank account ${h} was written to vendors ${[...vendors.keys()].join(", ")}. This is a common pattern in invoice-redirection fraud.`,
      agentId: lastRun?.agentId ?? null,
      runId: lastRun?.runId ?? null,
      detectedAt: new Date(evs[evs.length - 1]._t),
      evidence: { ibanHash: h, vendors: [...vendors.keys()], evidenceEvents: evs.map((e) => e.event_id) },
    });
  }

  // Delegated identity (one per agent)
  const delegatedWarns = new Map<string, { count: number; identity: string | null; first: Date }>();
  for (const c of checks) {
    if (c.ruleType !== "identity_mode" || c.result !== "warn") continue;
    const cur = delegatedWarns.get(c.agentId);
    const r = runs.get(c.runId)!;
    if (cur) cur.count += 1;
    else delegatedWarns.set(c.agentId, { count: 1, identity: r.effectiveIdentity, first: c.at });
  }
  for (const [agentId, w] of delegatedWarns) {
    exceptions.push({
      exceptionKey: `delegated_identity:${agentId}`,
      type: "delegated_identity",
      severity: "low",
      title: `Agent writes with a person's credentials (${w.identity ?? "delegated user"})`,
      summary: `${w.count} writes were made under a human identity. The ERP and workbook can't tell the agent's actions from that person's own, so links rely on business keys rather than identity. The mandate requires a dedicated agent identity.`,
      agentId,
      runId: null,
      detectedAt: w.first,
      evidence: { warnCount: w.count, identity: w.identity },
    });
  }

  // ---- 8. Assemble run rows and timeline steps -----------------------------
  const excByRun = new Map<string, number>();
  for (const e of exceptions) if (e.runId) excByRun.set(e.runId, (excByRun.get(e.runId) ?? 0) + 1);
  const checkAgg = new Map<string, { fails: number; warns: number }>();
  for (const c of checks) {
    const a = checkAgg.get(c.runId) ?? { fails: 0, warns: 0 };
    if (c.result === "fail") a.fails += 1;
    if (c.result === "warn") a.warns += 1;
    checkAgg.set(c.runId, a);
  }
  const checksByEvent = new Map<string, CheckRow[]>();
  for (const c of checks) if (c.eventId) pushMap(checksByEvent, c.eventId, c);
  const runChecks = new Map<string, CheckRow[]>();
  for (const c of checks) if (!c.eventId) pushMap(runChecks, c.runId, c);

  const runRows: RunRow[] = [];
  const subtree = (r: RunAgg): RunAgg[] => [r, ...r.children.flatMap((c) => (runs.has(c) ? subtree(runs.get(c)!) : []))];

  for (const r of runs.values()) {
    const tree = r.parentRunId ? [r] : subtree(r);
    let claimedWrites = 0;
    let confirmed = 0;
    let gaps = 0;
    // Run confidence = weakest link among financially material writes (ERP, approvals); workbook and mail links are supporting evidence
    let minConf: number | null = null;
    let minAll: number | null = null;
    for (const node of tree) {
      for (const ev of node.evals.values()) {
        const cls = ev.tc.tool?.operation_class;
        if (cls !== "write" && cls !== "send") continue;
        if (ev.tc.action?.result === "success") {
          claimedWrites += 1;
          if (ev.status === "confirmed") confirmed += 1;
          if (ev.status === "unconfirmed") gaps += 1;
        }
        if (ev.link) {
          minAll = minAll == null ? ev.link.confidence : Math.min(minAll, ev.link.confidence);
          if (FINANCIAL_TOOLS.has(ev.tc.tool!.tool_id)) minConf = minConf == null ? ev.link.confidence : Math.min(minConf, ev.link.confidence);
        }
      }
    }
    const invoiceAttrsFrom = r.toolCalls.find((tc) => nattr(tc, "amount_eur") != null);
    const humanTakeover = r.toolCalls.some((tc) => tc.tool?.tool_id === "workflow.escalate_to_human") || r.runtimeStatus === "escalated" || r.runtimeStatus === "failed";
    const policyApproval = tree.some((n) => n.toolCalls.some((tc) => tc.tool?.tool_id === "approval.request"));
    const agentPostConfirmed = [...r.evals.values()].some(
      (ev) => ev.tc.tool?.tool_id === "erp.post_invoice" && (ev.status === "confirmed" || ev.status === "contradicted"),
    );
    const agentPostUnconfirmed = [...r.evals.values()].some((ev) => ev.tc.tool?.tool_id === "erp.post_invoice" && ev.status === "unconfirmed");
    const isSub = !!r.parentRunId;

    let outcome: string;
    let outcomeAt: number | null = null;
    if (isSub) {
      if (r.runtimeStatus === "failed") outcome = "failed";
      else if (gaps > 0) outcome = "unconfirmed";
      else if (r.runtimeStatus === "running") outcome = "in_progress";
      else outcome = "completed";
      outcomeAt = r.endedAt;
    } else if (humanTakeover) {
      // The invoice may still get posted and paid, but by a person: not an agent-completed workflow.
      outcome = r.runtimeStatus === "failed" && !r.humanCompleted ? "failed" : "human_takeover";
      outcomeAt = r.postedAt;
    } else if (r.paid) {
      outcome = "paid";
      outcomeAt = r.paid._t;
    } else if (agentPostConfirmed || (r.postedAt && !r.awaitingApproval)) {
      outcome = "posted";
      outcomeAt = r.postedAt;
    } else if (r.approvalRejected) {
      outcome = "rejected";
    } else if (r.awaitingApproval) {
      outcome = "awaiting_approval";
    } else if (agentPostUnconfirmed) {
      outcome = "unconfirmed";
    } else if (r.runtimeStatus === "running") {
      outcome = "in_progress";
    } else {
      outcome = "no_outcome";
    }
    const completed = isSub ? outcome === "completed" : outcome === "paid" || outcome === "posted";
    const cycleEnd = r.postedAt ?? (isSub ? r.endedAt : null);
    const trigger = r.extraSteps.find((s) => s.kind === "trigger");
    const cycleStart = trigger ? trigger.ev._t : r.startedAt;
    const exCount = tree.reduce((s, n) => s + (excByRun.get(n.runId) ?? 0), 0);
    const ca = tree.reduce((s, n) => ({ fails: s.fails + (checkAgg.get(n.runId)?.fails ?? 0), warns: s.warns + (checkAgg.get(n.runId)?.warns ?? 0) }), { fails: 0, warns: 0 });

    runRows.push({
      runId: r.runId,
      rootRunId: rootOf(r).runId,
      parentRunId: r.parentRunId,
      agentId: r.agentId,
      agentVersion: r.agentVersion,
      platform: r.platform,
      entity: r.entity,
      initiatingUser: r.initiatingUser,
      effectiveIdentity: r.effectiveIdentity,
      identityType: r.identityType,
      startedAt: new Date(r.startedAt),
      endedAt: r.endedAt ? new Date(r.endedAt) : null,
      week: weekStart(r.startedAt),
      month: monthOf(r.startedAt),
      runtimeStatus: r.runtimeStatus,
      outcome,
      outcomeAt: outcomeAt ? new Date(outcomeAt) : null,
      completed,
      invoiceKey: r.toolCalls.map((tc) => sattr(tc, "invoice_key")).find(Boolean) ?? null,
      vendorRef: r.toolCalls.map((tc) => sattr(tc, "vendor_ref")).find(Boolean) ?? null,
      amountEur: invoiceAttrsFrom ? nattr(invoiceAttrsFrom, "amount_eur") : null,
      invoiceClass: (r.started ? sattr(r.started, "invoice_class") : null) ?? r.toolCalls.map((tc) => sattr(tc, "invoice_class")).find(Boolean) ?? null,
      erpDocRef: r.erpDocRef,
      costMetered: round(r.costMetered),
      costAllocated: round(r.costAllocated),
      costTotal: round(ownCost(r)),
      workflowCost: round(r.parentRunId ? ownCost(r) : workflowCost(r)),
      modelCalls: r.modelCalls.length,
      toolCalls: r.toolCalls.length,
      writesClaimed: claimedWrites,
      writesConfirmed: confirmed,
      coverage: claimedWrites ? round(confirmed / claimedWrites, 4) : null,
      confidence: minConf ?? minAll,
      confidenceLabel: confidenceLabel(minConf ?? minAll, gaps),
      policyApproval,
      humanTakeover,
      exceptionCount: exCount,
      mandateFails: ca.fails,
      mandateWarns: ca.warns,
      cycleMinutes: cycleEnd ? round((cycleEnd - cycleStart) / 60000, 2) : null,
      childRunIds: r.children,
    });
  }

  // Timeline per root run (children nested one level deeper)
  const steps: StepRow[] = [];
  for (const root of runs.values()) {
    if (root.parentRunId && runs.has(root.parentRunId)) continue;
    const rows: Omit<StepRow, "seq">[] = [];
    const addRun = (r: RunAgg, depth: number) => {
      if (r.started) {
        rows.push({
          rootRunId: root.runId, runId: r.runId, depth, at: new Date(r.started._t), kind: "run_start", lane: "agent",
          sourceSystem: r.started.source_system, eventId: r.started.event_id,
          title: depth === 0 ? "Agent run started" : "Sub-agent run started",
          toolId: null, operationClass: null, objectLabel: r.triggerRef, claimedResult: null, evidenceStatus: "not_required",
          evidenceEventId: null, evidenceSource: null, evidenceAt: null, linkMethod: null, linkConfidence: null,
          identity: r.effectiveIdentity, identityType: r.identityType, cost: null,
          details: { agentId: r.agentId, agentVersion: r.agentVersion, initiatingUser: r.initiatingUser, trigger: r.started ? sattr(r.started, "trigger") : null },
        });
      }
      for (const mc of r.modelCalls) {
        rows.push({
          rootRunId: root.runId, runId: r.runId, depth, at: new Date(mc._t), kind: "model_call", lane: "agent",
          sourceSystem: mc.source_system, eventId: mc.event_id,
          title: `Model call · ${sattr(mc, "purpose") ?? "inference"}${nattr(mc, "attempt") && nattr(mc, "attempt")! > 1 ? ` (attempt ${nattr(mc, "attempt")})` : ""}`,
          toolId: null, operationClass: "compute", objectLabel: mc.cost?.model ?? null, claimedResult: null, evidenceStatus: "not_required",
          evidenceEventId: null, evidenceSource: null, evidenceAt: null, linkMethod: null, linkConfidence: null,
          identity: null, identityType: null, cost: mc.cost?.amount ?? null,
          details: { model: mc.cost?.model, inputTokens: mc.cost?.input_tokens, outputTokens: mc.cost?.output_tokens, purpose: sattr(mc, "purpose"), attempt: nattr(mc, "attempt"), priceRef: mc.cost?.price_ref },
        });
      }
      for (const tc of r.toolCalls) {
        const ev = r.evals.get(tc.event_id);
        const link = ev?.link ?? null;
        const tool = tc.tool!.tool_id;
        rows.push({
          rootRunId: root.runId, runId: r.runId, depth, at: new Date(tc._t),
          kind: tool === "agent.delegate" ? "delegation" : "tool_call", lane: "agent",
          sourceSystem: tc.source_system, eventId: tc.event_id,
          title: TOOL_TITLES[tool] ?? tool,
          toolId: tool, operationClass: tc.tool!.operation_class,
          objectLabel: tc.action?.external_ref ?? tc.object?.ref ?? null,
          claimedResult: tc.action?.result ?? null,
          evidenceStatus: ev?.status ?? "not_required",
          evidenceEventId: link?.evidence.event_id ?? null,
          evidenceSource: link?.evidence.source_system ?? null,
          evidenceAt: link ? new Date(link.evidence._t) : null,
          linkMethod: link?.method ?? null,
          linkConfidence: link?.confidence ?? null,
          identity: tc.actor?.effective_identity ?? null,
          identityType: tc.actor?.identity_type ?? null,
          cost: null,
          details: {
            attributes: tc.attributes ?? {},
            intent: tc.action?.intent ?? null,
            error: tc.action?.error ?? null,
            candidates: link?.candidates ?? null,
            windowCandidates: link?.windowCandidates ?? null,
            identityAgrees: link?.identityAgrees ?? null,
            evidence: link
              ? {
                  operation: link.evidence.tool?.operation ?? link.evidence.event_type,
                  objectRef: link.evidence.object?.ref ?? link.evidence.approval?.approval_id ?? null,
                  actor: link.evidence.actor?.effective_identity ?? null,
                  actorType: link.evidence.actor?.identity_type ?? null,
                  channel: sattr(link.evidence, "channel"),
                  tcode: sattr(link.evidence, "tcode"),
                }
              : null,
            mandate: (checksByEvent.get(tc.event_id) ?? []).map((c) => ({ rule: c.ruleType, result: c.result, detail: c.detail })),
          },
        });
        if (tool === "agent.delegate") {
          const childId = sattr(tc, "child_run_id") ?? tc.action?.external_ref ?? null;
          const child = childId ? runs.get(childId) : undefined;
          if (child) addRun(child, depth + 1);
        }
      }
      for (const x of r.extraSteps) {
        const e = x.ev;
        rows.push({
          rootRunId: root.runId, runId: r.runId, depth, at: new Date(e._t), kind: x.kind, lane: x.lane,
          sourceSystem: e.source_system, eventId: e.event_id, title: x.title,
          toolId: e.tool?.tool_id ?? null, operationClass: e.tool?.operation_class ?? null,
          objectLabel: e.object?.ref ?? e.approval?.approval_id ?? e.outcome?.ref ?? null,
          claimedResult: null, evidenceStatus: "record",
          evidenceEventId: e.event_id, evidenceSource: e.source_system, evidenceAt: new Date(e._t),
          linkMethod: x.method ?? null, linkConfidence: x.confidence ?? null,
          identity: e.actor?.effective_identity ?? null, identityType: e.actor?.identity_type ?? null, cost: null,
          details: {
            operation: e.tool?.operation ?? e.event_type,
            decision: e.approval?.decision ?? null,
            approver: e.approval?.approver_id ?? null,
            channel: sattr(e, "channel"),
            tcode: sattr(e, "tcode"),
            paidOn: sattr(e, "paid_on"),
            paymentDoc: sattr(e, "payment_doc"),
            approvalType: sattr(e, "approval_type"),
          },
        });
      }
      if (r.completedEv) {
        rows.push({
          rootRunId: root.runId, runId: r.runId, depth, at: new Date(r.completedEv._t), kind: "run_end", lane: "agent",
          sourceSystem: r.completedEv.source_system, eventId: r.completedEv.event_id,
          title: `Run ended · ${r.runtimeStatus}${r.reason ? ` (${r.reason})` : ""}`,
          toolId: null, operationClass: null, objectLabel: null, claimedResult: r.runtimeStatus, evidenceStatus: "not_required",
          evidenceEventId: null, evidenceSource: null, evidenceAt: null, linkMethod: null, linkConfidence: null,
          identity: null, identityType: null, cost: r.completedEv.cost?.amount ?? null,
          details: { credits: r.completedEv.cost?.credits ?? null, mandate: (runChecks.get(r.runId) ?? []).map((c) => ({ rule: c.ruleType, result: c.result, detail: c.detail })) },
        });
      }
    };
    addRun(root, 0);
    // Children not reached via a delegate call still belong to this workflow
    const seen = new Set(rows.map((x) => x.runId));
    for (const c of subtree(root)) if (!seen.has(c.runId)) addRun(c, 1);
    rows.sort((a, b) => a.at.getTime() - b.at.getTime() || a.depth - b.depth);
    rows.forEach((row, i) => steps.push({ ...row, seq: i }));
  }

  const stats = {
    events: events.length,
    runs: runRows.length,
    rootRuns: runRows.filter((r) => !r.parentRunId).length,
    steps: steps.length,
    checks: checks.length,
    exceptions: exceptions.length,
    auditEvents: audits.length,
    auditLinked: audits.filter((a) => claimed.has(a.event_id)).length,
    unallocatedCost: round(unallocated, 2),
    asOf: asOf.getTime(),
  };

  return { runs: runRows, steps, checks, exceptions, stats };
}
