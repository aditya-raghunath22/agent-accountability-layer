import clsx from "clsx";
import { Bot, Database, ShieldAlert, ShieldCheck, UserRound } from "lucide-react";
import type { ReactNode } from "react";

/** Product UI mock-ups (coded, not screenshots). All numbers are illustrative demo data. */

function Frame({ title, meta, children, className, note = "Illustrative · demo environment, simulated data" }: { title: ReactNode; meta?: ReactNode; children: ReactNode; className?: string; note?: string | null }) {
  return (
    <div className={clsx("overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_50px_-28px_rgba(11,15,26,0.35)]", className)}>
      <div className="flex items-center justify-between gap-3 border-b border-line bg-paper/60 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex gap-1">
            <span className="h-2 w-2 rounded-full bg-line-2" />
            <span className="h-2 w-2 rounded-full bg-line-2" />
            <span className="h-2 w-2 rounded-full bg-line-2" />
          </span>
          <span className="ml-1 text-[12.5px] font-semibold text-ink">{title}</span>
        </div>
        {meta && <span className="truncate font-mono text-[10.5px] uppercase tracking-[0.1em] text-subtle">{meta}</span>}
      </div>
      <div className="p-4">{children}</div>
      {note && <div className="border-t border-line px-4 py-2 font-mono text-[9.5px] uppercase tracking-[0.14em] text-subtle">{note}</div>}
    </div>
  );
}

function Tag({ tone, children }: { tone: "green" | "red" | "amber" | "slate" | "violet"; children: ReactNode }) {
  const t = {
    green: "bg-scorecard-soft text-scorecard",
    red: "bg-lifecycle-soft text-lifecycle",
    amber: "bg-ledger-soft text-ledger",
    slate: "bg-paper-2 text-muted",
    violet: "bg-mandate-soft text-mandate",
  }[tone];
  return <span className={clsx("inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold", t)}>{children}</span>;
}

export function EvidenceChainMock({ className }: { className?: string }) {
  const rows = [
    { claim: "timeout", record: "invoice posted · NL01-5200004276", delta: "+2.4s", status: <Tag tone="red">Contradicted</Tag>, link: "business key · 50%", warn: true },
    { claim: "success", record: "invoice posted · NL01-5200004277", delta: "+2.3s", status: <Tag tone="green">Confirmed</Tag>, link: "business key · 75%", warn: false },
  ];
  return (
    <Frame title="Evidence chain" meta="Invoice €4,312.50 · AP agent" className={className}>
      <div className="space-y-2.5">
        {rows.map((r, i) => (
          <div key={i} className={clsx("rounded-xl border px-3 py-2.5", r.warn ? "border-lifecycle/25 bg-lifecycle-soft/40" : "border-scorecard/20 bg-scorecard-soft/40")}>
            <div className="flex items-center gap-2 text-[12.5px] font-semibold text-ink">
              <Bot className="h-3.5 w-3.5 text-mandate" /> Posted invoice to ERP {i === 1 && <span className="font-normal text-subtle">· retry</span>}
            </div>
            <div className="mt-2 grid grid-cols-[1fr_auto_1.6fr] items-start gap-2 text-[11.5px]">
              <div>
                <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-subtle">Agent reported</div>
                <div className={clsx("mt-0.5 font-semibold", r.warn ? "text-lifecycle" : "text-ink")}>{r.claim}</div>
              </div>
              <div className="pt-3 text-subtle">→</div>
              <div>
                <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-subtle">ERP change log says</div>
                <div className="mt-0.5 text-ink-2">
                  <span className="font-semibold text-ink">{r.record.split(" · ")[0]}</span> <span className="font-mono text-[10.5px]">{r.record.split(" · ")[1]}</span> <span className="text-subtle">{r.delta}</span>
                </div>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-2">
              {r.status}
              <span className="text-[10.5px] text-subtle">Linked by {r.link}</span>
            </div>
          </div>
        ))}
        <div className="flex items-start gap-2 rounded-xl border border-lifecycle/30 bg-white px-3 py-2.5">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-lifecycle" />
          <div>
            <div className="text-[12px] font-semibold text-ink">Same supplier invoice posted twice — both paid</div>
            <div className="text-[11px] text-muted">Duplicate posting · high severity · routed to AP owner for review</div>
          </div>
        </div>
      </div>
    </Frame>
  );
}

