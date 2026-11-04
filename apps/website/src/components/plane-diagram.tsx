import clsx from "clsx";
import { ThetaMark } from "./logo";

const AGENTS = [
  { label: "In-house agents", meta: "Orchestrators · OTel", shape: "square", color: "bg-[#f2a77d] border-[#c96d3d]" },
  { label: "Vendor agent platforms", meta: "Copilots · Agentforce", shape: "circle", color: "bg-[#a99ffb] border-[#6d5df5]" },
  { label: "Coding agents", meta: "Claude Code · Cursor", shape: "diamond", color: "bg-[#7fd1c4] border-[#0b8f80]" },
  { label: "Sub-agents", meta: "Delegated runs", shape: "triangle", color: "bg-[#f19bb3] border-[#c93a64]" },
];

const RECORDS = ["ERP", "CRM", "HRIS", "Email", "Spreadsheets", "Approvals"];

const PILLARS = [
  { label: "Mandate", dot: "bg-mandate" },
  { label: "Ledger", dot: "bg-ledger" },
  { label: "Scorecard", dot: "bg-scorecard" },
  { label: "Lifecycle", dot: "bg-lifecycle" },
];

function Shape({ shape, color }: { shape: string; color: string }) {
  if (shape === "circle") return <span className={clsx("h-3.5 w-3.5 shrink-0 rounded-full border-[1.5px]", color)} />;
  if (shape === "diamond") return <span className={clsx("h-3 w-3 shrink-0 rotate-45 border-[1.5px]", color)} />;
  if (shape === "triangle")
    return (
      <svg viewBox="0 0 14 14" className="h-3.5 w-3.5 shrink-0">
        <path d="M7 1.5 L12.8 12 H1.2 Z" fill="#f19bb3" stroke="#c93a64" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    );
  return <span className={clsx("h-3.5 w-3.5 shrink-0 border-[1.5px]", color)} />;
}

function Connector({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 2 44" preserveAspectRatio="none" className={clsx("mx-auto h-11 w-[2px]", className)} aria-hidden="true">
      <line x1="1" y1="0" x2="1" y2="44" stroke="#c9ccc4" strokeWidth="2" />
      <line x1="1" y1="0" x2="1" y2="44" stroke="#5b4cf0" strokeWidth="2" className="animate-flow" />
    </svg>
  );
}

/** Hero diagram: agents (what they claim) → ThetaLayer plane → systems of record (what changed). */
export function PlaneDiagram() {
  return (
    <figure className="relative mx-auto w-full max-w-[1040px]" aria-label="ThetaLayer sits between AI agents and systems of record">
      <div className="mb-3 text-center font-mono text-[10.5px] uppercase tracking-[0.24em] text-subtle">Agents · what they claim</div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {AGENTS.map((a) => (
          <div key={a.label}>
            <div className="flex items-center gap-3 rounded-xl border border-line bg-white px-4 py-3 shadow-[0_1px_0_rgba(11,15,26,0.04)]">
              <Shape shape={a.shape} color={a.color} />
              <div className="min-w-0">
                <div className="truncate text-[14px] font-semibold text-ink">{a.label}</div>
                <div className="truncate font-mono text-[10.5px] uppercase tracking-[0.1em] text-subtle">{a.meta}</div>
              </div>
            </div>
            <Connector />
          </div>
        ))}
      </div>

      {/* The plane */}
      <div className="relative overflow-hidden rounded-2xl bg-ink px-5 py-5 text-white shadow-[0_30px_60px_-30px_rgba(11,15,26,0.6)] sm:px-7">
        <div className="bg-grid-dark pointer-events-none absolute inset-0 opacity-80" aria-hidden="true" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <ThetaMark className="h-9 w-9" tone="light" />
            <div>
              <div className="text-[16px] font-semibold tracking-[-0.01em]">ThetaLayer</div>
              <div className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-white/55">Accountability plane</div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:min-w-[460px]">
            {PILLARS.map((p) => (
              <div key={p.label} className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2">
                <span className={clsx("h-2 w-2 shrink-0 rounded-full", p.dot)} />
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/85">{p.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 md:grid-cols-6">
        {RECORDS.map((r) => (
          <div key={r}>
            <Connector />
            <div className="rounded-xl border border-dashed border-line-2 bg-paper px-3 py-2.5 text-center">
              <div className="text-[13.5px] font-semibold text-ink">{r}</div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 text-center font-mono text-[10.5px] uppercase tracking-[0.24em] text-subtle">Systems of record · what changed</div>
      <figcaption className="mt-8 text-center text-[15px] italic text-muted">(Every action claimed. Every change evidenced. Every euro attributed.)</figcaption>
    </figure>
  );
}
