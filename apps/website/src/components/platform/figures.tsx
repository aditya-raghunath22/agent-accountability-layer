import clsx from "clsx";
import { ArrowDown, Bot, Database, Lock, Receipt, Stamp } from "lucide-react";
import type { ReactNode } from "react";
import { ThetaMark } from "@/components/logo";
import { MockFrame, MockTag } from "./frame";

/** /platform hero: every system holds part of the answer; ThetaLayer reconciles them. */
export function PartialViewsFigure({ className }: { className?: string }) {
  const rows: { icon: ReactNode; source: string; says: string; blind: string }[] = [
    { icon: <Bot className="h-3.5 w-3.5" />, source: "Agent runtime", says: "post_invoice → success", blind: "what the ERP actually recorded" },
    { icon: <Database className="h-3.5 w-3.5" />, source: "ERP change log", says: "posted by SVC_AP_AGENT", blind: "which run did it, or who asked" },
    { icon: <Stamp className="h-3.5 w-3.5" />, source: "Approvals", says: "no request on file", blind: "that one was required" },
    { icon: <Receipt className="h-3.5 w-3.5" />, source: "Model provider bill", says: "€592.56 · October", blind: "what any of it produced" },
  ];
  return (
    <MockFrame title="One invoice, four partial answers" meta="€12,450.00 · DE01" className={className}>
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.source} className="grid grid-cols-[28px_minmax(0,1fr)] gap-3 rounded-xl border border-line px-3 py-2.5">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-paper-2 text-muted">{r.icon}</span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <span className="text-[12.5px] font-semibold text-ink">{r.source}</span>
                <span className="font-mono text-[11px] text-ink-2">{r.says}</span>
              </div>
              <div className="mt-0.5 text-[11px] text-subtle">Can&apos;t see {r.blind}</div>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-3 rounded-xl bg-ink px-3.5 py-3 text-white">
        <div className="flex items-center gap-2">
          <ThetaMark tone="light" className="h-4 w-4" />
          <span className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-white/60">Reconciled by ThetaLayer</span>
        </div>
        <div className="mt-1.5 text-[13px] font-semibold">Posted over €10,000 without the required approval</div>
        <div className="mt-0.5 text-[11px] text-white/60">Mandate v1 · approval threshold · run cost €3.12 · high severity</div>
      </div>
    </MockFrame>
  );
}

