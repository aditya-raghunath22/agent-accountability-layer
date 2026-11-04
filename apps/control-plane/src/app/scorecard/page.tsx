import { Info } from "lucide-react";
import { CumulativeSpendChart, GroupedBars } from "@/components/charts";
import { AGENT_COLORS } from "@/lib/colors";
import { Badge, Bar, Card, FilterLink, PageHeader, Table, Td, Th } from "@/components/ui";
import { duration, eur, monthLabel, num, pct } from "@/lib/format";
import { INVOICE_CLASSES } from "@/lib/labels";
import { RULE_LABELS } from "@/lib/mandate-types";
import { METRICS_VERSION } from "@/lib/reconcile/engine";
import { complianceFor, derive, METRIC_DEFINITIONS, type Derived } from "@/lib/metrics";
import { getAgentMetrics, getAgents, getCompliance, getFreshness, getMandates, getMonthlySpendCurve, getPeriods, getSubagentMetrics } from "@/lib/queries";

export const dynamic = "force-dynamic";

function MetricCells({ d }: { d: Derived }) {
  return (
    <>
      <Td align="right">{num(d.runs)}</Td>
      <Td align="right">{eur(d.cost, 0)}</Td>
      <Td align="right" className="font-semibold text-slate-900">{eur(d.costPerCompleted)}</Td>
      <Td align="right">{pct(d.completionRate)}</Td>
      <Td align="right">{pct(d.stpRate)}</Td>
      <Td align="right">{pct(d.takeoverRate)}</Td>
      <Td align="right">{pct(d.approvalRate)}</Td>
      <Td align="right">{pct(d.exceptionRate)}</Td>
      <Td>
        <div className="flex items-center gap-2">
          <Bar value={d.coverage} tone={d.coverage != null && d.coverage < 0.99 ? "amber" : "green"} className="w-14" />
          <span className="text-xs tabular-nums">{pct(d.coverage, 1)}</span>
        </div>
      </Td>
      <Td align="right">{d.avg_confidence != null ? `${Math.round(d.avg_confidence * 100)}%` : "–"}</Td>
      <Td align="right">{duration(d.median_cycle)}</Td>
    </>
  );
}

const HEAD = (
  <tr>
    <Th>Agent</Th>
    <Th align="right">Runs</Th>
    <Th align="right">Spend</Th>
    <Th align="right">Cost / completed</Th>
    <Th align="right">Completed</Th>
    <Th align="right">Straight-through</Th>
    <Th align="right">Takeover</Th>
    <Th align="right">Approval</Th>
    <Th align="right">Exception rate</Th>
    <Th>Evidence coverage</Th>
    <Th align="right">Avg link conf.</Th>
    <Th align="right">Median cycle</Th>
  </tr>
);