export function ScorecardMock({ className }: { className?: string }) {
  // Weekly cost per completed invoice; version 2.4 ships in week 5
  const de = [0.71, 0.72, 0.7, 0.69, 2.31, 2.33, 2.18, 2.42];
  const nl = [0.68, 0.69, 0.68, 0.67, 0.68, 0.66, 0.66, 0.65];
  const x = (i: number) => 12 + i * 38;
  const y = (v: number) => 92 - (v / 2.6) * 80;
  const line = (arr: number[]) => arr.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  return (
    <Frame title="Scorecard" meta="Cost per completed invoice · weekly" className={className}>
      <div className="grid grid-cols-3 gap-2">
        {[
          ["Cost / completed", "€1.22", "text-ink"],
          ["Straight-through", "79%", "text-ink"],
          ["Evidence coverage", "99.7%", "text-scorecard"],
        ].map(([k, v, c]) => (
          <div key={k} className="rounded-xl border border-line px-3 py-2">
            <div className="text-[10px] text-subtle">{k}</div>
            <div className={clsx("text-[18px] font-semibold tracking-tight", c)}>{v}</div>
          </div>
        ))}
      </div>
      <svg viewBox="0 0 300 104" className="mt-3 w-full">
        {[0.65, 1.3, 1.95, 2.6].map((v) => (
          <line key={v} x1="8" x2="292" y1={y(v)} y2={y(v)} stroke="#eceee8" strokeWidth="1" />
        ))}
        <line x1={x(4)} x2={x(4)} y1="6" y2="96" stroke="#c93a64" strokeDasharray="3 3" strokeWidth="1.2" />
        <text x={x(4) + 4} y="14" fontSize="8.5" fill="#c93a64" fontFamily="var(--font-geist-mono)">v2.4.0</text>
        <polyline points={line(nl)} fill="none" stroke="#0b8f80" strokeWidth="2" />
        <polyline points={line(de)} fill="none" stroke="#6d5df5" strokeWidth="2" />
        {de.map((v, i) => (
          <circle key={i} cx={x(i)} cy={y(v)} r="2.4" fill="#6d5df5" />
        ))}
      </svg>
      <div className="mt-1 flex items-center gap-4 text-[10.5px] text-muted">
        <span className="flex items-center gap-1.5"><span className="h-1.5 w-3 rounded bg-mandate" />AP agent · DACH</span>
        <span className="flex items-center gap-1.5"><span className="h-1.5 w-3 rounded bg-scorecard" />AP agent · Benelux</span>
      </div>
      <div className="mt-3 rounded-xl bg-ledger-soft px-3 py-2 text-[11.5px] text-ink-2">
        <span className="font-semibold text-ink">€0.70 → €2.40</span> per completed invoice after v2.4.0 shipped. Staying on v2.3.0 would have cost ~€406 less.
      </div>
    </Frame>
  );
}