/** /platform/integrations hero: per-source coverage, gaps shown rather than hidden. */
export function SourceCoverageMock({ className }: { className?: string }) {
  const rows: { name: string; sub: string; kind: string; tag: ReactNode }[] = [
    { name: "In-house orchestrator", sub: "OpenTelemetry GenAI spans", kind: "Runtime", tag: <MockTag tone="green">Run IDs · doc refs</MockTag> },
    { name: "Vendor agent platform", sub: "Session + billing export", kind: "Runtime", tag: <MockTag tone="amber">No doc refs</MockTag> },
    { name: "ERP", sub: "Change documents", kind: "Record", tag: <MockTag tone="green">Connected</MockTag> },
    { name: "ERP", sub: "Payment runs", kind: "Record", tag: <MockTag tone="green">Connected</MockTag> },
    { name: "Approvals", sub: "Tasks and decisions", kind: "Record", tag: <MockTag tone="green">Connected</MockTag> },
    { name: "Mailbox", sub: "Access and send audit", kind: "Record", tag: <MockTag tone="green">Connected</MockTag> },
    { name: "Directory", sub: "People and service principals", kind: "Identity", tag: <MockTag tone="violet">Identity map</MockTag> },
  ];
  return (
    <MockFrame title="Evidence sources" meta="Pilot scope · AP invoices" className={className}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 px-1 pb-2 font-mono text-[9px] uppercase tracking-[0.14em] text-subtle">
        <span>Source</span>
        <span className="hidden sm:block">Kind</span>
        <span className="text-right">Coverage</span>
      </div>
      <ul className="divide-y divide-line border-y border-line">
        {rows.map((r) => (
          <li key={r.name + r.sub} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 px-1 py-2">
            <div className="min-w-0">
              <div className="truncate text-[12.5px] font-semibold text-ink">{r.name}</div>
              <div className="truncate font-mono text-[10.5px] text-subtle">{r.sub}</div>
            </div>
            <span className="hidden font-mono text-[10px] uppercase tracking-[0.12em] text-muted sm:block">{r.kind}</span>
            <span className="text-right">{r.tag}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex items-start gap-2 rounded-lg bg-ledger-soft px-3 py-2 text-[11px] leading-snug text-ink-2">
        <span className="mt-[3px] h-1.5 w-1.5 shrink-0 rounded-full bg-ledger" />
        <span>
          Vendor platform writes link by business key, not direct reference. Lower confidence is shown on every affected run.
        </span>
      </div>
    </MockFrame>
  );
}

function FieldRows({ rows, tone }: { rows: [string, string][]; tone: "raw" | "out" }) {
  return (
    <dl className="grid grid-cols-[minmax(92px,auto)_minmax(0,1fr)] gap-x-3 gap-y-1 font-mono text-[10.5px] leading-snug">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-subtle">{k}</dt>
          <dd className={clsx("break-words", tone === "raw" ? "text-ink-2" : "text-ink")}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** /platform/security hero: the collector's raw-vs-exported preview for one ERP record. */
export function RedactionPreviewMock({ className }: { className?: string }) {
  return (
    <MockFrame title="Collector preview" meta="erp.change_log · 1 record" className={className} note="Illustrative · sample values, not customer data">
      <div className="rounded-xl border border-line bg-paper-2/70 p-3">
        <div className="mb-2 flex items-center gap-1.5 font-mono text-[9.5px] font-medium uppercase tracking-[0.16em] text-muted">
          <Lock className="h-3 w-3" /> Raw · stays in your network
        </div>
        <FieldRows
          tone="raw"
          rows={[
            ["OBJECT", "LFA1 · vendor V100234"],
            ["NAME1", "Muster Logistik GmbH"],
            ["FIELD", "IBAN"],
            ["VALUE_OLD", "DE89 3704 0044 0532 0130 00"],
            ["VALUE_NEW", "DE02 1203 0000 0000 2020 51"],
            ["USERNAME", "SVC_VENDOR_AGENT"],
            ["CHANGED", "14.10.2026 09:42:17 (Berlin)"],
          ]}
        />
      </div>
      <div className="my-2 flex items-center justify-center gap-2 font-mono text-[9.5px] uppercase tracking-[0.14em] text-subtle">
        <ArrowDown className="h-3.5 w-3.5 text-theta" /> minimize · validate · DLP scan
      </div>
      <div className="rounded-xl border border-theta/30 bg-white p-3">
        <div className="mb-2 flex items-center gap-1.5 font-mono text-[9.5px] font-medium uppercase tracking-[0.16em] text-theta">
          <ThetaMark className="h-3 w-3" /> Exported · leaves your network
        </div>
        <FieldRows
          tone="out"
          rows={[
            ["tool_id", "erp.vendor_updated"],
            ["object.ref", "V100234"],
            ["actor", "agent:vendor-master"],
            ["field", "bank_account"],
            ["old_value_hash", "iban_4be0c2a1d9f3"],
            ["new_value_hash", "iban_9a1f07c3e2b8"],
            ["occurred_at", "2026-10-14T07:42:17.000Z"],
          ]}
        />
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <MockTag tone="slate">NAME1 · dropped</MockTag>
          <MockTag tone="violet">VALUE_OLD · hashed</MockTag>
          <MockTag tone="violet">VALUE_NEW · hashed</MockTag>
        </div>
      </div>
    </MockFrame>
  );
}

function Glyph({ part }: { part: "top" | "plane" | "node" | "bottom" }) {
  const on = "#0b0f1a";
  const off = "#d6d8d1";
  return (
    <svg viewBox="0 0 32 32" className="h-9 w-9 shrink-0" aria-hidden="true">
      <path d="M6.37 13.3 A10 10 0 0 1 25.63 13.3" fill="none" stroke={part === "top" ? on : off} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M6.37 18.7 A10 10 0 0 0 25.63 18.7" fill="none" stroke={part === "bottom" ? on : off} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M2.5 16 H29.5" fill="none" stroke={part === "plane" ? on : off} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="16" cy="16" r="3.4" fill={part === "node" ? "#5b4cf0" : off} stroke="#ffffff" strokeWidth="1.6" />
    </svg>
  );
}

/** /company: what each part of the θ mark stands for. */
export function ThetaAnatomy() {
  const parts: { part: "top" | "plane" | "node" | "bottom"; title: string; body: string }[] = [
    { part: "top", title: "Top arc · agents", body: "What agents claim they did — tool calls, results, costs — from every runtime and vendor." },
    { part: "plane", title: "The plane · ThetaLayer", body: "The layer between the two, holding both sides to one contract and one set of definitions." },
    { part: "node", title: "The node · reconciled evidence", body: "Where a claim meets the record: confirmed, unconfirmed or contradicted, with the link method and confidence." },
    { part: "bottom", title: "Bottom arc · systems of record", body: "What actually changed — ERP postings, CRM and HRIS updates, approvals, payments." },
  ];
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
      <div className="relative mx-auto grid aspect-square w-full max-w-[380px] place-items-center rounded-3xl border border-line bg-paper">
        <div className="bg-grid pointer-events-none absolute inset-0 rounded-3xl" aria-hidden="true" />
        <ThetaMark className="relative h-[62%] w-[62%]" />
        <span className="absolute left-5 top-5 font-mono text-[10px] uppercase tracking-[0.2em] text-subtle">What they claim</span>
        <span className="absolute bottom-5 right-5 font-mono text-[10px] uppercase tracking-[0.2em] text-subtle">What changed</span>
      </div>
      <ul className="divide-y divide-line border-y border-line">
        {parts.map((p) => (
          <li key={p.part} className="flex gap-5 py-5">
            <Glyph part={p.part} />
            <div>
              <div className="text-[17px] font-semibold tracking-[-0.01em] text-ink">{p.title}</div>
              <p className="mt-1 text-[15px] leading-relaxed text-muted">{p.body}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
