import { ArrowUpRight, ChevronLeft, Lightbulb } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { reviewException } from "@/app/actions";
import { ExceptionTypeLabel, ReviewBadge, SeverityBadge } from "@/components/badges";
import { Timeline } from "@/components/timeline";
import { Callout, Card, KV, Mono, PageHeader } from "@/components/ui";
import { dateTime, eur } from "@/lib/format";
import { EXCEPTION_TYPES, identityLabel } from "@/lib/labels";
import { getAgents, getAuditTrail, getEventPayloads, getException, getPeople, getRun, getSteps, type StepRow } from "@/lib/queries";

export const dynamic = "force-dynamic";

const PLAYBOOK: Record<string, string> = {
  "mandate:approval_threshold":
    "Ask the Finance Controller whether the posting should be reversed or approved after the fact. Find the root cause (here, the agent misparsing German-formatted amounts) and pin or roll back the agent version. This is a good first candidate for an enforcing control at erp.post_invoice.",
  "mandate:sensitive_field":
    "Hold payments to this vendor. Verify the new bank account by calling the vendor on a number from the vendor master, not from the invoice. Check whether the same account appears on other vendors.",
  "mandate:tool_allowlist": "Confirm with the agent owner whether the tool should be added to the mandate, or the agent changed.",
  duplicate_posting: "Reverse the duplicate document and recover the overpayment (credit note or payment recall). Make the agent's posting idempotent: retry only after checking the ERP for an existing document.",
  bank_account_reuse: "Treat as potential invoice-redirection fraud. Freeze payments to all affected vendors and verify each bank account out of band.",
  unattributed_write: "Rotate the technical user's credentials. Restrict it to API (RFC) logon so dialog transactions are impossible, and review who had access to the password.",
  unconfirmed_write: "Check the ERP for the document. If it doesn't exist, the invoice wasn't processed even though the agent reported success. Re-queue it and investigate the tool's error handling.",
  contradicted_write: "The agent believed the action failed. Check for retries that might have created duplicates, and fix how the tool reports timeouts.",
  spend_cap_run: "Inspect the run's model calls for retry loops. If a new agent version caused it, compare cost per completed invoice by version on the scorecard.",
  spend_cap_month: "Decide whether to raise the cap, fix the cause, or route some volume to a cheaper agent. An enforcing control would have stopped these runs at the cap.",
  delegated_identity: "Provision a dedicated service identity for the agent so its actions can be told apart from the person's in the ERP and workbook.",
  low_confidence_link: "Open the run and check that the linked record is the right one. Confirm the link or dismiss it.",
};

function playbookFor(key: string, type: string) {
  const prefix = key.split(":").slice(0, 2).join(":");
  return PLAYBOOK[prefix] ?? PLAYBOOK[type] ?? null;
}

function renderValue(v: unknown) {
  if (v == null) return "–";
  if (Array.isArray(v)) return <Mono>{v.join(", ")}</Mono>;
  if (typeof v === "number") return String(v);
  if (typeof v === "string" && /^(evt_|run_|vps_|DE01-|NL01-|inv_|iban_|V\d)/.test(v)) return <Mono>{v}</Mono>;
  return String(v);
}

const EVIDENCE_LABELS: Record<string, string> = {
  rule: "Mandate rule",
  toolEvent: "Agent action (event)",
  evidenceEvent: "System-of-record event",
  invoiceKey: "Invoice key",
  vendorRef: "Vendor",
  amountEur: "Amount",
  exposureEur: "Amount paid twice",
  docRefs: "ERP documents",
  paidDocs: "Paid documents",
  newValueHash: "New bank account (hashed)",
  oldValueHash: "Previous bank account (hashed)",
  ibanHash: "Bank account (hashed)",
  vendors: "Vendors",
  mandateVersion: "Mandate version",
  externalRef: "Reference returned by agent",
  objectRef: "Record",
  channel: "Channel",
  tcode: "ERP transaction",
  cost: "Run cost (€)",
  modelCalls: "Model calls",
  agentVersion: "Agent version",
  cap: "Cap (€)",
  month: "Month",
  runsAfterCap: "Runs after cap",
  monthTotal: "Month total (€)",
  spentAtCross: "Spend when cap was hit (€)",
  warnCount: "Writes under delegated identity",
  identity: "Identity",
  method: "Link method",
  confidence: "Confidence",
  candidates: "Candidate records",
  tool: "Tool",
  evidenceEvents: "Evidence events",
};