export default async function ScorecardPage({ searchParams }: PageProps<"/scorecard">) {
  const sp = await searchParams;
  const periods = await getPeriods();
  const periodKey = (Array.isArray(sp.period) ? sp.period[0] : sp.period) ?? "all";
  const period = periods.find((p) => p.key === periodKey) ?? periods[0];

  const [agents, byAgent, byVersion, byClass, sub, compliance, mandates, fresh] = await Promise.all([
    getAgents(),
    getAgentMetrics(period, "agent"),
    getAgentMetrics(period, "version"),
    getAgentMetrics(period, "class"),
    getSubagentMetrics(period),
    getCompliance(period),
    getMandates(),
    getFreshness(),
  ]);
  const names = new Map(agents.map((a) => [a.agent_id, a.name]));
  const intake = agents.filter((a) => a.role === "intake");
  const subagents = agents.filter((a) => a.role === "subagent");

  const classes = ["standard_po", "multi_line_po", "non_po"].filter((c) => byClass.some((r) => r.key === c));
  const classCost = classes.map((c) => {
    const row: Record<string, number | string | null> = { label: INVOICE_CLASSES[c] };
    for (const a of intake) {
      const m = byClass.find((r) => r.key === c && r.agent_id === a.agent_id);
      row[a.agent_id] = m ? (derive(m).costPerCompleted ?? null) : null;
    }
    return row;
  });
  const classStp = classes.map((c) => {
    const row: Record<string, number | string | null> = { label: INVOICE_CLASSES[c] };
    for (const a of intake) {
      const m = byClass.find((r) => r.key === c && r.agent_id === a.agent_id);
      row[a.agent_id] = m ? (derive(m).stpRate ?? null) : null;
    }
    return row;
  });

  const months = periods.filter((p) => p.key !== "all");
  const spendMonth = period.key !== "all" ? period.key : (months[months.length - 1]?.key ?? null);
  const curves = spendMonth
    ? await Promise.all(
        intake.map(async (a) => {
          const days = await getMonthlySpendCurve(a.agent_id, spendMonth);
          let c = 0;
          const data = days.map((d) => ({ day: d.day, cumulative: Math.round((c += d.spend) * 100) / 100 }));
          const cap = mandates.find((m) => m.agent_id === a.agent_id && m.is_active)?.rules.spendCapMonthEur ?? null;
          return { agent: a, data, cap };
        }),
      )
    : [];

  const ruleTypes = ["tool_allowlist", "approval_threshold", "sensitive_field", "spend_cap_run", "spend_cap_month", "identity_mode"];

  return (
    <>
      <PageHeader
        title="Scorecard"
        description="What each agent produced for what it cost, comparable across vendors and platforms. Use it for quarterly reviews, routing decisions and build-vs-buy."
        actions={
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
            {periods.map((p) => (
              <FilterLink key={p.key} href={p.key === "all" ? "/scorecard" : `/scorecard?period=${p.key}`} active={p.key === period.key}>
                {p.label}
              </FilterLink>
            ))}
          </div>
        }
      />

      <Card title="Invoice intake agents" subtitle="Workflow level: a run is one supplier invoice. Cost includes delegated sub-agent runs and allocated platform fees." pad={false}>
        <Table>
          <thead>{HEAD}</thead>
          <tbody>
            {intake.map((a) => {
              const m = byAgent.find((r) => r.agent_id === a.agent_id);
              if (!m) return null;
              const versions = byVersion.filter((r) => r.agent_id === a.agent_id);
              return [
                <tr key={a.agent_id} className="bg-white">
                  <Td>
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: AGENT_COLORS[a.agent_id] }} />
                      <span className="font-medium text-slate-900">{a.name}</span>
                    </div>
                    <div className="pl-[18px] text-xs text-slate-500">{a.platform_label}</div>
                  </Td>
                  <MetricCells d={derive(m)} />
                </tr>,
                ...(versions.length > 1
                  ? versions.map((v) => (
                      <tr key={`${a.agent_id}-${v.key}`} className="bg-slate-50/50 text-[13px]">
                        <Td className="pl-9 text-slate-500">version {v.key}</Td>
                        <MetricCells d={derive(v)} />
                      </tr>
                    ))
                  : []),
              ];
            })}
          </tbody>
        </Table>
      </Card>

      <div id="by-class" className="mt-4 grid scroll-mt-6 gap-4 xl:grid-cols-2">
        <Card title="Cost per completed invoice by invoice type" subtitle="Routing decisions are made per invoice type, not per agent.">
          <GroupedBars data={classCost} series={intake.map((a) => ({ key: a.agent_id, name: a.name, color: AGENT_COLORS[a.agent_id] }))} />
        </Card>
        <Card title="Straight-through rate by invoice type" subtitle="A cheaper agent is only cheaper if it doesn't push work back to people.">
          <GroupedBars data={classStp} format="pct" series={intake.map((a) => ({ key: a.agent_id, name: a.name, color: AGENT_COLORS[a.agent_id] }))} />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title={`Spend against monthly cap · ${spendMonth ? monthLabel(spendMonth) : "–"}`} subtitle="Cumulative agent spend for the month. The dashed line is the cap in the active mandate.">
          <div className="grid gap-4 2xl:grid-cols-2">
            {curves.map(({ agent, data, cap }) => (
              <div key={agent.agent_id}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{agent.name}</span>
                  <span className={cap != null && (data.at(-1)?.cumulative ?? 0) > cap ? "font-semibold text-rose-600" : "text-slate-500"}>
                    {eur(data.at(-1)?.cumulative ?? 0, 0)} / {cap != null ? eur(cap, 0) : "no cap"}
                  </span>
                </div>
                <CumulativeSpendChart data={data} cap={cap} height={170} />
              </div>
            ))}
          </div>
        </Card>

        <Card title="Sub-agents" subtitle="Agents called by other agents. Their cost rolls up into the calling workflow." pad={false}>
          <Table>
            <thead>
              <tr>
                <Th>Agent</Th>
                <Th align="right">Runs</Th>
                <Th align="right">Spend</Th>
                <Th align="right">Cost / completed change</Th>
                <Th align="right">With approval</Th>
                <Th align="right">Runs w/ exceptions</Th>
              </tr>
            </thead>
            <tbody>
              {subagents.map((a) => {
                const s = sub.find((r) => r.agent_id === a.agent_id);
                return (
                  <tr key={a.agent_id}>
                    <Td>
                      <div className="font-medium text-slate-900">{a.name}</div>
                      <div className="text-xs text-slate-500">{a.workflow}</div>
                    </Td>
                    <Td align="right">{num(s?.runs ?? 0)}</Td>
                    <Td align="right">{eur(s?.cost ?? 0)}</Td>
                    <Td align="right">{eur(s && s.completed ? s.cost / s.completed : null, 3)}</Td>
                    <Td align="right">{num(s?.approvals ?? 0)}</Td>
                    <Td align="right">
                      <span className={s?.with_exceptions ? "font-medium text-rose-600" : ""}>{num(s?.with_exceptions ?? 0)}</span>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">Bank-detail changes are the highest-risk action in this workflow. See Mandates for the approval rule and its compliance.</div>
        </Card>
      </div>

      <Card className="mt-4" title="Mandate compliance by rule" subtitle="Share of checks passed under each agent's active mandate. Warnings shown separately." pad={false}>
        <Table>
          <thead>
            <tr>
              <Th>Agent</Th>
              {ruleTypes.map((r) => (
                <Th key={r} align="right">
                  {RULE_LABELS[r]}
                </Th>
              ))}
              <Th align="right">Overall</Th>
            </tr>
          </thead>
          <tbody>
            {agents.map((a) => {
              const overall = complianceFor(compliance, a.agent_id);
              return (
                <tr key={a.agent_id}>
                  <Td className="font-medium text-slate-900">{names.get(a.agent_id)}</Td>
                  {ruleTypes.map((r) => {
                    const c = compliance.find((x) => x.agent_id === a.agent_id && x.rule_type === r);
                    if (!c) return <Td key={r} align="right" className="text-slate-300">n/a</Td>;
                    const rate = c.pass + c.fail ? c.pass / (c.pass + c.fail) : null;
                    return (
                      <Td key={r} align="right">
                        <span className={c.fail ? "font-medium text-rose-600" : "text-emerald-700"}>{rate != null ? pct(rate, 1) : "–"}</span>
                        {c.fail > 0 && <div className="text-[11px] text-rose-500">{c.fail} failed</div>}
                        {c.warn > 0 && <div className="text-[11px] text-amber-600">{num(c.warn)} warnings</div>}
                      </Td>
                    );
                  })}
                  <Td align="right" className="font-semibold">{pct(overall.rate, 1)}</Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </Card>

      <Card
        className="mt-4"
        title={
          <span className="flex items-center gap-2">
            <Info className="h-4 w-4 text-slate-400" /> Metric definitions
          </span>
        }
        subtitle="Every number on this page uses these formulas. Formula versions are stamped on each reconciliation, so past reports can be reproduced."
        actions={<Badge tone="slate">metrics v{fresh?.metrics_version ?? METRICS_VERSION}</Badge>}
      >
        <dl className="grid gap-x-8 gap-y-4 md:grid-cols-2">
          {METRIC_DEFINITIONS.map((m) => (
            <div key={m.name}>
              <dt className="text-[13px] font-semibold text-slate-900">{m.name}</dt>
              <dd className="mt-0.5 font-mono text-[11.5px] text-indigo-700">{m.formula}</dd>
              <dd className="mt-1 text-xs leading-relaxed text-slate-500">{m.notes}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </>
  );
}
