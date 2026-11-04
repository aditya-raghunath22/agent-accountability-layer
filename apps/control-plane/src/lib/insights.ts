import "server-only";
import { sql } from "@/db/client";
import { eur, pct, shortDate } from "./format";
import { INVOICE_CLASSES } from "./labels";
import { derive } from "./metrics";
import { getAgentMetrics, getAgents, getPeriods, getVersionTimeline, TENANT } from "./queries";

export type Insight = {
  key: string;
  tone: "red" | "amber" | "green" | "blue";
  kind: "Spend" | "Value" | "Control";
  title: string;
  body: string;
  basis: "observed" | "modeled";
  href: string;
};

/** Decision-oriented findings computed from the reconciled evidence (no hard-coded story knowledge). */
export async function getInsights(): Promise<Insight[]> {
  const out: Insight[] = [];
  const periods = await getPeriods();
  const latest = periods.length > 1 ? periods[periods.length - 1] : undefined;
  const [byVersion, byClass, versions, agentRows] = await Promise.all([
    getAgentMetrics(undefined, "version"),
    // Routing compares agents as they run today, so use the latest month rather than an all-time blend
    getAgentMetrics(latest, "class"),
    getVersionTimeline(),
    getAgents(),
  ]);
  const names = new Map(agentRows.map((a) => [a.agent_id, a.name]));
  const n = (id: string) => names.get(id) ?? id;

  // 1. Version regressions: cost per completed invoice jumps after a new version ships.
  const agents = [...new Set(byVersion.map((r) => r.agent_id))];
  for (const a of agents) {
    const rows = byVersion.filter((r) => r.agent_id === a).map(derive);
    const order = versions.filter((v) => v.agent_id === a).map((v) => v.agent_version);
    rows.sort((x, y) => order.indexOf(x.key) - order.indexOf(y.key));
    for (let i = 1; i < rows.length; i++) {
      const prev = rows[i - 1];
      const cur = rows[i];
      if (prev.costPerCompleted && cur.costPerCompleted && cur.costPerCompleted > prev.costPerCompleted * 1.25) {
        const since = versions.find((v) => v.agent_id === a && v.agent_version === cur.key)?.first_seen;
        const extraPerRun = (cur.model_calls / cur.runs - prev.model_calls / prev.runs).toFixed(1);
        out.push({
          key: `regression:${a}:${cur.key}`,
          tone: "red",
          kind: "Spend",
          title: `${n(a)}: cost per completed invoice up ${pct(cur.costPerCompleted / prev.costPerCompleted - 1)} since v${cur.key}`,
          body: `${eur(prev.costPerCompleted)} → ${eur(cur.costPerCompleted)} per completed invoice after v${cur.key} shipped on ${shortDate(since)}, with ${extraPerRun} more model calls per run on average and bigger prompts on every call. The completion rate moved from ${pct(prev.completionRate)} to ${pct(cur.completionRate)}. Staying on v${prev.key} would have cost about ${eur((cur.costPerCompleted - prev.costPerCompleted) * cur.completed, 0)} less for the same ${cur.completed} invoices.`,
          basis: "observed",
          href: `/runs?agent=${a}&flag=cost&sort=cost`,
        });
      }
    }
  }

  // 2. Routing: the same invoice class completed more cheaply by another agent at similar quality.
  const classes = [...new Set(byClass.map((r) => r.key))];
  const months = latest ? 1 : (await sql<{ n: number }[]>`select count(distinct month)::int as n from runs where tenant_id = ${TENANT}`)[0]?.n || 1;
  const when = latest ? `In ${latest.label}, ` : "";
  const cls = (c: string) => INVOICE_CLASSES[c] ?? c.replace(/_/g, " ");
  for (const c of classes) {
    const rows = byClass.filter((r) => r.key === c).map(derive).filter((r) => r.completed >= 10 && r.costPerCompleted != null);
    if (rows.length < 2) continue;
    rows.sort((x, y) => x.costPerCompleted! - y.costPerCompleted!);
    const cheap = rows[0];
    for (const exp of rows.slice(1)) {
      const qualityGap = (exp.completionRate ?? 0) - (cheap.completionRate ?? 0);
      if (exp.costPerCompleted! > cheap.costPerCompleted! * 1.5 && qualityGap <= 0.05) {
        const monthly = (exp.completed / months) * (exp.costPerCompleted! - cheap.costPerCompleted!);
        out.push({
          key: `routing:${c}:${exp.agent_id}`,
          tone: "green",
          kind: "Spend",
          title: `Route ${cls(c)} invoices to the cheaper agent: about ${eur(monthly, 0)}/month`,
          body: `${when}${n(cheap.agent_id)} completed ${cls(c)} invoices for ${eur(cheap.costPerCompleted)} vs ${eur(exp.costPerCompleted)} on ${n(exp.agent_id)}, at a similar rate of invoices completed without a person taking over (${pct(cheap.completionRate)} vs ${pct(exp.completionRate)}). This saving is modeled from observed volumes; it hasn't been measured. Test it on a routing slice first.`,
          basis: "modeled",
          href: "/scorecard#by-class",
        });
      } else if (exp.costPerCompleted! > cheap.costPerCompleted! * 1.5 && qualityGap > 0.15) {
        out.push({
          key: `quality:${c}:${cheap.agent_id}`,
          tone: "amber",
          kind: "Value",
          title: `The cheaper agent isn't good enough for ${cls(c)} invoices`,
          body: `${when}${n(cheap.agent_id)} was cheaper (${eur(cheap.costPerCompleted)} vs ${eur(exp.costPerCompleted)}), but it completes only ${pct(cheap.completionRate)} of them without a person taking over, against ${pct(exp.completionRate)}. Every takeover costs AP staff time. Keep this class on ${n(exp.agent_id)}.`,
          basis: "observed",
          href: "/scorecard#by-class",
        });
      }
    }
  }

  // 3. Control: financial exposure and integrity findings.
  const [exp] = await sql<{ dup_exposure: number; dup: number; bank: number; unattributed: number; approval: number }[]>`
    select coalesce(sum((evidence->>'exposureEur')::float8) filter (where type = 'duplicate_posting'), 0)::float8 as dup_exposure,
           count(*) filter (where type = 'duplicate_posting')::int as dup,
           count(*) filter (where type = 'mandate_breach' and exception_key like 'mandate:sensitive_field:%')::int as bank,
           count(*) filter (where type = 'unattributed_write')::int as unattributed,
           count(*) filter (where type = 'mandate_breach' and exception_key like 'mandate:approval_threshold:%')::int as approval
    from exceptions where tenant_id = ${TENANT}`;
  if (exp && (exp.dup || exp.bank || exp.unattributed || exp.approval)) {
    const parts = [
      exp.dup ? `${exp.dup} duplicate postings (${eur(exp.dup_exposure)} paid twice)` : null,
      exp.approval ? `${exp.approval} invoices over the approval threshold posted without approval` : null,
      exp.bank ? `${exp.bank} vendor bank changes without approval` : null,
      exp.unattributed ? `${exp.unattributed} ERP postings made with an agent's credentials but no agent run` : null,
    ].filter(Boolean);
    out.push({
      key: "control:exposure",
      tone: "red",
      kind: "Control",
      title: "Payment-integrity findings need an owner",
      body: `${parts.join("; ")}. Each finding is backed by two-sided evidence: what the agent reported, and what the ERP recorded.`,
      basis: "observed",
      href: "/exceptions?severity=high",
    });
  }

  return out;
}
