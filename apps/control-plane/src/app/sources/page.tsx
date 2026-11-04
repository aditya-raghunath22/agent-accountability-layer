import { ArrowRight, Building2, Cloud, EyeOff, RefreshCw, RotateCcw, Server, Trash2 } from "lucide-react";
import { reconcileNow, resetDemo, restoreDemoState } from "@/app/actions";
import { flags } from "@/lib/access";
import { Badge, Callout, Card, Mono, PageHeader, Stat, Table, Td, Th } from "@/components/ui";
import { dateTime, num, pct } from "@/lib/format";
import { SOURCE_KIND, SOURCE_LABELS } from "@/lib/envelope";
import { EVIDENCE, LINK_METHODS } from "@/lib/labels";
import {
  getAuditTrail,
  getBatchTotals,
  getCollectors,
  getEvidenceStatusStats,
  getLinkStats,
  getReconcileRuns,
  getRecentBatches,
  getRedactionStats,
  getSourceStats,
  getUnattributedAudit,
} from "@/lib/queries";

export const dynamic = "force-dynamic";
// Server actions on this page re-run reconciliation
export const maxDuration = 60;

const GAPS: Record<string, string> = {
  "agent_runtime.orchestrator": "Full span data, including model usage. Tool results return ERP document numbers, so links are direct.",
  "agent_runtime.vendor_platform": "No per-call model data (credits only). Tool results omit ERP document and row numbers. Acts under a delegated user.",
  "mail.exchange_audit": "Message IDs are hashed. Subjects and bodies are dropped by the collector.",
  "sheets.workbook_audit": "Cell values are dropped. Rows are linked by row reference or time window.",
  "erp.change_log": "Doesn't know about agents or runs. Local time is converted to UTC. IBANs are hashed.",
  "erp.payments": "Arrives days later; linked by ERP document number.",
  "approvals.workflow": "Comments are dropped. Linked by task ID or invoice key.",
};

