import { AlertTriangle, ChevronLeft, ChevronRight, GitBranch, Search } from "lucide-react";
import Link from "next/link";
import { ConfidenceBadge, OutcomeBadge } from "@/components/badges";
import { Badge, Card, Empty, FilterLink, Mono, PageHeader, Table, Td, Th } from "@/components/ui";
import { dateTime, eur, num } from "@/lib/format";
import { INVOICE_CLASSES, OUTCOMES } from "@/lib/labels";
import { getAgents, listRuns, type RunFilters } from "@/lib/queries";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

function hrefWith(sp: SP, patch: Record<string, string | undefined>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...Object.fromEntries(Object.entries(sp).map(([k, v]) => [k, one(v)])), ...patch })) {
    if (v) p.set(k, v);
  }
  if (!("page" in patch)) p.delete("page");
  const s = p.toString();
  return `/runs${s ? `?${s}` : ""}`;
}

export default async function RunsPage({ searchParams }: PageProps<"/runs">) {
  const sp = (await searchParams) as SP;
  const filters: RunFilters = {
    agent: one(sp.agent),
    outcome: one(sp.outcome),
    confidence: one(sp.confidence),
    flag: one(sp.flag),
    q: one(sp.q),
    sub: one(sp.sub) === "1",
    sort: one(sp.sort),
    page: Number(one(sp.page) ?? 1),
  };
  const [agents, { rows, total, page, pageSize }] = await Promise.all([getAgents(), listRuns(filters)]);
  const names = new Map(agents.map((a) => [a.agent_id, a.name]));
  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <>
      <PageHeader
        title="Runs"
        description="Every agent run, reconstructed end to end: the trigger email, the agent's actions, the system-of-record evidence, human approvals and the payment outcome."
      />

      <Card pad={false}>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-slate-100 px-4 py-3">
          <div className="flex flex-wrap items-center gap-1">
            <FilterLink href={hrefWith(sp, { agent: undefined, sub: undefined })} active={!filters.agent}>
              All agents
            </FilterLink>
            {agents.map((a) => (
              <FilterLink key={a.agent_id} href={hrefWith(sp, { agent: a.agent_id, sub: a.role === "subagent" ? "1" : undefined })} active={filters.agent === a.agent_id}>
                {a.name.replace("AP Intake Agent · ", "AP · ")}
              </FilterLink>
            ))}
          </div>
          <div className="h-5 w-px bg-slate-200" />
          <div className="flex flex-wrap items-center gap-1">
            <FilterLink href={hrefWith(sp, { flag: undefined })} active={!filters.flag}>
              Any
            </FilterLink>
            <FilterLink href={hrefWith(sp, { flag: "exceptions" })} active={filters.flag === "exceptions"}>
              With exceptions
            </FilterLink>
            <FilterLink href={hrefWith(sp, { flag: "mandate" })} active={filters.flag === "mandate"}>
              Mandate failures
            </FilterLink>
            <FilterLink href={hrefWith(sp, { flag: "cost" })} active={filters.flag === "cost"}>
              Cost &gt; €2.50
            </FilterLink>
          </div>
          <form action="/runs" className="ml-auto flex items-center gap-2">
            {Object.entries(sp)
              .filter(([k]) => k !== "q" && k !== "page")
              .map(([k, v]) => (
                <input key={k} type="hidden" name={k} value={one(v)} />
              ))}
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                name="q"
                defaultValue={filters.q}
                placeholder="Run, vendor, ERP doc, invoice key"
                className="w-72 rounded-md border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs outline-none ring-indigo-500/20 placeholder:text-slate-400 focus:border-indigo-300 focus:ring-4"
              />
            </div>
          </form>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-slate-100 bg-slate-50/50 px-4 py-2">
          <div className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-[11px] font-medium uppercase tracking-wide text-slate-400">Outcome</span>
            <FilterLink href={hrefWith(sp, { outcome: undefined })} active={!filters.outcome}>
              All
            </FilterLink>
            {["paid", "posted", "awaiting_approval", "human_takeover", "unconfirmed", "failed"].map((o) => (
              <FilterLink key={o} href={hrefWith(sp, { outcome: o })} active={filters.outcome === o}>
                {OUTCOMES[o].label}
              </FilterLink>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-[11px] font-medium uppercase tracking-wide text-slate-400">Evidence</span>
            {["high", "medium", "low", "gap"].map((c) => (
              <FilterLink key={c} href={hrefWith(sp, { confidence: filters.confidence === c ? undefined : c })} active={filters.confidence === c}>
                {c === "gap" ? "Gap" : c[0].toUpperCase() + c.slice(1)}
              </FilterLink>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-1">
            <span className="mr-1 text-[11px] font-medium uppercase tracking-wide text-slate-400">Sort</span>
            {[
              ["", "Newest"],
              ["cost", "Cost"],
              ["amount", "Amount"],
              ["exceptions", "Exceptions"],
            ].map(([k, l]) => (
              <FilterLink key={k} href={hrefWith(sp, { sort: k || undefined })} active={(filters.sort ?? "") === k}>
                {l}
              </FilterLink>
            ))}
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="p-6">
            <Empty title="No runs match these filters" />
          </div>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Started</Th>
                <Th>Agent</Th>
                <Th>Invoice</Th>
                <Th align="right">Amount</Th>
                <Th>Outcome</Th>
                <Th align="right">Cost</Th>
                <Th>Evidence</Th>
                <Th align="right">Flags</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.run_id} className="group">
                  <Td>
                    <Link href={`/runs/${r.run_id}`} className="font-medium text-slate-900 group-hover:text-indigo-600">
                      {dateTime(r.started_at)}
                    </Link>
                    <div>
                      <Mono className="text-[11px] text-slate-400">{r.run_id.slice(0, 16)}…</Mono>
                    </div>
                  </Td>
                  <Td>
                    <div className="text-[13px]">{names.get(r.agent_id) ?? r.agent_id}</div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      v{r.agent_version}
                      {r.child_run_ids.length > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-violet-600" title="Delegated to a sub-agent">
                          <GitBranch className="h-3 w-3" /> {r.child_run_ids.length}
                        </span>
                      )}
                      {r.parent_run_id && <span className="text-violet-600">sub-agent</span>}
                    </div>
                  </Td>
                  <Td>
                    <div className="text-[13px]">{r.vendor_ref ?? "–"}</div>
                    <div className="text-xs text-slate-500">
                      {r.invoice_class ? INVOICE_CLASSES[r.invoice_class] : ""}
                      {r.erp_doc_ref ? <Mono className="ml-1.5 text-[11px]">{r.erp_doc_ref}</Mono> : null}
                    </div>
                  </Td>
                  <Td align="right">{eur(r.amount_eur)}</Td>
                  <Td>
                    <OutcomeBadge outcome={r.outcome} />
                  </Td>
                  <Td align="right">
                    <span className={r.workflow_cost > 2.5 ? "font-medium text-rose-600" : ""}>{eur(r.workflow_cost)}</span>
                    <div className="text-[11px] text-slate-400">{r.model_calls ? `${r.model_calls} model calls` : "credits"}</div>
                  </Td>
                  <Td>
                    <div className="flex items-center gap-2">
                      <ConfidenceBadge label={r.confidence_label} value={r.confidence} />
                      <span className="text-xs tabular-nums text-slate-500">
                        {r.writes_confirmed}/{r.writes_claimed} writes
                      </span>
                    </div>
                  </Td>
                  <Td align="right">
                    <div className="flex items-center justify-end gap-1">
                      {r.mandate_fails > 0 && <Badge tone="red">Mandate</Badge>}
                      {r.exception_count > 0 && (
                        <Badge tone="amber">
                          <AlertTriangle className="h-3 w-3" /> {r.exception_count}
                        </Badge>
                      )}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2.5 text-xs text-slate-500">
          <span>
            {num(total)} {filters.sub ? "runs" : "workflow runs"} · page {page} of {pages}
          </span>
          <div className="flex items-center gap-1">
            {page > 1 && (
              <Link href={hrefWith(sp, { page: String(page - 1) })} className="inline-flex items-center rounded-md px-2 py-1 hover:bg-slate-100">
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </Link>
            )}
            {page < pages && (
              <Link href={hrefWith(sp, { page: String(page + 1) })} className="inline-flex items-center rounded-md px-2 py-1 hover:bg-slate-100">
                Next <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      </Card>
    </>
  );
}
