import clsx from "clsx";
import { Bot, Database, KeyRound, LockKeyhole, UserRound, UsersRound } from "lucide-react";
import type { ReactNode } from "react";
import { ThetaMark } from "@/components/logo";

const SOURCES: { icon: ReactNode; title: string; items: string[] }[] = [
  { icon: <Bot className="h-3.5 w-3.5" />, title: "Agent runtimes", items: ["OpenTelemetry GenAI spans", "Vendor platform exports", "Coding agent telemetry"] },
  { icon: <Database className="h-3.5 w-3.5" />, title: "Systems of record", items: ["ERP change documents", "CRM and HRIS audit trails", "Mailbox and workbook logs", "Approvals and payments"] },
  { icon: <UsersRound className="h-3.5 w-3.5" />, title: "Directory", items: ["People", "Service principals", "Technical accounts"] },
];

const STAGES = ["Adapters", "Normalize", "Resolve identity", "Minimize", "Validate", "DLP scan", "Outbox"];

const OUTPUTS = [
  { label: "Ledger", dot: "bg-ledger" },
  { label: "Scorecards", dot: "bg-scorecard" },
  { label: "Exceptions", dot: "bg-lifecycle" },
  { label: "Audit log", dot: "bg-mandate" },
];

function DownTick({ dark = false }: { dark?: boolean }) {
  return (
    <div className="flex justify-center py-1.5" aria-hidden="true">
      <svg viewBox="0 0 10 22" className="h-[22px] w-2.5">
        <line x1="5" y1="0" x2="5" y2="16" stroke={dark ? "rgb(255 255 255 / 0.28)" : "#c9ccc4"} strokeWidth="1.5" />
        <path d="M1.5 14 L5 20 L8.5 14" fill="none" stroke={dark ? "rgb(255 255 255 / 0.45)" : "#8a93a3"} strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

function PlaneBox({ title, sub, highlight = false }: { title: string; sub: string; highlight?: boolean }) {
  return (
    <div className={clsx("rounded-xl border px-3.5 py-2.5", highlight ? "border-[#a99ffb]/50 bg-[#a99ffb]/10" : "border-white/15 bg-white/[0.05]")}>
      <div className="text-[13.5px] font-semibold">{title}</div>
      <div className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-white/55">{sub}</div>
    </div>
  );
}

/** Two-plane architecture: customer-side collector → canonical events → SaaS control plane. */
export function TwoPlaneDiagram() {
  return (
    <figure className="relative" aria-label="Architecture: a read-only collector inside your network sends minimized canonical events to the ThetaLayer control plane">
      <div className="grid items-stretch lg:grid-cols-[minmax(0,1.3fr)_132px_minmax(0,1fr)]">
        {/* Customer network */}
        <div className="relative rounded-2xl border-[1.5px] border-dashed border-ink/25 bg-paper p-4 pt-8 sm:p-6 sm:pt-9">
          <div className="absolute -top-[11px] left-5 flex items-center gap-2 bg-white px-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-ink-2">
            <span className="h-1.5 w-1.5 rounded-full bg-ink" />
            Your network · read-only
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {SOURCES.map((s) => (
              <div key={s.title} className="rounded-xl border border-line bg-white p-3">
                <div className="flex items-center gap-2 text-[12.5px] font-semibold text-ink">
                  <span className="grid h-6 w-6 place-items-center rounded-md bg-paper-2 text-muted">{s.icon}</span>
                  {s.title}
                </div>
                <ul className="mt-2 space-y-1">
                  {s.items.map((it) => (
                    <li key={it} className="text-[11.5px] leading-snug text-muted">
                      {it}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <DownTick />

          <div className="rounded-xl border border-theta/30 bg-white p-4 shadow-[0_12px_30px_-22px_rgba(91,76,240,0.6)]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="text-[15px] font-semibold text-ink">ThetaLayer collector</div>
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-theta">Runs in your environment</div>
            </div>
            <ol className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-2">
              {STAGES.map((st, i) => (
                <li key={st} className="flex items-center gap-1.5">
                  <span className="rounded-md border border-line bg-paper px-2 py-1 font-mono text-[10.5px] text-ink-2">{st}</span>
                  {i < STAGES.length - 1 && <span className="text-[11px] text-subtle">→</span>}
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-paper-2 px-3.5 py-2.5 text-[12px] leading-snug text-ink-2">
            <LockKeyhole className="mt-px h-3.5 w-3.5 shrink-0 text-ink" />
            <span>
              <span className="font-semibold text-ink">Stays here:</span> raw records, credentials, the hash salt and the identity map.
            </span>
          </div>
        </div>

        {/* Trust boundary */}
        <div className="flex items-center justify-center gap-4 py-5 lg:flex-col lg:gap-3 lg:px-2 lg:py-0">
          <svg viewBox="0 0 12 64" className="h-16 w-3 lg:hidden" aria-hidden="true">
            <line x1="6" y1="0" x2="6" y2="56" stroke="#c9ccc4" strokeWidth="2" />
            <line x1="6" y1="0" x2="6" y2="56" stroke="#5b4cf0" strokeWidth="2" className="animate-flow" />
            <path d="M1.5 54 L6 62 L10.5 54" fill="none" stroke="#5b4cf0" strokeWidth="2" strokeLinejoin="round" />
          </svg>
          <div className="font-mono text-[10px] uppercase leading-relaxed tracking-[0.14em] text-subtle lg:text-center">
            <div className="font-medium text-ink">Canonical events</div>
            <div>Schema v1.0</div>
            <div>TLS · bearer token</div>
            <div>Idempotent batches</div>
          </div>
          <svg viewBox="0 0 116 12" className="hidden h-3 w-[116px] lg:block" aria-hidden="true">
            <line x1="0" y1="6" x2="108" y2="6" stroke="#c9ccc4" strokeWidth="2" />
            <line x1="0" y1="6" x2="108" y2="6" stroke="#5b4cf0" strokeWidth="2" className="animate-flow" />
            <path d="M106 1.5 L114 6 L106 10.5" fill="none" stroke="#5b4cf0" strokeWidth="2" strokeLinejoin="round" />
          </svg>
          <div className="hidden items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-subtle lg:flex">
            <KeyRound className="h-3 w-3" /> Trust boundary
          </div>
        </div>

        {/* Control plane */}
        <div className="relative overflow-hidden rounded-2xl bg-ink p-4 text-white shadow-[0_30px_60px_-30px_rgba(11,15,26,0.6)] sm:p-6">
          <div className="bg-grid-dark pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
          <div className="relative">
            <div className="flex items-center gap-3">
              <ThetaMark className="h-8 w-8" tone="light" />
              <div>
                <div className="text-[15px] font-semibold tracking-[-0.01em]">ThetaLayer control plane</div>
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">EU-hosted · Frankfurt by default</div>
              </div>
            </div>
            <div className="mt-5">
              <PlaneBox title="Ingestion API" sub="Schema · tenant · collector checks" />
              <DownTick dark />
              <PlaneBox title="Evidence store" sub="Append-only · deterministic IDs" />
              <DownTick dark />
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                <PlaneBox title="Reconciliation engine" sub="Runs · evidence links · mandate checks" highlight />
                <div className="rounded-lg border border-dashed border-white/25 px-2.5 py-2 text-center font-mono text-[9.5px] uppercase leading-tight tracking-[0.12em] text-white/70">
                  Versioned
                  <br />
                  mandates
                </div>
              </div>
              <DownTick dark />
              <div className="grid grid-cols-2 gap-2">
                {OUTPUTS.map((o) => (
                  <div key={o.label} className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2">
                    <span className={clsx("h-2 w-2 rounded-full", o.dot)} />
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-white/85">{o.label}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-2 border-t border-white/10 pt-3 text-[12px] text-white/65">
                <UserRound className="h-3.5 w-3.5 shrink-0" />
                Owners and reviewers decide; every decision is recorded.
              </div>
            </div>
          </div>
        </div>
      </div>
    </figure>
  );
}
