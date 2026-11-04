import clsx from "clsx";
import { Bot, Database, ShieldAlert, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import { EvidenceChainMock, LedgerMock, LifecycleMock, MandateMock, ScorecardMock } from "@/components/mocks";
import { ACCENT_BG, ACCENT_TEXT } from "@/components/ui";
import type { Actor, EvidenceStatus, Visual } from "@/content/solutions";

/** Coded product visuals for solution pages. All content is illustrative; the footer note says so. */

function Frame({ title, meta, children, note, className }: { title: ReactNode; meta?: ReactNode; children: ReactNode; note: string; className?: string }) {
  return (
    <div className={clsx("overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_50px_-28px_rgba(11,15,26,0.35)]", className)}>
      <div className="flex items-center justify-between gap-3 border-b border-line bg-paper/60 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex gap-1" aria-hidden="true">
            <span className="h-2 w-2 rounded-full bg-line-2" />
            <span className="h-2 w-2 rounded-full bg-line-2" />
            <span className="h-2 w-2 rounded-full bg-line-2" />
          </span>
          <span className="ml-1 text-[12.5px] font-semibold text-ink">{title}</span>
        </div>
        {meta && <span className="truncate font-mono text-[10.5px] uppercase tracking-[0.1em] text-subtle">{meta}</span>}
      </div>
      <div className="p-4">{children}</div>
      <div className="border-t border-line px-4 py-2 font-mono text-[9.5px] uppercase tracking-[0.14em] text-subtle">{note}</div>
    </div>
  );
}

const STATUS: Record<EvidenceStatus, { label: string; tag: string; row: string; text: string }> = {
  confirmed: { label: "Confirmed", tag: "bg-scorecard-soft text-scorecard", row: "border-scorecard/20 bg-scorecard-soft/40", text: "text-ink" },
  contradicted: { label: "Contradicted", tag: "bg-lifecycle-soft text-lifecycle", row: "border-lifecycle/25 bg-lifecycle-soft/40", text: "text-lifecycle" },
  unconfirmed: { label: "Unconfirmed", tag: "bg-ledger-soft text-ledger", row: "border-ledger/25 bg-ledger-soft/40", text: "text-ledger" },
  breach: { label: "Out of mandate", tag: "bg-lifecycle-soft text-lifecycle", row: "border-lifecycle/25 bg-lifecycle-soft/40", text: "text-lifecycle" },
  flagged: { label: "Flagged", tag: "bg-ledger-soft text-ledger", row: "border-ledger/25 bg-ledger-soft/40", text: "text-ledger" },
};

const ACTOR: Record<Actor, { icon: ReactNode; claimLabel: string }> = {
  agent: { icon: <Bot className="h-3.5 w-3.5 text-mandate" />, claimLabel: "Agent reported" },
  person: { icon: <UserRound className="h-3.5 w-3.5 text-ledger" />, claimLabel: "Person recorded" },
  system: { icon: <Database className="h-3.5 w-3.5 text-scorecard" />, claimLabel: "Source event" },
};

function RunMock({ visual, className }: { visual: Extract<Visual, { kind: "run" }>; className?: string }) {
  return (
    <Frame title={visual.title} meta={visual.meta} note="Illustrative · example run, simulated data" className={className}>
      <div className="space-y-2.5">
        {visual.rows.map((r) => {
          const s = STATUS[r.status];
          return (
            <div key={r.action} className={clsx("rounded-xl border px-3 py-2.5", s.row)}>
              <div className="flex items-center gap-2 text-[12.5px] font-semibold text-ink">
                {ACTOR[r.actor].icon} {r.action}
              </div>
              <div className="mt-2 grid grid-cols-[1fr_auto_1.6fr] items-start gap-2 text-[11.5px]">
                <div>
                  <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-subtle">{ACTOR[r.actor].claimLabel}</div>
                  <div className={clsx("mt-0.5 font-semibold", s.text)}>{r.claim}</div>
                </div>
                <div className="pt-3 text-subtle" aria-hidden="true">
                  →
                </div>
                <div>
                  <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-subtle">{r.source} says</div>
                  <div className="mt-0.5 font-semibold text-ink">{r.record}</div>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className={clsx("inline-flex items-center rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold", s.tag)}>{s.label}</span>
                <span className="text-[10.5px] text-subtle">Linked by {r.link}</span>
              </div>
            </div>
          );
        })}
        <div className="flex items-start gap-2 rounded-xl border border-lifecycle/30 bg-white px-3 py-2.5">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-lifecycle" />
          <div>
            <div className="text-[12px] font-semibold text-ink">{visual.alert.title}</div>
            <div className="text-[11px] text-muted">{visual.alert.detail}</div>
          </div>
        </div>
      </div>
    </Frame>
  );
}

function PanelMock({ visual, className }: { visual: Extract<Visual, { kind: "panel" }>; className?: string }) {
  return (
    <Frame title={visual.title} meta={visual.meta} note={visual.note ?? "Illustrative"} className={className}>
      <div className="space-y-3">
        {visual.groups.map((g) => (
          <div key={g.heading} className="rounded-xl border border-line">
            <div className="flex items-center gap-2 border-b border-line px-3 py-2">
              <span className={clsx("h-1.5 w-1.5 rounded-full", ACCENT_BG[g.accent])} />
              <span className={clsx("font-mono text-[10px] font-medium uppercase tracking-[0.16em]", ACCENT_TEXT[g.accent])}>{g.heading}</span>
            </div>
            <ul className="divide-y divide-line">
              {g.items.map((it) => (
                <li key={it.label} className="flex items-center justify-between gap-3 px-3 py-2 text-[12px]">
                  <span className={clsx("font-medium text-ink", !it.value && g.accent === "lifecycle" && "text-muted line-through decoration-lifecycle/50")}>{it.label}</span>
                  {it.value && <span className="truncate font-mono text-[10.5px] text-mandate">{it.value}</span>}
                </li>
              ))}
            </ul>
          </div>
        ))}
        {visual.footer && <div className="rounded-lg bg-paper-2 px-3 py-2 text-[11.5px] leading-relaxed text-ink-2">{visual.footer}</div>}
      </div>
    </Frame>
  );
}

export function SolutionVisual({ visual, className }: { visual: Visual; className?: string }) {
  if (visual.kind === "run") return <RunMock visual={visual} className={className} />;
  if (visual.kind === "panel") return <PanelMock visual={visual} className={className} />;
  switch (visual.mock) {
    case "evidence-chain":
      return <EvidenceChainMock className={className} />;
    case "scorecard":
      return <ScorecardMock className={className} />;
    case "mandate":
      return <MandateMock className={className} />;
    case "ledger":
      return <LedgerMock className={className} />;
    case "lifecycle":
      return <LifecycleMock className={className} />;
  }
}
