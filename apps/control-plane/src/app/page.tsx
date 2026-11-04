import { ArrowRight, BadgeEuro, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { StackedWeeklyBars, WeeklyLineChart } from "@/components/charts";
import { AGENT_COLORS } from "@/lib/colors";
import { Badge, Bar, Card, Empty, PageHeader, Stat, Table, Td, Th } from "@/components/ui";
import { eur, num, pct } from "@/lib/format";
import { getInsights } from "@/lib/insights";
import { OUTCOMES } from "@/lib/labels";
import { complianceFor, derive } from "@/lib/metrics";
import {
  getAgentMetrics,
  getAgents,
  getCompliance,
  getOpenExceptionCount,
  getSubagentMetrics,
  getTotalSpend,
  getVersionTimeline,
  getWeeklyOutcomes,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

const OUTCOME_COLORS: Record<string, string> = {
  paid: "#10b981",
  posted: "#6ee7b7",
  awaiting_approval: "#7dd3fc",
  human_takeover: "#fbbf24",
  failed: "#f43f5e",
  unconfirmed: "#be123c",
  rejected: "#94a3b8",
  no_outcome: "#cbd5e1",
  in_progress: "#bae6fd",
};

export default async function OverviewPage() {
  const [agents, byAgent, byWeek, sub, compliance, spend, outcomes, versions, exc, insights] = await Promise.all([
    getAgents(),
    getAgentMetrics(undefined, "agent"),
    getAgentMetrics(undefined, "week"),
    getSubagentMetrics(),
    getCompliance(),
    getTotalSpend(),
    getWeeklyOutcomes(),
    getVersionTimeline(),
    getOpenExceptionCount(),
    getInsights(),
  ]);

  if (!byAgent.length) {
    return (
      <>
        <PageHeader title="Overview" description="Agent accountability for supplier invoice processing." />
        <Empty title="No evidence yet">
          Start the customer-side collector to ship evidence:
          <pre className="mt-3 rounded-lg bg-slate-900 px-4 py-3 text-left font-mono text-xs text-slate-100">
            cd collector{"\n"}python3 -m aal_collector run --config config/collector.demo.json
          </pre>
        </Empty>
      </>
    );
  }

  const intake = agents.filter((a) => a.role === "intake");
  const total = derive(
    byAgent.reduce(
      (acc, r) => ({
        ...acc,
        runs: acc.runs + r.runs,
        completed: acc.completed + r.completed,
        stp: acc.stp + r.stp,
        cost: acc.cost + r.cost,
        with_writes: acc.with_writes + r.with_writes,
        fully_evidenced: acc.fully_evidenced + r.fully_evidenced,
        with_exceptions: acc.with_exceptions + r.with_exceptions,
      }),
      { ...byAgent[0], key: "all", agent_id: "all", runs: 0, completed: 0, stp: 0, cost: 0, with_writes: 0, fully_evidenced: 0, with_exceptions: 0 },
    ),
  );
  const comp = complianceFor(compliance);

  const weeks = [...new Set(byWeek.map((r) => r.key))].sort();
  const costSeries = weeks.map((w) => {
    const row: Record<string, number | string | null> = { week: w };
    for (const a of intake) {
      const m = byWeek.find((r) => r.key === w && r.agent_id === a.agent_id);
      row[a.agent_id] = m && m.completed ? Math.round((m.cost / m.completed) * 100) / 100 : null;
    }
    return row;
  });
  const markers = versions
    .filter((v, i, arr) => i > 0 && arr[i - 1].agent_id === v.agent_id)
    .map((v) => {
      const d = new Date(v.first_seen);
      const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - ((d.getUTCDay() + 6) % 7)));
      return { x: monday.toISOString().slice(0, 10), label: `${v.agent_id.replace("ap-intake-", "").toUpperCase()} v${v.agent_version}` };
    });

  const outcomeKeys = ["paid", "posted", "awaiting_approval", "human_takeover", "failed", "unconfirmed", "rejected"].filter((k) => outcomes.some((o) => o.outcome === k));
  const outcomeSeries = [...new Set(outcomes.map((o) => o.week))].sort().map((w) => {
    const row: Record<string, number | string> = { week: w };
    for (const k of outcomeKeys) row[k] = outcomes.find((o) => o.week === w && o.outcome === k)?.n ?? 0;
    return row;
  });

  return (
    <>
      <PageHeader
        eyebrow="Supplier invoice processing · 3 agents · 2 company codes"
        title="Overview"
        description="What your invoice agents cost, what they delivered, and whether they stayed within their mandate. Every number is reconstructed from runtime traces and checked against the ERP, mailbox, workbook and approvals system."
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Agent spend" value={eur(spend.total, 0)} sub={`${eur(spend.metered, 0)} metered · ${eur(spend.allocated, 0)} allocated`} help="Model tokens and platform credits (metered) plus platform fees allocated by run count." />
        <Stat label="Cost per completed invoice" value={eur(total.costPerCompleted)} sub={`${num(total.completed)} of ${num(total.runs)} invoices completed by agents`} href="/scorecard" />
        <Stat label="Straight-through rate" value={pct(total.stpRate)} sub="No approval and no takeover" href="/scorecard" />
        <Stat label="Evidence coverage" value={pct(total.coverage, 1)} sub="Claimed writes confirmed by a system of record" tone={total.coverage != null && total.coverage < 0.99 ? "amber" : "green"} href="/sources" />
        <Stat label="Mandate compliance" value={pct(comp.rate, 1)} sub={`${num(comp.fail)} failed checks · ${num(comp.warn)} warnings`} tone={comp.fail ? "amber" : "green"} href="/mandates" />
        <Stat label="Open exceptions" value={num(exc.total)} sub={`${exc.high} high severity`} tone={exc.high ? "red" : "green"} href="/exceptions" />
      </div>

      {insights.length > 0 && (
        <div className="mt-6">
          <div className="mb-2.5 flex items-center gap-2 text-[13px] font-semibold text-slate-900">
            <Sparkles className="h-4 w-4 text-indigo-500" /> Decisions this evidence supports
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {insights.map((i) => (
              <Link key={i.key} href={i.href} className="group rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-slate-300 hover:shadow-sm">
                <div className="flex items-center gap-2">
                  <Badge tone={i.tone}>{i.kind}</Badge>
                  <Badge tone={i.basis === "observed" ? "slate" : "violet"} title={i.basis === "modeled" ? "Projection from observed data; not yet measured" : "Directly observed in the evidence"}>
                    {i.basis}
                  </Badge>
                  <ArrowRight className="ml-auto h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500" />
                </div>
                <div className="mt-2 text-sm font-semibold text-slate-900">{i.title}</div>
                <p className="mt-1 text-[13px] leading-relaxed text-slate-600">{i.body}</p>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <Card title="Cost per completed invoice, weekly" subtitle="Includes failed and escalated runs and delegated sub-agent cost. Dashed lines mark version rollouts.">
          <WeeklyLineChart data={costSeries} series={intake.map((a) => ({ key: a.agent_id, name: a.name, color: AGENT_COLORS[a.agent_id] ?? "#64748b" }))} markers={markers} />
        </Card>
        <Card title="Workflow outcomes, weekly" subtitle="Reconstructed from ERP postings, approvals and payment runs, not from what agents report.">
          <StackedWeeklyBars data={outcomeSeries} series={outcomeKeys.map((k) => ({ key: k, name: OUTCOMES[k]?.label ?? k, color: OUTCOME_COLORS[k] ?? "#94a3b8" }))} />
        </Card>
      </div>

      <Card className="mt-4" title="Agents" subtitle="Each agent has a named owner, a mandate and a scorecard." pad={false}>
        <Table>
          <thead>
            <tr>
              <Th>Agent</Th>
              <Th>Owner</Th>
              <Th align="right">Runs</Th>
              <Th align="right">Spend</Th>
              <Th align="right">Cost / completed</Th>
              <Th align="right">Straight-through</Th>
              <Th>Evidence coverage</Th>
              <Th align="right">Compliance</Th>
              <Th align="right">Runs w/ exceptions</Th>
            </tr>
          </thead>
          <tbody>
            {agents.map((a) => {
              const m = byAgent.find((r) => r.agent_id === a.agent_id);
              const d = m ? derive(m) : null;
              const s = sub.find((r) => r.agent_id === a.agent_id);
              const c = complianceFor(compliance, a.agent_id);
              return (
                <tr key={a.agent_id}>
                  <Td>
                    <Link href={`/runs?agent=${a.agent_id}${a.role === "subagent" ? "&sub=1" : ""}`} className="font-medium text-slate-900 hover:text-indigo-600">
                      {a.name}
                    </Link>
                    <div className="text-xs text-slate-500">
                      {a.platform_label} · {a.role === "subagent" ? "sub-agent" : a.business_unit}
                    </div>
                  </Td>
                  <Td>
                    <div className="text-[13px]">{a.owner_name}</div>
                    <div className="text-xs text-slate-500">{a.owner_role}</div>
                  </Td>
                  <Td align="right">{num(d?.runs ?? s?.runs ?? 0)}</Td>
                  <Td align="right">{(() => { const c = d?.cost ?? s?.cost ?? 0; return eur(c, c < 100 ? 2 : 0); })()}</Td>
                  <Td align="right">{d ? eur(d.costPerCompleted) : s ? <span title="Cost per completed vendor change">{eur(s.completed ? s.cost / s.completed : null, 3)}</span> : "–"}</Td>
                  <Td align="right">{d ? pct(d.stpRate) : "–"}</Td>
                  <Td>
                    {d ? (
                      <div className="flex items-center gap-2">
                        <Bar value={d.coverage} tone={d.coverage != null && d.coverage < 0.99 ? "amber" : "green"} className="w-20" />
                        <span className="text-xs tabular-nums text-slate-600">{pct(d.coverage, 1)}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">via parent workflow</span>
                    )}
                  </Td>
                  <Td align="right">
                    <span className={c.fail ? "font-medium text-rose-600" : "text-emerald-700"}>{pct(c.rate, 1)}</span>
                  </Td>
                  <Td align="right">{num(d?.with_exceptions ?? s?.with_exceptions ?? 0)}</Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </Card>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-[13px] text-slate-600">
          <BadgeEuro className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
          <span>
            <span className="font-medium text-slate-900">Spend is reconciled, not estimated.</span> Token costs come from runtime traces, credits from the vendor platform export, and platform fees are allocated by run count and labeled as allocated.
          </span>
        </div>
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-[13px] text-slate-600">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
          <span>
            <span className="font-medium text-slate-900">Read-only.</span> Mandates are checked against evidence after the fact. Nothing here blocks an agent; enforcement comes later, at specific tool boundaries.
          </span>
        </div>
      </div>
    </>
  );
}
