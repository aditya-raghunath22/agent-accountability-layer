import Link from "next/link";
import { ExceptionTypeLabel, ReviewBadge, SeverityBadge } from "@/components/badges";
import { Card, Empty, FilterLink, PageHeader, Table, Td, Th } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { EXCEPTION_TYPES, REVIEW_STATUS } from "@/lib/labels";
import { getAgents, getExceptionCounts, listExceptions } from "@/lib/queries";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

function hrefWith(sp: SP, patch: Record<string, string | undefined>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...Object.fromEntries(Object.entries(sp).map(([k, v]) => [k, one(v)])), ...patch })) if (v) p.set(k, v);
  const s = p.toString();
  return `/exceptions${s ? `?${s}` : ""}`;
}

export default async function ExceptionsPage({ searchParams }: PageProps<"/exceptions">) {
  const sp = (await searchParams) as SP;
  const f = { status: one(sp.status) ?? "open", severity: one(sp.severity), type: one(sp.type), agent: one(sp.agent) };
  const [rows, counts, agents] = await Promise.all([listExceptions(f), getExceptionCounts(), getAgents()]);
  const names = new Map(agents.map((a) => [a.agent_id, a.name]));

  const countBy = (pred: (c: (typeof counts)[number]) => boolean) => counts.filter(pred).reduce((s, c) => s + c.n, 0);
  const inStatus = (c: (typeof counts)[number]) => f.status === "all" || c.status === f.status;
  const types = [...new Set(counts.map((c) => c.type))].sort((a, b) => countBy((c) => c.type === b && inStatus(c)) - countBy((c) => c.type === a && inStatus(c)));

  return (
    <>
      <PageHeader
        title="Exception review queue"
        description="Findings that need a person's judgement: mandate breaches, payment-integrity risks, evidence gaps and uncertain links. Every decision is recorded in the product audit log and kept when evidence is reprocessed."
      />

      <div className="mb-3 flex flex-wrap items-center gap-1">
        {["open", "escalated", "confirmed", "dismissed", "all"].map((s) => (
          <FilterLink key={s} href={hrefWith(sp, { status: s === "open" ? undefined : s })} active={f.status === s} count={countBy((c) => s === "all" || c.status === s)}>
            {s === "all" ? "All" : REVIEW_STATUS[s].label}
          </FilterLink>
        ))}
      </div>

      <Card pad={false}>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-slate-100 px-4 py-3">
          <div className="flex items-center gap-1">
            <span className="mr-1 text-[11px] font-medium uppercase tracking-wide text-slate-400">Severity</span>
            <FilterLink href={hrefWith(sp, { severity: undefined })} active={!f.severity}>
              All
            </FilterLink>
            {["high", "medium", "low"].map((s) => (
              <FilterLink key={s} href={hrefWith(sp, { severity: s })} active={f.severity === s} count={countBy((c) => c.severity === s && inStatus(c))}>
                {s[0].toUpperCase() + s.slice(1)}
              </FilterLink>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-[11px] font-medium uppercase tracking-wide text-slate-400">Type</span>
            <FilterLink href={hrefWith(sp, { type: undefined })} active={!f.type}>
              All
            </FilterLink>
            {types.map((t) => (
              <FilterLink key={t} href={hrefWith(sp, { type: t })} active={f.type === t} count={countBy((c) => c.type === t && inStatus(c))}>
                {EXCEPTION_TYPES[t]?.label ?? t}
              </FilterLink>
            ))}
          </div>
        </div>
        {rows.length === 0 ? (
          <div className="p-6">
            <Empty title="Nothing here">No exceptions match these filters.</Empty>
          </div>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Severity</Th>
                <Th>Finding</Th>
                <Th>Agent</Th>
                <Th>Detected</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.exception_key} className="group">
                  <Td className="w-24">
                    <SeverityBadge severity={e.severity} />
                  </Td>
                  <Td>
                    <Link href={`/exceptions/${encodeURIComponent(e.exception_key)}`} className="block">
                      <ExceptionTypeLabel type={e.type} />
                      <div className="text-[13px] font-medium text-slate-900 group-hover:text-indigo-600">{e.title}</div>
                      <div className="mt-0.5 line-clamp-1 max-w-3xl text-xs text-slate-500">{e.summary}</div>
                    </Link>
                  </Td>
                  <Td className="text-[13px]">{e.agent_id ? (names.get(e.agent_id) ?? e.agent_id) : "–"}</Td>
                  <Td className="whitespace-nowrap text-[13px]">{dateTime(e.detected_at)}</Td>
                  <Td>
                    <ReviewBadge status={e.status} />
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