export default async function SourcesPage({ searchParams }: PageProps<"/sources">) {
  const sp = await searchParams;
  const [collectors, sources, links, statuses, redactions, totals, batches, recon, audit, unattributed] = await Promise.all([
    getCollectors(),
    getSourceStats(),
    getLinkStats(),
    getEvidenceStatusStats(),
    getRedactionStats(),
    getBatchTotals(),
    getRecentBatches(),
    getReconcileRuns(),
    getAuditTrail(undefined, 15),
    getUnattributedAudit(),
  ]);
  const totalWrites = statuses.reduce((s, r) => s + r.n, 0);
  const totalRedactions = redactions.reduce((s, r) => s + r.n, 0);

  return (
    <>
      <PageHeader
        title="Evidence sources"
        description="Where the evidence comes from, what crosses the trust boundary, and how well each source supports linking agent actions to business records."
        actions={
          <form action={reconcileNow}>
            <button className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
              <RefreshCw className="h-3.5 w-3.5" /> Reprocess evidence
            </button>
          </form>
        }
      />
      {sp.restored && (
        <div className="mb-4">
          <Callout tone="green" title="Demo state restored">
            Mandates are back to v1 and all review decisions are cleared. Evidence is unchanged.
          </Callout>
        </div>
      )}
      {sp.reset && (
        <div className="mb-4">
          <Callout tone="amber" title="Demo data reset">
            Evidence, derived data, reviews and mandate edits were removed. Re-run the collector to ship evidence again.
          </Callout>
        </div>
      )}

      <Card title="Trust boundary" subtitle="Two-plane architecture (ADR-001): credentials and raw records stay in the customer network, and only minimised canonical events leave it.">
        <div className="grid items-stretch gap-3 lg:grid-cols-[1fr_auto_1.1fr_auto_1fr]">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-slate-900">
              <Building2 className="h-4 w-4 text-slate-500" /> Customer systems
            </div>
            <ul className="mt-2 space-y-1 text-xs text-slate-600">
              {Object.entries(SOURCE_LABELS).map(([k, l]) => (
                <li key={k} className="flex items-center gap-1.5">
                  <span className={SOURCE_KIND[k] === "runtime" ? "h-1.5 w-1.5 rounded-full bg-indigo-400" : "h-1.5 w-1.5 rounded-full bg-violet-400"} />
                  {l}
                </li>
              ))}
            </ul>
          </div>
          <div className="hidden items-center text-slate-300 lg:flex">
            <ArrowRight className="h-5 w-5" />
          </div>
          <div className="rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 p-4">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-slate-900">
              <Server className="h-4 w-4 text-emerald-600" /> Customer-side collector
            </div>
            {collectors.map((c) => (
              <div key={c.id} className="mt-2 text-xs text-slate-600">
                <Mono>{c.id}</Mono> · {c.location}
                <div className="mt-0.5 text-slate-500">
                  Last seen {dateTime(c.last_seen_at)} · {c.last_version ?? "never connected"} · token <Mono>{c.token_prefix}…</Mono>
                </div>
              </div>
            ))}
            <ul className="mt-2 space-y-0.5 text-xs text-slate-600">
              <li>• Read-only source adapters, credentials stay local</li>
              <li>• Normalises to the canonical envelope v1.0</li>
              <li>• Resolves identities from the customer directory</li>
              <li>• Drops or hashes sensitive fields before export</li>
              <li>• Durable outbox with retry; idempotent event IDs</li>
            </ul>
          </div>
          <div className="hidden items-center text-slate-300 lg:flex">
            <ArrowRight className="h-5 w-5" />
          </div>
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-slate-900">
              <Cloud className="h-4 w-4 text-indigo-500" /> Control plane (this app)
            </div>
            <ul className="mt-2 space-y-0.5 text-xs text-slate-600">
              <li>• Authenticated, tenant-scoped ingestion</li>
              <li>• Schema-validated against the shared contract</li>
              <li>• Workflow reconstruction and evidence linking</li>
              <li>• Mandates, scorecards, review queue</li>
              <li>• Product audit log of every human decision</li>
            </ul>
          </div>
        </div>
      </Card>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Events accepted" value={num(totals.accepted)} sub={`${num(totals.batches)} batches`} />
        <Stat label="Duplicates ignored" value={num(totals.duplicates)} sub="Idempotent by event ID" />
        <Stat label="Rejected by contract" value={num(totals.rejected)} sub="Schema, tenant or collector mismatch" tone={totals.rejected ? "amber" : "green"} />
        <Stat label="Redactions applied" value={num(totalRedactions)} sub="Fields dropped, hashed or masked" />
        <Stat label="Record writes explained" value={unattributed?.total ? pct(unattributed.linked / unattributed.total, 1) : "–"} sub="System-of-record events linked to a run" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card title="Sources" subtitle="Coverage and known gaps per source. Gaps are product facts we show, not hide." pad={false}>
          <Table>
            <thead>
              <tr>
                <Th>Source</Th>
                <Th align="right">Events</Th>
                <Th>Window</Th>
                <Th>Linking</Th>
              </tr>
            </thead>
            <tbody>
              {sources.map((s) => {
                const l = links.filter((x) => x.evidence_source === s.source_system);
                return (
                  <tr key={s.source_system}>
                    <Td>
                      <div className="flex items-center gap-2">
                        <Badge tone={SOURCE_KIND[s.source_system] === "runtime" ? "blue" : "violet"}>{SOURCE_KIND[s.source_system] === "runtime" ? "runtime" : "record"}</Badge>
                        <span className="font-medium text-slate-900">{SOURCE_LABELS[s.source_system] ?? s.source_system}</span>
                      </div>
                      <div className="mt-1 max-w-md text-xs text-slate-500">{GAPS[s.source_system]}</div>
                    </Td>
                    <Td align="right">{num(s.events)}</Td>
                    <Td className="whitespace-nowrap text-xs text-slate-500">
                      {dateTime(s.first)} → {dateTime(s.last)}
                    </Td>
                    <Td className="text-xs">
                      {l.length === 0 ? (
                        <span className="text-slate-400">{SOURCE_KIND[s.source_system] === "runtime" ? "Defines runs" : "–"}</span>
                      ) : (
                        l.map((x) => (
                          <div key={x.link_method} title={LINK_METHODS[x.link_method]?.help}>
                            {LINK_METHODS[x.link_method]?.label ?? x.link_method}: <span className="tabular-nums">{num(x.n)}</span> <span className="text-slate-400">({Math.round(x.avg_conf * 100)}%)</span>
                          </div>
                        ))
                      )}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </Card>

        <div className="space-y-4">
          <Card title="Claimed writes vs. evidence" subtitle="All write and send actions agents reported.">
            <div className="space-y-2">
              {statuses
                .sort((a, b) => b.n - a.n)
                .map((s) => (
                  <div key={s.evidence_status} className="flex items-center gap-3 text-[13px]">
                    <span className="w-44 shrink-0 text-slate-600">{EVIDENCE[s.evidence_status]?.label || s.evidence_status}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={s.evidence_status === "confirmed" ? "h-full bg-emerald-500" : s.evidence_status === "consistent_failure" ? "h-full bg-slate-400" : "h-full bg-rose-500"}
                        style={{ width: `${(s.n / Math.max(1, totalWrites)) * 100}%` }}
                      />
                    </div>
                    <span className="w-16 text-right tabular-nums text-slate-700">{num(s.n)}</span>
                  </div>
                ))}
            </div>
          </Card>
          <Card
            title={
              <span className="flex items-center gap-1.5">
                <EyeOff className="h-4 w-4 text-slate-400" /> Data minimisation
              </span>
            }
            subtitle="Applied by the collector before anything leaves the customer network."
            pad={false}
          >
            <Table>
              <thead>
                <tr>
                  <Th>Field</Th>
                  <Th>Action</Th>
                  <Th align="right">Events</Th>
                </tr>
              </thead>
              <tbody>
                {redactions.slice(0, 12).map((r) => (
                  <tr key={`${r.field}-${r.action}`}>
                    <Td mono>{r.field}</Td>
                    <Td>
                      <Badge tone={r.action === "dropped" ? "slate" : r.action === "hashed" ? "violet" : "blue"}>{r.action}</Badge>
                    </Td>
                    <Td align="right">{num(r.n)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card title="Recent ingestion batches" pad={false}>
          <Table>
            <thead>
              <tr>
                <Th>Received</Th>
                <Th align="right">Events</Th>
                <Th align="right">New</Th>
                <Th align="right">Dup.</Th>
                <Th align="right">Rej.</Th>
              </tr>
            </thead>
            <tbody>
              {batches.map((b) => (
                <tr key={b.id}>
                  <Td className="text-xs">
                    {dateTime(b.received_at)}
                    <div>
                      <Mono className="text-[10px] text-slate-400">{b.id.slice(0, 18)}…</Mono>
                    </div>
                  </Td>
                  <Td align="right">{b.event_count}</Td>
                  <Td align="right">{b.accepted}</Td>
                  <Td align="right">{b.duplicates}</Td>
                  <Td align="right" className={b.rejected ? "text-rose-600" : ""}>
                    {b.rejected}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
        <Card title="Reconciliation runs" pad={false}>
          <Table>
            <thead>
              <tr>
                <Th>Finished</Th>
                <Th align="right">Events</Th>
                <Th align="right">Runs</Th>
                <Th align="right">Exceptions</Th>
                <Th align="right">ms</Th>
              </tr>
            </thead>
            <tbody>
              {recon.map((r) => (
                <tr key={r.id}>
                  <Td className="text-xs">
                    {dateTime(r.finished_at)}
                    <div className="text-[10px] text-slate-400">metrics v{r.metrics_version}</div>
                  </Td>
                  <Td align="right">{num(r.events_processed)}</Td>
                  <Td align="right">{num(r.runs_built)}</Td>
                  <Td align="right">{num(r.exceptions_found)}</Td>
                  <Td align="right">{num(r.duration_ms)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
        <Card title="Product audit log" subtitle="Human decisions and configuration changes." pad={false}>
          <ul className="max-h-80 divide-y divide-slate-100 overflow-auto">
            {audit.map((a) => (
              <li key={a.id} className="px-4 py-2 text-xs">
                <div className="flex items-center gap-2">
                  <Mono className="text-[11px] text-slate-800">{a.action}</Mono>
                  <span className="ml-auto text-slate-400">{dateTime(a.at)}</span>
                </div>
                <div className="truncate text-slate-500">
                  {a.actor} · {a.object_id}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-6 space-y-2">
        <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3">
          <div className="text-xs text-slate-600">
            <span className="font-semibold text-slate-900">Restore demo state.</span> Reactivates the original v1 mandates and clears all review decisions. Evidence is kept, so this is safe to use between demos.
          </div>
          <form action={restoreDemoState}>
            <button className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
              <RotateCcw className="h-3.5 w-3.5" /> Restore
            </button>
          </form>
        </div>
        {flags.allowReset && (
          <div className="flex items-center justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50/40 px-4 py-3">
            <div className="text-xs text-slate-600">
              <span className="font-semibold text-slate-900">Reset demo tenant.</span> Removes all evidence, reviews and mandate edits so you can replay the collector from scratch.
            </div>
            <form action={resetDemo}>
              <button className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50">
                <Trash2 className="h-3.5 w-3.5" /> Reset
              </button>
            </form>
          </div>
        )}
      </div>
    </>
  );
}