export function MandateMock({ className }: { className?: string }) {
  const rules = [
    { k: "Allowed tools", v: "9 tools", ok: true, s: "100% pass" },
    { k: "Approval above", v: "> €10,000", ok: false, s: "4 failed" },
    { k: "Bank details need approval", v: "bank_account", ok: false, s: "3 failed" },
    { k: "Spend cap per run", v: "€2.50", ok: false, s: "22 failed" },
    { k: "Acts under own identity", v: "required", ok: true, s: "pass" },
  ];
  return (
    <Frame title="Mandate · AP Intake Agent" meta="v1 · L3 act within limits" className={className}>
      <ul className="divide-y divide-line">
        {rules.map((r) => (
          <li key={r.k} className="flex items-center gap-3 py-2">
            {r.ok ? <ShieldCheck className="h-4 w-4 text-scorecard" /> : <ShieldAlert className="h-4 w-4 text-lifecycle" />}
            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] font-medium text-ink">{r.k}</div>
              <div className="font-mono text-[10.5px] text-mandate">{r.v}</div>
            </div>
            <span className={clsx("text-[11px] font-semibold", r.ok ? "text-scorecard" : "text-lifecycle")}>{r.s}</span>
          </li>
        ))}
      </ul>
      <div className="mt-2 rounded-lg bg-mandate-soft px-3 py-2 text-[11px] text-ink-2">Edit a rule and every historical run is re-checked against the new version.</div>
    </Frame>
  );
}

export function LedgerMock({ className }: { className?: string }) {
  const rows = [
    { t: "07:49:23", icon: <Bot className="h-3 w-3" />, who: "Agent", a: "Logged invoice in AP tracker", s: <Tag tone="green">Confirmed</Tag> },
    { t: "07:49:26", icon: <Database className="h-3 w-3" />, who: "Mailbox audit", a: "Supplier email opened", s: <Tag tone="violet">Record</Tag> },
    { t: "07:49:58", icon: <Bot className="h-3 w-3" />, who: "Agent", a: "Posted invoice to ERP", s: <Tag tone="red">Contradicted</Tag> },
    { t: "11:20:04", icon: <UserRound className="h-3 w-3" />, who: "Approver", a: "Approved bank change", s: <Tag tone="amber">Person</Tag> },
    { t: "Tue 06:00", icon: <Database className="h-3 w-3" />, who: "ERP payments", a: "Invoice paid", s: <Tag tone="violet">Record</Tag> },
  ];
  return (
    <Frame title="Ledger" meta="One run · every system" className={className}>
      <ul className="space-y-1.5">
        {rows.map((r, i) => (
          <li key={i} className="grid grid-cols-[58px_16px_1fr_auto] items-center gap-2 rounded-lg px-1 py-1 text-[11.5px]">
            <span className="font-mono text-[10px] text-subtle">{r.t}</span>
            <span className="grid h-4 w-4 place-items-center rounded-full bg-paper-2 text-muted">{r.icon}</span>
            <span className="truncate text-ink-2">
              <span className="font-medium text-ink">{r.a}</span> <span className="text-subtle">· {r.who}</span>
            </span>
            {r.s}
          </li>
        ))}
      </ul>
    </Frame>
  );
}

export function LifecycleMock({ className }: { className?: string }) {
  return (
    <Frame title="Lifecycle · Vendor Master Data Agent" meta="Owner: Vendor Master Data Steward" className={className}>
      <div className="grid grid-cols-3 gap-2 text-[11px]">
        {[
          ["Version", "1.1.0"],
          ["Autonomy", "L2 · approval"],
          ["Next review", "15 Jan"],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-line px-2.5 py-2">
            <div className="text-[10px] text-subtle">{k}</div>
            <div className="font-semibold text-ink">{v}</div>
          </div>
        ))}
      </div>
      <div className="mt-3 text-[11.5px] text-muted">Quarterly review decision</div>
      <div className="mt-1.5 grid grid-cols-3 gap-2">
        {[
          ["Renew", "border-scorecard/30 text-scorecard"],
          ["Re-scope", "border-ledger/30 text-ledger bg-ledger-soft/50"],
          ["Retire", "border-lifecycle/30 text-lifecycle"],
        ].map(([l, c]) => (
          <div key={l} className={clsx("rounded-lg border px-2 py-1.5 text-center text-[11.5px] font-semibold", c)}>
            {l}
          </div>
        ))}
      </div>
    </Frame>
  );
}