export default async function ExceptionPage({ params }: PageProps<"/exceptions/[key]">) {
  const { key: rawKey } = await params;
  const key = decodeURIComponent(rawKey);
  const e = await getException(key);
  if (!e) notFound();

  const [agents, people, trail] = await Promise.all([getAgents(), getPeople(), getAuditTrail(key, 20)]);
  const agentNames = new Map(agents.map((a) => [a.agent_id, a.name]));
  const names = { identity: (x: string | null | undefined) => identityLabel(x, people, agentNames), agent: (x: string) => agentNames.get(x) ?? x };

  // Related evidence steps from the run timeline
  const run = e.run_id ? await getRun(e.run_id) : null;
  const evidenceIds = new Set(
    Object.values(e.evidence)
      .flatMap((v) => (Array.isArray(v) ? v : [v]))
      .filter((v): v is string => typeof v === "string" && v.startsWith("evt_")),
  );
  let related: StepRow[] = [];
  let payloads = new Map<string, Record<string, unknown>>();
  if (run) {
    const steps = await getSteps(run.root_run_id);
    related = steps.filter((s) => evidenceIds.has(s.event_id) || (s.evidence_event_id && evidenceIds.has(s.evidence_event_id)));
    if (!related.length && e.type === "spend_cap_run") related = steps.filter((s) => s.kind === "model_call" || s.kind === "run_end");
    if (!related.length) related = steps.filter((s) => s.kind !== "model_call").slice(0, 8);
    payloads = await getEventPayloads([...new Set(related.flatMap((s) => [s.event_id, s.evidence_event_id].filter(Boolean) as string[]))]);
  } else if (evidenceIds.size) {
    payloads = await getEventPayloads([...evidenceIds]);
  }
  const playbook = playbookFor(e.exception_key, e.type);

  return (
    <>
      <Link href="/exceptions" className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900">
        <ChevronLeft className="h-3.5 w-3.5" /> Exception queue
      </Link>
      <PageHeader
        eyebrow={
          <span className="flex items-center gap-2">
            <SeverityBadge severity={e.severity} />
            <ExceptionTypeLabel type={e.type} />· detected {dateTime(e.detected_at)}
          </span>
        }
        title={e.title}
        description={e.summary}
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-4">
          {playbook && (
            <Callout tone="blue" title="Suggested next step" icon={<Lightbulb className="h-4 w-4 text-sky-600" />}>
              {playbook}
            </Callout>
          )}
          <Card title="Evidence" subtitle={EXCEPTION_TYPES[e.type]?.help}>
            <KV
              items={[
                ["Agent", e.agent_id ? names.agent(e.agent_id) : "–"],
                ["Run", run ? <Link key="r" href={`/runs/${run.run_id}`} className="inline-flex items-center gap-1 font-mono text-[12px] text-indigo-600 hover:underline">{run.run_id.slice(0, 20)}… <ArrowUpRight className="h-3 w-3" /></Link> : "Not tied to a single run"],
                ...Object.entries(e.evidence).map(([k, v]) => [EVIDENCE_LABELS[k] ?? k, k === "amountEur" || k === "exposureEur" ? eur(v as number) : renderValue(v)] as [string, React.ReactNode]),
              ]}
            />
          </Card>

          {related.length > 0 && run && (
            <Card title="Relevant steps" subtitle="From the reconstructed workflow. Open the run to see the full chain.">
              <Timeline steps={related} names={names} payloads={payloads} startedAt={run.started_at} agentNameFor={() => names.agent(run.agent_id)} />
            </Card>
          )}
          {!run && payloads.size > 0 && (
            <Card title="System-of-record evidence" subtitle="Canonical events as received from the collector.">
              <div className="space-y-3">
                {[...payloads.entries()].map(([id, p]) => (
                  <pre key={id} className="max-h-96 overflow-auto rounded-lg bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-200">{JSON.stringify(p, null, 2)}</pre>
                ))}
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card title="Review" subtitle="Your decision is kept when evidence is reprocessed.">
            <div className="mb-3 flex items-center gap-2 text-[13px]">
              Status <ReviewBadge status={e.status} />
            </div>
            {e.reviewer && (
              <div className="mb-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                {e.reviewer} · {dateTime(e.reviewed_at)}
                {e.note && <div className="mt-1 text-slate-800">“{e.note}”</div>}
              </div>
            )}
            <form action={reviewException} className="space-y-3">
              <input type="hidden" name="key" value={e.exception_key} />
              <textarea
                name="note"
                rows={3}
                placeholder="Note for the audit trail (optional)"
                defaultValue=""
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[13px] outline-none ring-indigo-500/20 placeholder:text-slate-400 focus:border-indigo-300 focus:ring-4"
              />
              <div className="grid grid-cols-2 gap-2">
                <button name="status" value="confirmed" className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-rose-700">
                  Confirm issue
                </button>
                <button name="status" value="escalated" className="rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-amber-600">
                  Escalate to owner
                </button>
                <button name="status" value="dismissed" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                  Dismiss (expected)
                </button>
                <button name="status" value="open" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                  Reopen
                </button>
              </div>
            </form>
          </Card>

          <Card title="Audit trail" pad={false}>
            {trail.length === 0 ? (
              <div className="px-5 py-4 text-xs text-slate-500">No review actions yet.</div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {trail.map((t) => (
                  <li key={t.id} className="px-5 py-2.5 text-xs">
                    <div className="text-slate-900">
                      <span className="font-medium">{String(t.detail.from ?? "")}</span> → <span className="font-medium">{String(t.detail.to ?? "")}</span>
                    </div>
                    <div className="text-slate-500">
                      {t.actor} · {dateTime(t.at)}
                    </div>
                    {t.detail.note ? <div className="mt-0.5 text-slate-700">“{String(t.detail.note)}”</div> : null}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
