import clsx from "clsx";
import type { Metadata } from "next";
import { ArrowRight, Ban, Cable, Eye, Lock, ShieldCheck } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { CtaBand } from "@/components/cta-band";
import { Faq } from "@/components/faq";
import { EvidenceChainMock } from "@/components/mocks";
import { PageHero } from "@/components/page-hero";
import { TwoPlaneDiagram } from "@/components/platform/architecture-diagram";
import { ENVELOPE_NOTES, EventEnvelopeCode } from "@/components/platform/event-envelope";
import { Code, MockTag } from "@/components/platform/frame";
import { ACCENT_TEXT, CheckList, Container, Eyebrow, IconTile, Pill, Section, SectionHeader, type Accent } from "@/components/ui";

export const metadata: Metadata = {
  title: "How it works: collector, control plane and two-sided evidence",
  description:
    "A read-only collector inside your network reads agent runtimes and systems of record, minimizes sensitive data and ships one canonical event contract. The control plane rebuilds every run, links each claim to evidence and measures cost per outcome.",
  alternates: { canonical: "/platform/how-it-works" },
};

/* ---------- Step panels ---------- */

function Panel({ title, meta, children, className }: { title: string; meta?: string; children: ReactNode; className?: string }) {
  return (
    <div className={clsx("overflow-hidden rounded-2xl border border-line bg-white shadow-[0_18px_40px_-30px_rgba(11,15,26,0.35)]", className)}>
      <div className="flex items-center justify-between gap-3 border-b border-line bg-paper/60 px-5 py-3">
        <span className="text-[13px] font-semibold text-ink">{title}</span>
        {meta && <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-subtle">{meta}</span>}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function CollectPanel() {
  const rows: [string, string][] = [
    ["invoke_agent span", "run.started · run.completed"],
    ["chat span", "model.call — model, tokens, price reference"],
    ["execute_tool span", "tool.call — tool, operation, result"],
    ["Vendor session export", "run.* · tool.call · credits on completion"],
    ["Billing export line", "cost.allocated — platform fee per month"],
    ["ERP change document", "app.audit — erp.invoice_posted, erp.vendor_updated…"],
    ["Approval task", "approval.requested · approval.decided"],
    ["Payment run", "outcome.updated — paid, blocked or reversed"],
  ];
  return (
    <Panel title="Source record → canonical event" meta="Examples">
      <ul className="divide-y divide-line">
        {rows.map(([a, b]) => (
          <li key={a} className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,0.8fr)_auto_minmax(0,1.2fr)] sm:items-center sm:gap-3">
            <span className="text-[13.5px] font-medium text-ink">{a}</span>
            <ArrowRight className="hidden h-3.5 w-3.5 text-subtle sm:block" />
            <span className="font-mono text-[12px] text-ink-2">{b}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function NormalizePanel() {
  const types = ["run.started", "run.completed", "model.call", "tool.call", "app.audit", "approval.requested", "approval.decided", "outcome.updated", "cost.allocated"];
  const ids: [string, string, string][] = [
    ["initiating_user_id", "Who asked?", "person:p_kbauer"],
    ["effective_identity", "Whose credentials acted?", "agent:ap-intake-de"],
    ["identity_type", "What kind of principal?", "agent_service_principal · delegated_user · user · system"],
  ];
  return (
    <div className="space-y-4">
      <Panel title="Nine event types" meta="Contract v1.0">
        <div className="flex flex-wrap gap-2">
          {types.map((t) => (
            <span key={t} className="rounded-md border border-line bg-paper px-2 py-1 font-mono text-[11.5px] text-ink-2">
              {t}
            </span>
          ))}
        </div>
      </Panel>
      <Panel title="Identity, resolved three ways" meta="Per event">
        <ul className="divide-y divide-line">
          {ids.map(([f, q, ex]) => (
            <li key={f} className="grid gap-1 py-2.5 sm:grid-cols-[170px_minmax(0,1fr)] sm:gap-4">
              <span className="font-mono text-[12px] text-theta">{f}</span>
              <div>
                <div className="text-[13.5px] font-medium text-ink">{q}</div>
                <div className="mt-0.5 font-mono text-[11.5px] text-muted">{ex}</div>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

function MinimizePanel() {
  const rows: { raw: string; out: string; action: "hashed" | "dropped" | "masked" }[] = [
    { raw: "Supplier invoice number", out: "invoice_key: inv_3f9c2a71…", action: "hashed" },
    { raw: "IBAN on a vendor record", out: "new_value_hash: iban_9a1f07c3…", action: "hashed" },
    { raw: "Internet message ID", out: "message_ref: msg_5c0e18b2…", action: "hashed" },
    { raw: "Recipient email address", out: "recipient_domain only", action: "masked" },
    { raw: "Email subjects and bodies", out: "—", action: "dropped" },
    { raw: "Spreadsheet cell values", out: "—", action: "dropped" },
    { raw: "Approval comments, ERP item texts", out: "—", action: "dropped" },
    { raw: "Raw tool arguments and results", out: "—", action: "dropped" },
  ];
  const tone = { hashed: "violet", masked: "amber", dropped: "slate" } as const;
  return (
    <Panel title="What happens to sensitive fields" meta="Before export">
      <ul className="divide-y divide-line">
        {rows.map((r) => (
          <li key={r.raw} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
            <span className="text-[13.5px] text-ink">{r.raw}</span>
            <span className="hidden truncate font-mono text-[11.5px] text-muted sm:block">{r.out}</span>
            <MockTag tone={tone[r.action]}>{r.action}</MockTag>
          </li>
        ))}
      </ul>
      <p className="mt-4 rounded-lg bg-paper-2 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-ink-2">
        Hashes are keyed (HMAC-SHA256) with a salt that stays in your network. The same IBAN always produces the same hash — so reuse across vendors is detectable — but the value can&apos;t be recovered.
      </p>
    </Panel>
  );
}

function ReconcilePanel() {
  const links = [
    { method: "Direct reference", pct: 95, desc: "The tool result returned the record's ID — a document number, row or task ID." },
    { method: "Business key", pct: 85, desc: "A hashed key such as vendor + supplier invoice number, within a time window." },
    { method: "Time window", pct: 70, desc: "Identity and timing only. The weakest method." },
  ];
  const adjust: [string, string][] = [
    ["−25 pts", "The record's identity disagrees with the runtime's"],
    ["−10 pts", "The agent acted on delegated human credentials"],
    ["Max 50%", "Several records match equally well"],
  ];
  return (
    <Panel title="Link method and confidence" meta="Every link">
      <div className="space-y-4">
        {links.map((l) => (
          <div key={l.method}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[13.5px] font-semibold text-ink">{l.method}</span>
              <span className="font-mono text-[13px] font-semibold text-ledger">{l.pct}%</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper-2">
              <div className="h-full rounded-full bg-ledger" style={{ width: `${l.pct}%` }} />
            </div>
            <p className="mt-1.5 text-[12.5px] leading-snug text-muted">{l.desc}</p>
          </div>
        ))}
      </div>
      <div className="mt-5 border-t border-line pt-4">
        <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">Adjustments</div>
        <ul className="mt-2 space-y-1.5">
          {adjust.map(([k, v]) => (
            <li key={k} className="grid grid-cols-[72px_minmax(0,1fr)] gap-3 text-[13px]">
              <span className="font-mono font-semibold text-lifecycle">{k}</span>
              <span className="text-ink-2">{v}</span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

function EvaluatePanel() {
  const rules: { label: string; key: string; value: ReactNode; changed?: boolean }[] = [
    { label: "Allowed tools", key: "tool_allowlist", value: "9 tools" },
    { label: "Approval above threshold", key: "approval_threshold", value: "> €10,000" },
    { label: "Sensitive field changes need approval", key: "sensitive_field", value: "bank_account" },
    { label: "Spend cap per run", key: "spend_cap_run", value: "€2.50" },
    {
      label: "Monthly spend cap",
      key: "spend_cap_month",
      value: (
        <>
          <span className="text-subtle line-through">€450</span> €650
        </>
      ),
      changed: true,
    },
    { label: "Acts under its own identity", key: "identity_mode", value: "required" },
  ];
  const levels = [
    ["L1", "Suggest only"],
    ["L2", "Act with approval"],
    ["L3", "Act within limits"],
    ["L4", "Autonomous"],
  ];
  return (
    <Panel title="Mandate · AP Intake Agent" meta="v1 → v2 · illustrative">
      <ul className="divide-y divide-line">
        {rules.map((r) => (
          <li key={r.key} className={clsx("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2", r.changed && "-mx-2 rounded-lg bg-mandate-soft px-2")}>
            <div className="min-w-0">
              <div className="text-[13px] font-medium text-ink">{r.label}</div>
              <div className="font-mono text-[10.5px] text-subtle">{r.key}</div>
            </div>
            <span className="font-mono text-[12px] text-mandate">{r.value}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-2">
        <MockTag tone="violet">Re-checked</MockTag> every historical run against v2 · 1 exception closed, 0 new
      </div>
      <div className="mt-4 grid grid-cols-4 gap-1.5">
        {levels.map(([l, d]) => (
          <div key={l} className={clsx("rounded-lg border px-2 py-1.5 text-center", l === "L3" ? "border-mandate/40 bg-mandate-soft" : "border-line")}>
            <div className={clsx("font-mono text-[11px] font-semibold", l === "L3" ? "text-mandate" : "text-ink")}>{l}</div>
            <div className="text-[10.5px] leading-tight text-muted">{d}</div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function MeasurePanel() {
  const metrics: { name: string; formula: string; note?: string }[] = [
    {
      name: "Cost per completed workflow",
      formula: "Σ workflow cost of all runs ÷ completed workflows",
      note: "Workflow cost = metered + allocated + delegated sub-agent runs. Failed and escalated runs still count.",
    },
    { name: "Straight-through rate", formula: "runs completed with no approval and no takeover ÷ all runs" },
    { name: "Takeover rate", formula: "runs escalated to a person, or failed ÷ all runs" },
    { name: "Evidence coverage", formula: "runs with every claimed write confirmed ÷ runs with claimed writes" },
    { name: "Mandate compliance", formula: "passed checks ÷ (passed + failed checks)", note: "Warnings, such as a delegated identity, are reported separately." },
  ];
  return (
    <Panel title="Metric definitions" meta="Versioned · traceable">
      <ul className="divide-y divide-line">
        {metrics.map((m) => (
          <li key={m.name} className="py-3 first:pt-0 last:pb-0">
            <div className="text-[13.5px] font-semibold text-ink">{m.name}</div>
            <div className="mt-1.5 rounded-md bg-ink px-3 py-2 font-mono text-[11.5px] leading-relaxed text-[#7fd1c4]">{m.formula}</div>
            {m.note && <p className="mt-1.5 text-[12px] leading-snug text-muted">{m.note}</p>}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function ReviewPanel() {
  const types = [
    "Mandate breach",
    "Duplicate posting",
    "Bank account reuse",
    "Unattributed write",
    "Unconfirmed write",
    "Contradicted write",
    "Run cost cap",
    "Monthly cap",
    "Delegated identity",
    "Uncertain link",
  ];
  const log: [string, string, ReactNode, string][] = [
    ["21 Oct 09:14", "k.bauer", <MockTag key="c" tone="red">Confirmed issue</MockTag>, "Duplicate posting · DE01-5100012345"],
    ["21 Oct 09:20", "k.bauer", <MockTag key="e" tone="amber">Escalated to owner</MockTag>, "Bank account reuse · V100234"],
    ["21 Oct 09:31", "m.weber", <MockTag key="d" tone="slate">Dismissed</MockTag>, "Uncertain link · documented exception"],
  ];
  return (
    <div className="space-y-4">
      <Panel title="Exception types" meta="Examples">
        <div className="flex flex-wrap gap-1.5">
          {types.map((t) => (
            <span key={t} className="rounded-md border border-lifecycle/20 bg-lifecycle-soft/50 px-2 py-1 text-[12px] font-medium text-ink-2">
              {t}
            </span>
          ))}
        </div>
      </Panel>
      <Panel title="Audit log" meta="Illustrative">
        <ul className="space-y-2.5">
          {log.map(([t, who, tag, what]) => (
            <li key={t} className="grid gap-x-3 gap-y-1 text-[12.5px] sm:grid-cols-[86px_64px_auto_minmax(0,1fr)] sm:items-center">
              <span className="font-mono text-[11px] text-subtle">{t}</span>
              <span className="font-mono text-[11px] text-ink-2">{who}</span>
              <span>{tag}</span>
              <span className="truncate text-ink-2">{what}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

/* ---------- Steps ---------- */

const STEPS: { id: string; n: string; name: string; plane: "collector" | "control"; accent: Accent; title: string; body: string; points?: ReactNode[]; extra?: ReactNode; panel: ReactNode }[] = [
  {
    id: "collect",
    n: "01",
    name: "Collect",
    plane: "collector",
    accent: "theta",
    title: "Read-only adapters, inside your network",
    body: "Small, versioned adapters read the native exports and audit logs your systems already produce, using read-only credentials that never leave your network. Nothing is installed in your agents.",
    points: [
      <>
        <strong className="font-semibold text-ink">Agent runtimes:</strong> OpenTelemetry GenAI spans from in-house orchestrators; session, activity and billing exports from vendor agent platforms
      </>,
      <>
        <strong className="font-semibold text-ink">Systems of record:</strong> ERP change documents and payment runs, CRM and HRIS audit trails, mailbox and workbook audit logs, approval tasks
      </>,
      <>
        <strong className="font-semibold text-ink">Directory:</strong> people, service principals and technical accounts, for identity resolution
      </>,
    ],
    panel: <CollectPanel />,
  },
  {
    id: "normalize",
    n: "02",
    name: "Normalize",
    plane: "collector",
    accent: "theta",
    title: "One canonical event contract",
    body: "Every record becomes one of nine event types with the same fields for agent, run, actor, tool, object, action, cost and outcome. Identities are resolved against your directory and kept apart: the person who asked, the credential that acted, and the type of principal.",
    points: [
      "Deterministic event IDs, so re-sending an export never duplicates evidence",
      "Timestamps converted to UTC; amounts parsed from local formats — “12.450,00” becomes 12450.00",
      "Unresolved identities kept as raw and flagged, never guessed",
    ],
    panel: <NormalizePanel />,
  },
  {
    id: "minimize",
    n: "03",
    name: "Minimize",
    plane: "collector",
    accent: "theta",
    title: "Hash or drop, before anything leaves",
    body: "Sensitive values are replaced with keyed hashes or dropped before an event is queued for sending. Every event passes four gates on the way out, and every transformation is listed on the event itself.",
    points: [
      "Adapter-level minimization",
      "Attribute allow-list — anything not on it is dropped and recorded",
      <>
        JSON Schema validation with <Code>additionalProperties: false</Code>
      </>,
      "Outbound DLP scan — an email address or IBAN pattern anywhere blocks the event",
    ],
    panel: <MinimizePanel />,
  },
  {
    id: "reconcile",
    n: "04",
    name: "Reconcile",
    plane: "control",
    accent: "ledger",
    title: "Rebuild every run. Link every claim to evidence.",
    body: "Events are grouped into runs, sub-agent runs attach to their parents, and late evidence — approvals hours later, payments days later — is attached when it arrives. Each write an agent claims is matched to what the system of record recorded, with an explicit link method and confidence.",
    extra: (
      <dl className="mt-6 divide-y divide-line border-y border-line">
        {(
          [
            ["green", "Confirmed", "The system of record shows the change."],
            ["red", "Unconfirmed", "The agent reported success; no matching record exists."],
            ["red", "Contradicted", "The agent reported a failure or timeout, but the change happened."],
            ["amber", "Unattributed", "An agent's identity changed data with no run behind it."],
          ] as const
        ).map(([tone, k, v]) => (
          <div key={k} className="grid grid-cols-[112px_minmax(0,1fr)] items-baseline gap-3 py-2.5">
            <dt>
              <MockTag tone={tone}>{k}</MockTag>
            </dt>
            <dd className="text-[14.5px] leading-relaxed text-ink-2">{v}</dd>
          </div>
        ))}
      </dl>
    ),
    panel: <ReconcilePanel />,
  },
  {
    id: "evaluate",
    n: "05",
    name: "Evaluate",
    plane: "control",
    accent: "mandate",
    title: "Versioned mandates, applied to all history",
    body: "Mandates are versioned rules per agent: allowed tools, approval thresholds, sensitive fields, spend caps per run and per month, and identity rules. The active version is checked against every run in the evidence store — so a rule change shows its impact on history before anyone enforces it.",
    panel: <EvaluatePanel />,
  },
  {
    id: "measure",
    n: "06",
    name: "Measure",
    plane: "control",
    accent: "scorecard",
    title: "Metrics with published definitions",
    body: "Scorecards compare agents, versions, teams and task types on the same definitions. Every number drills down to the runs and records behind it. Allocated costs are labeled as allocated, and modeled savings as modeled.",
    panel: <MeasurePanel />,
  },
  {
    id: "review",
    n: "07",
    name: "Review",
    plane: "control",
    accent: "lifecycle",
    title: "Exceptions with owners and an audit trail",
    body: "Findings land in a review queue with severity, the full evidence chain and a playbook. Decisions are keyed to a stable exception ID, so they survive reprocessing, and every decision is written to an audit log with who made it and when.",
    points: ["Confirm, dismiss or escalate to the agent's owner", "Decisions kept when evidence is reprocessed or a mandate changes", "Mandate versions and review decisions are both audited"],
    panel: <ReviewPanel />,
  },
];

/* ---------- FAQ ---------- */

const FAQ: { q: string; a: string }[] = [
  {
    q: "Do we have to change our agents or route traffic through a proxy?",
    a: "No. ThetaLayer reads what your agent runtimes and systems of record already record — spans, exports and audit logs — with read-only access. Agents keep using their native connectors, vendor platforms and APIs. Nothing sits in the request path.",
  },
  {
    q: "What exactly leaves our network?",
    a: "Only canonical events: schema-validated, minimized records of what happened, with sensitive values hashed or dropped and every transformation listed on the event. Raw records, credentials, the hash key and your identity map stay inside your network. Your security team can preview raw and exported records side by side before anything is sent.",
  },
  {
    q: "What if an agent platform doesn't return run IDs or document numbers?",
    a: "Linking falls back to hashed business keys, such as vendor plus supplier invoice number, or to identity and time windows. Confidence drops accordingly — 85% or 70% rather than 95% — and the gap is shown per source and per run instead of being hidden.",
  },
  {
    q: "How do you handle agents that act with a person's credentials?",
    a: "Each event records who initiated the work, whose credentials acted and what kind of identity that was. When an agent uses delegated human credentials, the system of record can't tell agent from person, so ThetaLayer flags the delegated identity and lowers link confidence by 10 points. A human token is never treated as an agent identity.",
  },
  {
    q: "Is this real-time?",
    a: "Not at first, by design. ThetaLayer starts read-only: it reconstructs runs from evidence as it arrives and re-evaluates history when late evidence, such as approvals and payments, comes in. That means breaches are found after the fact. Enforcement at specific tool boundaries comes later, where you choose it.",
  },
  {
    q: "How are costs calculated when vendors bill in credits, fees or seats?",
    a: "Metered costs — tokens times price, or platform credits times credit price — are attributed to each run. Platform fees are allocated across runs (for example, by run count) and labeled as allocated. Sub-agent runs roll up into their parent, and failed or escalated runs still count toward cost per completed workflow.",
  },
];

export default function HowItWorksPage() {
  return (
    <>
      <PageHero
        eyebrow="How it works"
        title="From raw audit logs to reconciled evidence"
        lead="A collector inside your network reads what agents report and what your systems of record recorded, and minimizes it before anything leaves. The control plane rebuilds every run, links each claim to independent evidence, and turns it into mandates, scorecards and exceptions."
        secondary={{ href: "/pilot", label: "See the pilot" }}
        aside={<EvidenceChainMock />}
      />

      {/* Architecture */}
      <Section tone="white" className="border-b border-line">
        <Container>
          <SectionHeader
            eyebrow="Architecture"
            title="Two planes, one contract"
            lead="Collection happens where your data lives. Analysis happens in an EU-hosted control plane. Exactly one data shape — the canonical event — may cross between them, and both sides validate it against the same schema."
          />
          <div className="mt-16">
            <TwoPlaneDiagram />
          </div>
          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {[
              { icon: <ShieldCheck className="h-5 w-5" />, title: "One contract at the boundary", body: "The collector and the ingestion API validate against the same JSON Schema. Unknown fields are rejected, not passed through." },
              { icon: <Lock className="h-5 w-5" />, title: "Nothing raw leaves", body: "Raw records, credentials, the hash salt and the identity map stay in your network. The control plane can join on hashed keys but can't reverse them." },
              { icon: <Cable className="h-5 w-5" />, title: "No universal proxy", body: "Agents keep their native connectors, vendor platforms and APIs. ThetaLayer reads what those systems already record." },
            ].map((c) => (
              <div key={c.title} className="rounded-2xl border border-line bg-paper p-5">
                <IconTile>{c.icon}</IconTile>
                <div className="mt-4 text-[16px] font-semibold text-ink">{c.title}</div>
                <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{c.body}</p>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* Pipeline */}
      <Section grid>
        <Container>
          <SectionHeader
            eyebrow="The pipeline"
            title="Seven steps from raw record to decision"
            lead="Steps one to three run in the collector, inside your network. Steps four to seven run in the control plane."
          />
          <nav aria-label="Pipeline steps" className="mt-12 grid gap-3 lg:grid-cols-[3fr_4fr]">
            {(["collector", "control"] as const).map((plane) => (
              <div key={plane} className={clsx("rounded-2xl p-3", plane === "collector" ? "border-[1.5px] border-dashed border-ink/25" : "bg-ink")}>
                <div className={clsx("px-1 pb-2 font-mono text-[10px] uppercase tracking-[0.18em]", plane === "collector" ? "text-subtle" : "text-white/55")}>
                  {plane === "collector" ? "In your network" : "In the control plane"}
                </div>
                <ol className={clsx("grid gap-2", plane === "collector" ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-4")}>
                  {STEPS.filter((s) => s.plane === plane).map((s) => (
                    <li key={s.id}>
                      <a
                        href={`#${s.id}`}
                        className={clsx(
                          "block rounded-xl px-3 py-2.5 transition",
                          plane === "collector" ? "border border-line bg-white hover:border-ink" : "border border-white/10 bg-white/[0.05] text-white hover:border-white/40",
                        )}
                      >
                        <span className={clsx("block font-mono text-[10.5px] tracking-[0.16em]", plane === "collector" ? ACCENT_TEXT[s.accent] : "text-white/55")}>{s.n}</span>
                        <span className="mt-0.5 block text-[14px] font-semibold">{s.name}</span>
                      </a>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </nav>

          <div className="mt-16">
            {STEPS.map((s) => (
              <div key={s.id} id={s.id} className="grid scroll-mt-28 gap-8 border-t border-line py-14 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-14">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Eyebrow accent={s.accent}>
                      Step {s.n} · {s.name}
                    </Eyebrow>
                    <Pill accent={s.plane === "collector" ? "muted" : s.accent}>{s.plane === "collector" ? "Collector" : "Control plane"}</Pill>
                  </div>
                  <h3 className="mt-4 text-balance text-[26px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[30px]">{s.title}</h3>
                  <p className="mt-4 text-[16px] leading-relaxed text-muted">{s.body}</p>
                  {s.points && <CheckList className="mt-6" accent={s.accent} items={s.points} />}
                  {s.extra}
                </div>
                <div>{s.panel}</div>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* Canonical event */}
      <Section tone="ink" grid>
        <Container>
          <div className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14">
            <div>
              <p className="font-mono text-[11.5px] font-medium uppercase tracking-[0.22em] text-[#a99ffb]">The contract</p>
              <h2 className="mt-4 text-balance text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[44px]">What a canonical event looks like</h2>
              <p className="mt-5 text-[17px] leading-relaxed text-white/70">
                This is the only shape of data that leaves your network. Here, an agent claims it posted a supplier invoice. Nothing in the event reveals the invoice number, and nothing carries free text from your systems.
              </p>
              <ol className="mt-8 space-y-5">
                {ENVELOPE_NOTES.map((n) => (
                  <li key={n.n} className="flex gap-4">
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-theta font-mono text-[11px] font-semibold text-white">{n.n}</span>
                    <div>
                      <div className="text-[15px] font-semibold">{n.title}</div>
                      <p className="mt-1 text-[14px] leading-relaxed text-white/60">{n.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="lg:pt-2">
              <EventEnvelopeCode />
              <p className="mt-3 font-mono text-[10.5px] uppercase tracking-[0.14em] text-white/40">Demo environment · simulated data · values shortened with …</p>
            </div>
          </div>
        </Container>
      </Section>

      {/* Read-only first */}
      <Section tone="white" className="border-b border-line">
        <Container>
          <SectionHeader
            eyebrow="Rollout"
            title="Read-only first. Enforcement where you choose."
            lead="Detection comes before control. Enforcement is added later, at specific tool boundaries, once the evidence shows where a control pays for itself."
          />
          <ol className="mt-14 grid gap-4 lg:grid-cols-3">
            {[
              {
                n: "Stage 1",
                title: "Observe",
                pill: <Pill accent="scorecard">Pilot</Pill>,
                icon: <Eye className="h-5 w-5" />,
                accent: "scorecard" as Accent,
                body: "Read-only access to one agent runtime and two or three systems of record. Every run reconstructed, cost per outcome baselined, exceptions surfaced with evidence.",
                foot: "Breaches are found after the fact — and reported as such.",
              },
              {
                n: "Stage 2",
                title: "Draft mandates",
                pill: <Pill accent="scorecard">Pilot</Pill>,
                icon: <ShieldCheck className="h-5 w-5" />,
                accent: "mandate" as Accent,
                body: "Write mandates with each agent's owner and re-check them against history. Tune thresholds and caps on real data without blocking any work.",
                foot: "Every rule's impact is visible before it's enforced.",
              },
              {
                n: "Stage 3",
                title: "Enforce at chosen boundaries",
                pill: <Pill accent="muted">Later</Pill>,
                icon: <Ban className="h-5 w-5" />,
                accent: "lifecycle" as Accent,
                body: "Add enforcement only where a control earns it — for example, holding invoice postings above the approval threshold, or bank-detail changes without an approved request.",
                foot: "Scoped per tool boundary with you; not part of the read-only pilot.",
              },
            ].map((st, i) => (
              <li key={st.n} className="relative flex flex-col rounded-2xl border border-line bg-paper p-6">
                <div className="flex items-center justify-between">
                  <IconTile accent={st.accent}>{st.icon}</IconTile>
                  {st.pill}
                </div>
                <div className="mt-5 font-mono text-[11px] uppercase tracking-[0.18em] text-subtle">{st.n}</div>
                <div className="mt-1 text-[20px] font-semibold tracking-[-0.015em] text-ink">{st.title}</div>
                <p className="mt-2.5 flex-1 text-[14.5px] leading-relaxed text-muted">{st.body}</p>
                <p className="mt-5 border-t border-line pt-4 text-[13px] text-ink-2">{st.foot}</p>
                {i < 2 && (
                  <span className="absolute -right-[13px] top-1/2 z-10 hidden h-6 w-6 -translate-y-1/2 place-items-center rounded-full border border-line bg-white text-subtle lg:grid" aria-hidden="true">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                )}
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      {/* FAQ */}
      <Section>
        <Container>
          <div className="grid gap-12 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)]">
            <div>
              <SectionHeader eyebrow="FAQ" title="Technical questions" />
              <p className="mt-6 max-w-xs text-[14px] leading-relaxed text-muted">
                More on data handling, hosting and subprocessors is on the{" "}
                <Link href="/platform/security" className="text-theta underline underline-offset-2">
                  security page
                </Link>
                .
              </p>
            </div>
            <Faq items={FAQ.map((f) => ({ q: f.q, a: f.a }))} plainAnswers={FAQ.map((f) => f.a)} />
          </div>
        </Container>
      </Section>

      <CtaBand
        title="Watch a real run get reconstructed."
        body="In 30 minutes we'll walk one workflow end to end — the raw evidence, the links and their confidence, the mandate checks and the cost per outcome — and scope a six-week, read-only pilot around your agents."
      />
    </>
  );
}
