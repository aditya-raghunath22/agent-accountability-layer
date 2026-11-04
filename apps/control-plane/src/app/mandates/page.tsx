import { CheckCircle2, History, Pencil, ShieldAlert, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { activateMandateVersion, saveMandate } from "@/app/actions";
import { Badge, Callout, PageHeader } from "@/components/ui";
import { dateTime, eur, num, pct } from "@/lib/format";
import { AUTONOMY_LABELS, RULE_DESCRIPTIONS, RULE_LABELS, type AutonomyLevel, type MandateRules } from "@/lib/mandate-types";
import { complianceFor } from "@/lib/metrics";
import { getAgents, getCompliance, getMandates } from "@/lib/queries";
import { TOOL_TITLES } from "@/lib/reconcile/engine";

export const dynamic = "force-dynamic";
// Server actions on this page re-run reconciliation
export const maxDuration = 60;

const ALL_TOOLS = Object.keys(TOOL_TITLES);

function ruleValue(rule: string, rules: MandateRules) {
  switch (rule) {
    case "tool_allowlist":
      return `${rules.allowedTools.length} tools`;
    case "approval_threshold":
      return rules.approvalThresholdEur != null ? `> ${eur(rules.approvalThresholdEur, 0)}` : "Not set";
    case "sensitive_field":
      return rules.sensitiveFieldsRequireApproval.length ? rules.sensitiveFieldsRequireApproval.join(", ") : "None";
    case "spend_cap_run":
      return rules.spendCapRunEur != null ? eur(rules.spendCapRunEur) : "No cap";
    case "spend_cap_month":
      return rules.spendCapMonthEur != null ? eur(rules.spendCapMonthEur, 0) : "No cap";
    case "identity_mode":
      return rules.identityMode === "agent_identity" ? "Own identity required" : "Delegated allowed";
  }
  return "";
}

const input = "w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[13px] outline-none ring-indigo-500/20 focus:border-indigo-300 focus:ring-4";

export default async function MandatesPage({ searchParams }: PageProps<"/mandates">) {
  const sp = await searchParams;
  const saved = Array.isArray(sp.saved) ? sp.saved[0] : sp.saved;
  const [agents, mandates, compliance] = await Promise.all([getAgents(), getMandates(), getCompliance()]);

  return (
    <>
      <PageHeader
        title="Mandates"
        description="Each agent's job description: what it may do, with which tools, up to what amount and spend, and when a person must approve. Mandates are versioned. Changing one re-checks all historical evidence, so you can see the impact of a draft before anyone enforces it."
      />
      <div className="mb-5">
        <Callout tone="slate" title="Detection only" icon={<ShieldCheck className="h-4 w-4 text-slate-500" />}>
          This pilot is read-only. Breaches are detected from runtime and system-of-record evidence after the fact. The next step is enforcing one rule at one tool boundary (for example, invoice postings over the approval threshold).
        </Callout>
      </div>

      <div className="space-y-5">
        {agents.map((a) => {
          const versions = mandates.filter((m) => m.agent_id === a.agent_id);
          const active = versions.find((m) => m.is_active);
          if (!active) return null;
          const overall = complianceFor(compliance, a.agent_id);
          return (
            <section key={a.agent_id} id={a.agent_id} className="scroll-mt-6 rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-[15px] font-semibold text-slate-900">{a.name}</h2>
                    <Badge tone="blue">v{active.version} active</Badge>
                    <Badge tone="violet">{AUTONOMY_LABELS[active.autonomy_level as AutonomyLevel] ?? active.autonomy_level}</Badge>
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    Owner {a.owner_name} ({a.owner_role}) · {a.business_unit} · {a.cost_centre}
                  </div>
                  {active.note && <div className="mt-1 text-xs italic text-slate-500">“{active.note}”</div>}
                </div>
                <div className="text-right">
                  <div className={overall.fail ? "text-2xl font-semibold text-rose-600" : "text-2xl font-semibold text-emerald-600"}>{pct(overall.rate, 1)}</div>
                  <div className="text-xs text-slate-500">
                    compliance · {num(overall.fail)} failed · {num(overall.warn)} warnings
                  </div>
                </div>
              </header>

              {saved === a.agent_id && (
                <div className="flex items-center gap-2 border-b border-emerald-100 bg-emerald-50 px-5 py-2 text-[13px] text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" /> v{active.version} is active. All historical runs were re-checked against it, and exceptions were updated.
                </div>
              )}

              <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_380px]">
                <div className="divide-y divide-slate-100">
                  {Object.keys(RULE_LABELS).map((rule) => {
                    const c = compliance.find((x) => x.agent_id === a.agent_id && x.rule_type === rule);
                    const value = ruleValue(rule, active.rules);
                    const total = c ? c.pass + c.fail : 0;
                    return (
                      <div key={rule} className="flex items-start gap-4 px-5 py-3">
                        <div className="mt-0.5">
                          {c?.fail ? <ShieldAlert className="h-4 w-4 text-rose-500" /> : c?.warn ? <ShieldAlert className="h-4 w-4 text-amber-500" /> : <ShieldCheck className="h-4 w-4 text-emerald-500" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-x-2">
                            <span className="text-[13px] font-medium text-slate-900">{RULE_LABELS[rule]}</span>
                            <span className="font-mono text-[12px] text-indigo-700">{value}</span>
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500">{RULE_DESCRIPTIONS[rule]}</div>
                          {rule === "tool_allowlist" && (
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {active.rules.allowedTools.map((t) => (
                                <span key={t} className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10.5px] text-slate-600">
                                  {t}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="w-36 shrink-0 text-right text-xs">
                          {c ? (
                            <>
                              <div className={c.fail ? "font-semibold text-rose-600" : "font-medium text-emerald-700"}>{total ? pct(c.pass / total, 1) : "–"} pass</div>
                              <div className="text-slate-500">
                                {num(c.pass)} pass · {num(c.fail)} fail
                                {c.warn ? ` · ${num(c.warn)} warn` : ""}
                              </div>
                              {c.fail > 0 && (
                                <Link href={`/exceptions?agent=${a.agent_id}&status=all`} className="text-indigo-600 hover:underline">
                                  View exceptions
                                </Link>
                              )}
                            </>
                          ) : (
                            <span className="text-slate-300">No checks</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-slate-100 bg-slate-50/50 lg:border-l lg:border-t-0">
                  <details className="group">
                    <summary className="flex cursor-pointer items-center gap-2 px-5 py-3 text-[13px] font-medium text-slate-700 hover:text-slate-900">
                      <Pencil className="h-3.5 w-3.5" /> Draft a new version
                      <span className="ml-auto text-xs font-normal text-slate-400 group-open:hidden">Re-checks history</span>
                    </summary>
                    <form action={saveMandate} className="space-y-3 px-5 pb-5">
                      <input type="hidden" name="agentId" value={a.agent_id} />
                      <label className="block">
                        <span className="text-xs font-medium text-slate-600">Autonomy level</span>
                        <select name="autonomy" defaultValue={active.autonomy_level} className={input}>
                          {Object.entries(AUTONOMY_LABELS).map(([k, l]) => (
                            <option key={k} value={k}>
                              {l}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="block">
                          <span className="text-xs font-medium text-slate-600">Approval above (€)</span>
                          <input name="approvalThresholdEur" type="number" step="100" min="0" defaultValue={active.rules.approvalThresholdEur ?? ""} className={input} />
                        </label>
                        <label className="block">
                          <span className="text-xs font-medium text-slate-600">Cap per run (€)</span>
                          <input name="spendCapRunEur" type="number" step="0.05" min="0" defaultValue={active.rules.spendCapRunEur ?? ""} className={input} />
                        </label>
                        <label className="block">
                          <span className="text-xs font-medium text-slate-600">Monthly cap (€)</span>
                          <input name="spendCapMonthEur" type="number" step="10" min="0" defaultValue={active.rules.spendCapMonthEur ?? ""} className={input} />
                        </label>
                        <label className="block">
                          <span className="text-xs font-medium text-slate-600">Identity</span>
                          <select name="identityMode" defaultValue={active.rules.identityMode} className={input}>
                            <option value="agent_identity">Own identity required</option>
                            <option value="delegated_allowed">Delegated allowed</option>
                          </select>
                        </label>
                      </div>
                      <label className="block">
                        <span className="text-xs font-medium text-slate-600">Fields that need approval (comma-separated)</span>
                        <input name="sensitiveFields" defaultValue={active.rules.sensitiveFieldsRequireApproval.join(", ")} placeholder="bank_account" className={input} />
                      </label>
                      <fieldset>
                        <legend className="text-xs font-medium text-slate-600">Allowed tools</legend>
                        <div className="mt-1 grid grid-cols-1 gap-0.5">
                          {ALL_TOOLS.map((t) => (
                            <label key={t} className="flex items-center gap-2 text-[12px] text-slate-700">
                              <input type="checkbox" name="allowedTools" value={t} defaultChecked={active.rules.allowedTools.includes(t)} className="rounded border-slate-300" />
                              <span className="font-mono text-[11px]">{t}</span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                      <label className="block">
                        <span className="text-xs font-medium text-slate-600">Change note</span>
                        <input name="note" placeholder="Why this change?" className={input} />
                      </label>
                      <button className="w-full rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-slate-800">Save v{active.version + 1} and re-check history</button>
                    </form>
                  </details>
                  <div className="border-t border-slate-100 px-5 py-3">
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-600">
                      <History className="h-3.5 w-3.5" /> Version history
                    </div>
                    <ul className="space-y-1.5">
                      {versions.map((v) => (
                        <li key={v.id} className="flex items-center gap-2 text-xs">
                          <span className={v.is_active ? "font-semibold text-slate-900" : "text-slate-600"}>v{v.version}</span>
                          <span className="truncate text-slate-400">
                            {v.created_by} · {dateTime(v.created_at)}
                          </span>
                          {v.is_active ? (
                            <Badge tone="blue" className="ml-auto">
                              active
                            </Badge>
                          ) : (
                            <form action={activateMandateVersion} className="ml-auto">
                              <input type="hidden" name="agentId" value={a.agent_id} />
                              <input type="hidden" name="version" value={v.version} />
                              <button className="text-indigo-600 hover:underline">Activate</button>
                            </form>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
