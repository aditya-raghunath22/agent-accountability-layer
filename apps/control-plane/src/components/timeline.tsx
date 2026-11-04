import clsx from "clsx";
import { Bot, CircleDollarSign, Cpu, Database, Flag, GitBranch, Mail, Play, ShieldAlert, ShieldCheck, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import { EvidenceBadge } from "./badges";
import { Badge, Mono } from "./ui";
import { deltaLabel, eur, timeOnly, shortDate } from "@/lib/format";
import { LINK_METHODS, SOURCE_SHORT } from "@/lib/labels";
import type { StepRow } from "@/lib/queries";

type Names = { identity: (id: string | null | undefined) => string; agent: (id: string) => string };

const ICONS: Record<string, { icon: typeof Bot; cls: string }> = {
  trigger: { icon: Mail, cls: "bg-violet-50 text-violet-600 ring-violet-200" },
  run_start: { icon: Play, cls: "bg-indigo-50 text-indigo-600 ring-indigo-200" },
  run_end: { icon: Flag, cls: "bg-slate-50 text-slate-500 ring-slate-200" },
  model_call: { icon: Cpu, cls: "bg-white text-slate-400 ring-slate-200" },
  tool_call: { icon: Bot, cls: "bg-indigo-50 text-indigo-600 ring-indigo-200" },
  delegation: { icon: GitBranch, cls: "bg-violet-50 text-violet-600 ring-violet-200" },
  approval_decided: { icon: UserRound, cls: "bg-amber-50 text-amber-700 ring-amber-200" },
  human_action: { icon: UserRound, cls: "bg-amber-50 text-amber-700 ring-amber-200" },
  outcome: { icon: CircleDollarSign, cls: "bg-emerald-50 text-emerald-600 ring-emerald-200" },
};

type MandateResult = { rule: string; result: string; detail: string };

function MandateChips({ checks }: { checks: MandateResult[] }) {
  if (!checks?.length) return null;
  const bad = checks.filter((c) => c.result !== "pass");
  const passed = checks.length - bad.length;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      {bad.map((c, i) => (
        <span
          key={i}
          className={clsx(
            "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset",
            c.result === "fail" ? "bg-rose-50 text-rose-700 ring-rose-600/20" : "bg-amber-50 text-amber-800 ring-amber-600/20",
          )}
        >
          <ShieldAlert className="h-3 w-3" />
          {c.detail}
        </span>
      ))}
      {passed > 0 && (
        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700" title={checks.filter((c) => c.result === "pass").map((c) => c.detail).join("\n")}>
          <ShieldCheck className="h-3 w-3" /> {passed} mandate {passed === 1 ? "check" : "checks"} passed
        </span>
      )}
    </div>
  );
}

function JsonBlock({ label, value }: { label: string; value: unknown }) {
  return (
    <div>
      <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-slate-400">{label}</div>
      <pre className="max-h-80 overflow-auto rounded-lg bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-200">{JSON.stringify(value, null, 2)}</pre>
    </div>
  );
}

