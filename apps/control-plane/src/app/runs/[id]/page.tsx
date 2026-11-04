import { ChevronLeft, Lock } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfidenceBadge, ExceptionTypeLabel, OutcomeBadge, SeverityBadge, ReviewBadge } from "@/components/badges";
import { Timeline } from "@/components/timeline";
import { Badge, Card, KV, Mono, PageHeader } from "@/components/ui";
import { dateTime, duration, eur, pct } from "@/lib/format";
import { identityLabel, INVOICE_CLASSES, SOURCE_SHORT } from "@/lib/labels";
import { getAgents, getEventPayloads, getExceptionsForRuns, getPeople, getRun, getSteps, getWorkflowRuns } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function RunPage({ params }: PageProps<"/runs/[id]">) {
  const { id } = await params;
  const requested = await getRun(id);
  if (!requested) notFound();
  const rootId = requested.root_run_id;
  const [run, steps, workflow, agents, people] = await Promise.all([getRun(rootId), getSteps(rootId), getWorkflowRuns(rootId), getAgents(), getPeople()]);
  if (!run) notFound();

  const runIds = workflow.map((r) => r.run_id);
  const eventIds = [...new Set(steps.flatMap((s) => [s.event_id, s.evidence_event_id].filter(Boolean) as string[]))];
  const [exceptions, payloads] = await Promise.all([getExceptionsForRuns(runIds), getEventPayloads(eventIds)]);

  const agentNames = new Map(agents.map((a) => [a.agent_id, a.name]));
  const runAgent = new Map(workflow.map((r) => [r.run_id, r.agent_id]));
  const names = {
    identity: (x: string | null | undefined) => identityLabel(x, people, agentNames),
    agent: (x: string) => agentNames.get(x) ?? x,
  };
  const agentNameFor = (runId: string | null) => (runId ? (agentNames.get(runAgent.get(runId) ?? "") ?? "Agent") : "Agent");
  const children = workflow.filter((r) => r.parent_run_id);
  const childCost = children.reduce((s, r) => s + r.cost_total, 0);

  const sources = new Map<string, number>();
  const redactions = new Map<string, Set<string>>();
  for (const p of payloads.values()) {
    const src = String(p.source_system);
    sources.set(src, (sources.get(src) ?? 0) + 1);
    for (const r of (p.redactions as { field: string; action: string }[] | undefined) ?? []) {
      const set = redactions.get(r.action) ?? new Set();
      set.add(r.field);
      redactions.set(r.action, set);
    }
  }
  const firstPayload = payloads.values().next().value as Record<string, unknown> | undefined;
  const provenance = firstPayload?.provenance as { collector_id?: string } | undefined;

  return (
    <>
      <Link href="/runs" className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900">
        <ChevronLeft className="h-3.5 w-3.5" /> Runs
      </Link>
      <PageHeader
        eyebrow={
          <span className="flex flex-wrap items-center gap-x-2">
            {names.agent(run.agent_id)} · v{run.agent_version} · <Mono className="text-[11px]">{run.run_id}</Mono>
          </span>
        }
        title={
          <span className="flex flex-wrap items-center gap-3">
            {run.vendor_ref ?? "Run"} · {eur(run.amount_eur)}
            <OutcomeBadge outcome={run.outcome} />
            {run.exception_count > 0 && <Badge tone="red">{run.exception_count} {run.exception_count === 1 ? "exception" : "exceptions"}</Badge>}
          </span>
        }
        description={`${run.invoice_class ? INVOICE_CLASSES[run.invoice_class] + " invoice" : "Invoice"} received ${dateTime(run.started_at)}${run.erp_doc_ref ? ` · ERP document ${run.erp_doc_ref}` : ""}${requested.run_id !== run.run_id ? ` · showing the parent workflow of sub-agent run ${requested.run_id.slice(0, 16)}…` : ""}`}
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card
          title="Evidence chain"
          subtitle="Agent actions (from runtime traces) next to independent system-of-record evidence. Expand any step to see the exact canonical event the collector sent."
          actions={
            <div className="hidden shrink-0 items-center gap-3 whitespace-nowrap text-[11px] text-slate-500 md:flex">
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-indigo-400" />Agent</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-violet-400" />System of record</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-400" />Person</span>
            </div>
          }
        >
          <Timeline steps={steps} names={names} payloads={payloads} startedAt={run.started_at} agentNameFor={agentNameFor} />
        </Card>

        <div className="min-w-0 space-y-4">
          {exceptions.length > 0 && (
            <Card title="Exceptions" pad={false}>
              <ul className="divide-y divide-slate-100">
                {exceptions.map((e) => (
                  <li key={e.exception_key}>
                    <Link href={`/exceptions/${encodeURIComponent(e.exception_key)}`} className="block px-4 py-3 hover:bg-slate-50">
                      <div className="flex items-center gap-2">
                        <SeverityBadge severity={e.severity} />
                        <ExceptionTypeLabel type={e.type} />
                        <span className="ml-auto">
                          <ReviewBadge status={e.status} />
                        </span>
                      </div>
                      <div className="mt-1 text-[13px] font-medium text-slate-900">{e.title}</div>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card title="Outcome">
            <KV
              items={[
                ["Outcome", <OutcomeBadge key="o" outcome={run.outcome} />],
                ["Counts as completed", run.completed ? "Yes" : "No"],
                ["ERP document", run.erp_doc_ref ? <Mono key="d">{run.erp_doc_ref}</Mono> : "–"],
                ["Vendor", run.vendor_ref ?? "–"],
                ["Amount", eur(run.amount_eur)],
                ["Invoice key", run.invoice_key ? <Mono key="k" className="text-[11px]">{run.invoice_key}</Mono> : "–"],
                ["Cycle time", duration(run.cycle_minutes)],
                ["Human touch", run.human_takeover ? "Takeover" : run.policy_approval ? "Policy approval" : "None"],
              ]}
            />
          </Card>

          <Card title="Identities">
            <KV
              items={[
                ["On behalf of", names.identity(run.initiating_user)],
                ["Acted as", names.identity(run.effective_identity)],
                [
                  "Identity type",
                  run.identity_type === "delegated_user" ? (
                    <Badge key="i" tone="amber" title="Writes look like this person's own in the ERP and workbook">
                      Delegated human identity
                    </Badge>
                  ) : (
                    <Badge key="i" tone="green">
                      Agent service identity
                    </Badge>
                  ),
                ],
                ["Platform", agents.find((a) => a.agent_id === run.agent_id)?.platform_label ?? run.platform ?? "–"],
              ]}
            />
          </Card>

          <Card title="Cost">
            <KV
              items={[
                ["Metered", eur(run.cost_metered, 3)],
                ["Allocated platform fee", eur(run.cost_allocated, 3)],
                ["Delegated sub-agents", children.length ? `${eur(childCost, 3)} (${children.length} run${children.length > 1 ? "s" : ""})` : "–"],
                ["Workflow total", <span key="t" className={run.workflow_cost > 2.5 ? "font-semibold text-rose-600" : "font-semibold"}>{eur(run.workflow_cost, 3)}</span>],
                ["Model calls", String(run.model_calls + children.reduce((s, r) => s + r.model_calls, 0))],
              ]}
            />
          </Card>

          <Card title="Evidence quality">
            <KV
              items={[
                ["Claimed writes confirmed", `${run.writes_confirmed} of ${run.writes_claimed} (${pct(run.coverage)})`],
                ["Weakest link", <ConfidenceBadge key="c" label={run.confidence_label} value={run.confidence} />],
                ["Mandate checks", run.mandate_fails ? <span key="m" className="font-medium text-rose-600">{run.mandate_fails} failed{run.mandate_warns ? `, ${run.mandate_warns} warnings` : ""}</span> : run.mandate_warns ? `${run.mandate_warns} warnings` : "All passed"],
              ]}
            />
          </Card>

          <Card title={<span className="flex items-center gap-1.5"><Lock className="h-3.5 w-3.5 text-slate-400" /> Provenance and minimisation</span>}>
            <div className="space-y-3 text-[12px]">
              <div>
                <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-slate-400">Sources in this workflow</div>
                <div className="flex flex-wrap gap-1">
                  {[...sources.entries()].map(([s, n]) => (
                    <Badge key={s} tone="slate">
                      {SOURCE_SHORT[s] ?? s} · {n}
                    </Badge>
                  ))}
                </div>
              </div>
              {[...redactions.entries()].map(([action, fields]) => (
                <div key={action}>
                  <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-slate-400">Fields {action} by the collector</div>
                  <div className="flex flex-wrap gap-1">
                    {[...fields].map((f) => (
                      <Mono key={f} className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px]">
                        {f}
                      </Mono>
                    ))}
                  </div>
                </div>
              ))}
              <div className="text-slate-500">
                Collected by <Mono>{provenance?.collector_id ?? "–"}</Mono> inside the customer network. No email bodies, IBANs, supplier invoice numbers or cell values were sent.
              </div>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
