import clsx from "clsx";
import { Bot, Database, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import type { Actor, WorkflowStep } from "@/content/solutions";

const ACTOR: Record<Actor, { label: string; icon: ReactNode; text: string; node: string; dot: string }> = {
  agent: { label: "Agent action", icon: <Bot className="h-3.5 w-3.5" />, text: "text-mandate", node: "border-mandate/40 bg-mandate-soft text-mandate", dot: "bg-mandate" },
  person: { label: "Person", icon: <UserRound className="h-3.5 w-3.5" />, text: "text-ledger", node: "border-ledger/40 bg-ledger-soft text-ledger", dot: "bg-ledger" },
  system: { label: "System event", icon: <Database className="h-3.5 w-3.5" />, text: "text-scorecard", node: "border-scorecard/40 bg-scorecard-soft text-scorecard", dot: "bg-scorecard" },
};

const LG_COLS: Record<number, string> = { 3: "lg:grid-cols-3", 4: "lg:grid-cols-4", 5: "lg:grid-cols-5", 6: "lg:grid-cols-6" };

const LINKS = [
  ["Direct reference", "95%"],
  ["Business key", "85%"],
  ["Time window", "70%"],
];

/** A workflow across systems: who acts at each step, and which system of record vouches for it. */
export function WorkflowDiagram({ steps, note }: { steps: WorkflowStep[]; note?: string }) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2" aria-hidden="true">
        {(Object.keys(ACTOR) as Actor[]).map((a) => (
          <span key={a} className="flex items-center gap-2 text-[12.5px] text-muted">
            <span className={clsx("h-2 w-2 rounded-full", ACTOR[a].dot)} />
            {ACTOR[a].label}
          </span>
        ))}
      </div>

      <ol className={clsx("mt-8 grid gap-4 sm:grid-cols-2 lg:gap-0", LG_COLS[steps.length] ?? "lg:grid-cols-6")}>
        {steps.map((s, i) => {
          const a = ACTOR[s.actor];
          const last = i === steps.length - 1;
          return (
            <li key={s.title} className="flex flex-col lg:pr-3">
              <div className="flex items-center">
                <span className={clsx("grid h-9 w-9 shrink-0 place-items-center rounded-full border font-mono text-[11px] font-semibold", a.node)}>{String(i + 1).padStart(2, "0")}</span>
                {!last && (
                  <span className="ml-3 hidden flex-1 items-center lg:flex" aria-hidden="true">
                    <span className="h-px flex-1 bg-line-2" />
                    <span className="-ml-1 h-0 w-0 border-y-[4px] border-l-[6px] border-y-transparent border-l-line-2" />
                  </span>
                )}
              </div>
              <div className="mt-4 flex flex-1 flex-col rounded-2xl border border-line bg-paper p-4">
                <div className={clsx("flex items-start gap-1.5 font-mono text-[10px] font-medium uppercase leading-snug tracking-[0.12em]", a.text)}>
                  <span className="shrink-0">{a.icon}</span>
                  <span>{s.actorLabel}</span>
                </div>
                <div className="mb-3 mt-2 text-[16px] font-semibold leading-snug tracking-[-0.01em] text-ink">{s.title}</div>
                <div className="mt-auto border-t border-line pt-3">
                  <div className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-subtle">Recorded in</div>
                  <div className="mt-0.5 text-[13px] font-medium text-ink-2">{s.recordedIn}</div>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{s.evidence}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-line bg-paper px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <p className="max-w-xl text-[14px] leading-relaxed text-ink-2">
          {note ?? "Every step is linked to the run with an explicit method and confidence. Uncertainty is shown, never hidden."}
        </p>
        <dl className="flex flex-wrap gap-2">
          {LINKS.map(([k, v]) => (
            <div key={k} className="flex items-baseline gap-2 rounded-lg border border-line bg-white px-3 py-1.5">
              <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-subtle">{k}</dt>
              <dd className="text-[13px] font-semibold text-ink">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