function EvidenceStrip({ s, names }: { s: StepRow; names: Names }) {
  const ev = s.details.evidence as { operation?: string; objectRef?: string; actor?: string; actorType?: string; channel?: string; tcode?: string } | null;
  const write = s.operation_class === "write" || s.operation_class === "send";
  if (!write) return null;
  const method = s.link_method ? LINK_METHODS[s.link_method] : null;
  const windowCandidates = s.details.windowCandidates as number | null;
  return (
    <div
      className={clsx(
        "mt-2 grid gap-2 rounded-lg border px-3 py-2 text-[12px] md:grid-cols-[1fr_auto_1fr]",
        s.evidence_status === "confirmed" ? "border-emerald-100 bg-emerald-50/40" : s.evidence_status === "consistent_failure" ? "border-slate-100 bg-slate-50" : "border-rose-200 bg-rose-50/50",
      )}
    >
      <div>
        <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">Agent reported</div>
        <div className="mt-0.5 text-slate-700">
          <span className={clsx("font-medium", s.claimed_result === "success" ? "text-slate-900" : "text-rose-700")}>{s.claimed_result}</span>
          {s.object_label && <Mono className="ml-1.5">{s.object_label}</Mono>}
        </div>
      </div>
      <div className="hidden items-center text-slate-300 md:flex">→</div>
      <div>
        <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-wider text-slate-400">
          {s.evidence_source ? SOURCE_SHORT[s.evidence_source] : "System of record"} says
        </div>
        {ev ? (
          <div className="mt-0.5 text-slate-700">
            <span className="font-medium text-slate-900">{ev.operation?.replace(/_/g, " ")}</span>
            {ev.objectRef && <Mono className="ml-1.5">{ev.objectRef}</Mono>}
            <span className="text-slate-500">
              {" "}
              by {names.identity(ev.actor)}
              {ev.channel ? ` · ${ev.channel}` : ""}
              {ev.tcode ? ` · ${ev.tcode}` : ""}
              {s.evidence_at ? ` · ${deltaLabel(new Date(s.at).getTime(), new Date(s.evidence_at).getTime())}` : ""}
            </span>
          </div>
        ) : (
          <div className="mt-0.5 font-medium text-rose-700">{s.evidence_status === "consistent_failure" ? "No change recorded" : "No matching record found"}</div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 md:col-span-3">
        <EvidenceBadge status={s.evidence_status} />
        {method && (
          <span className="text-[11px] text-slate-500" title={method.help}>
            Linked by <span className="font-medium text-slate-700">{method.label.toLowerCase()}</span>
            {s.link_confidence != null && <> · {Math.round(s.link_confidence * 100)}% confidence</>}
            {s.details.identityAgrees === false && <> · identity differs</>}
          </span>
        )}
        {windowCandidates != null && windowCandidates > 1 && s.details.candidates === 1 && (
          <span className="text-[11px] text-amber-700" title="Number of same-operation records by the same identity within ±10 minutes">
            A time-window match alone would be ambiguous ({windowCandidates} candidates); the business key resolved it
          </span>
        )}
        {(s.details.candidates as number | null) != null && (s.details.candidates as number) > 1 && (
          <span className="text-[11px] font-medium text-rose-700">{String(s.details.candidates)} system records match this action; link is ambiguous</span>
        )}
      </div>
    </div>
  );
}

export function Timeline({ steps, names, payloads, startedAt, agentNameFor }: { steps: StepRow[]; names: Names; payloads: Map<string, Record<string, unknown>>; startedAt: Date; agentNameFor: (runId: string | null) => string }) {
  const t0 = new Date(startedAt).getTime();
  let lastRun: string | null = null;
  let lastDay = "";
  const out: ReactNode[] = [];

  for (const s of steps) {
    const at = new Date(s.at);
    const day = shortDate(at);
    if (day !== lastDay) {
      out.push(
        <div key={`day-${s.seq}`} className="relative py-1 pl-[104px]">
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">{day}</span>
        </div>,
      );
      lastDay = day;
    }
    if (s.depth > 0 && s.run_id !== lastRun && s.kind === "run_start") {
      out.push(
        <div key={`sub-${s.seq}`} className="ml-[104px] mt-1 flex items-center gap-1.5 pl-8 text-[11px] font-medium text-violet-700" style={{ marginLeft: 104 + (s.depth - 1) * 28 }}>
          <GitBranch className="h-3.5 w-3.5" /> {agentNameFor(s.run_id)} · delegated run
        </div>,
      );
    }
    lastRun = s.run_id;
    const ic = ICONS[s.kind] ?? ICONS.tool_call;
    const Icon = s.lane === "human" ? UserRound : s.lane === "record" && s.kind !== "outcome" && s.kind !== "trigger" ? Database : ic.icon;
    const compact = s.kind === "model_call";
    const payload = payloads.get(s.event_id);
    const evidencePayload = s.evidence_event_id && s.evidence_event_id !== s.event_id ? payloads.get(s.evidence_event_id) : undefined;
    const mandate = (s.details.mandate as MandateResult[] | undefined) ?? [];
    const hasFail = mandate.some((m) => m.result === "fail");

    out.push(
      <div key={s.seq} className="group relative flex gap-3">
        <div className="w-[92px] shrink-0 pt-2 text-right">
          <div className="font-mono text-[11px] text-slate-500">{timeOnly(at)}</div>
          <div className="font-mono text-[10px] text-slate-300">{deltaLabel(t0, at.getTime())}</div>
        </div>
        <div className="relative flex shrink-0 flex-col items-center" style={{ marginLeft: s.depth * 28 }}>
          <div className="absolute bottom-0 top-0 w-px bg-slate-200" />
          <div className={clsx("relative z-10 mt-1.5 grid place-items-center rounded-full ring-1", compact ? "h-5 w-5" : "h-7 w-7", ic.cls, s.lane === "human" && "bg-amber-50 text-amber-700 ring-amber-200", s.lane === "record" && s.kind !== "outcome" && s.kind !== "trigger" && "bg-violet-50 text-violet-600 ring-violet-200")}>
            <Icon className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} strokeWidth={2} />
          </div>
        </div>
        <div className={clsx("min-w-0 flex-1", compact ? "pb-1" : "pb-3")}>
          {compact ? (
            <details className="group/d">
              <summary className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-[12px] text-slate-500 hover:bg-slate-100/70">
                <span className="text-slate-700">{s.title}</span>
                <Mono className="text-[11px]">{s.object_label}</Mono>
                <span className="tabular-nums">
                  {Math.round(((s.details.inputTokens as number) ?? 0) / 100) / 10}k in · {Math.round(((s.details.outputTokens as number) ?? 0) / 100) / 10}k out
                </span>
                <span className="ml-auto font-medium tabular-nums text-slate-700">{eur(s.cost, 3)}</span>
              </summary>
              {payload && (
                <div className="mt-2 px-2">
                  <JsonBlock label="Canonical event as received" value={payload} />
                </div>
              )}
            </details>
          ) : (
            <div className={clsx("rounded-xl border bg-white px-3.5 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]", hasFail ? "border-rose-200" : "border-slate-200")}>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-[13px] font-medium text-slate-900">{s.title}</span>
                {s.kind !== "tool_call" && s.object_label && <Mono className="text-[11px]">{s.object_label}</Mono>}
                {s.lane !== "agent" && s.evidence_status === "record" && <Badge tone={s.lane === "human" ? "amber" : "violet"}>{SOURCE_SHORT[s.source_system]}</Badge>}
                {s.lane === "agent" && s.tool_id && <Mono className="text-[11px] text-slate-400">{s.tool_id}</Mono>}
                <span className="ml-auto flex items-center gap-2 text-[11px] text-slate-500">
                  {s.identity && <span title={s.identity_type ?? undefined}>{names.identity(s.identity)}{s.identity_type === "delegated_user" ? " (delegated)" : ""}</span>}
                  {s.cost != null && s.cost > 0 && <span className="font-medium text-slate-700">{eur(s.cost, 3)}</span>}
                </span>
              </div>
              {s.kind === "run_start" && (
                <div className="mt-1 text-[12px] text-slate-500">
                  {agentNameFor(s.run_id)} v{String(s.details.agentVersion ?? "")} · on behalf of {names.identity(s.details.initiatingUser as string)} · trigger {String(s.details.trigger ?? "–")}
                </div>
              )}
              {s.kind === "approval_decided" && (
                <div className="mt-1 text-[12px] text-slate-500">
                  {String(s.details.approvalType ?? "").replace(/_/g, " ")} · decision <span className="font-medium text-slate-700">{String(s.details.decision ?? "–")}</span> by {names.identity((s.details.approver as string) ?? s.identity)}
                </div>
              )}
              {s.kind === "outcome" && (
                <div className="mt-1 text-[12px] text-slate-500">
                  Paid on {String(s.details.paidOn ?? "–")} · payment document <Mono>{String(s.details.paymentDoc ?? "–")}</Mono>
                </div>
              )}
              {s.kind === "human_action" && (
                <div className="mt-1 text-[12px] text-slate-500">
                  {String(s.details.operation ?? "").replace(/_/g, " ")} · {String(s.details.channel ?? "")} {s.details.tcode ? `· ${s.details.tcode}` : ""} · linked by {s.link_method === "direct_ref" ? "ERP document number" : "invoice key"}
                </div>
              )}
              {s.kind === "run_end" && s.details.credits != null && <div className="mt-1 text-[12px] text-slate-500">{String(s.details.credits)} platform credits consumed</div>}
              {(s.kind === "tool_call" || s.kind === "delegation") && <EvidenceStrip s={s} names={names} />}
              <MandateChips checks={mandate} />
              {payload && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-[11px] font-medium text-slate-400 hover:text-slate-600">Show evidence envelopes</summary>
                  <div className="mt-2 grid gap-3 xl:grid-cols-2">
                    <JsonBlock label={`${SOURCE_SHORT[s.source_system]} · ${s.event_id}`} value={payload} />
                    {evidencePayload && <JsonBlock label={`${SOURCE_SHORT[s.evidence_source ?? ""] ?? "Evidence"} · ${s.evidence_event_id}`} value={evidencePayload} />}
                  </div>
                </details>
              )}
            </div>
          )}
        </div>
      </div>,
    );
  }
  return <div className="space-y-0">{out}</div>;
}
