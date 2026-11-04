import { ArrowUpRight, Building2, Coins, EyeOff, Gauge, Landmark, Layers, LockKeyhole, Scale, ServerCog, ShieldCheck, Users, Code2, Receipt, Headset } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand } from "@/components/cta-band";
import { EvidenceChainMock, LedgerMock, LifecycleMock, MandateMock, ScorecardMock } from "@/components/mocks";
import { PlaneDiagram } from "@/components/plane-diagram";
import { ButtonLink, Card, CheckList, Container, Eyebrow, H1, H3, IconTile, Lead, Section, SectionHeader, SourceNote, Step, type Accent } from "@/components/ui";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const STATS = [
  { value: "37%", label: "of organizations see any EBIT impact from AI — flat on 2025", source: "McKinsey, The state of AI in 2026" },
  { value: "1 in 5", label: "already limit AI use because of token and running costs", source: "McKinsey, The state of AI in 2026" },
  { value: "21%", label: "have a mature governance model for autonomous agents", source: "Deloitte, State of AI in the Enterprise 2026" },
  { value: "76%", label: "now have a Chief AI Officer — the owner of AI returns", source: "IBM Institute for Business Value, CEO Study 2026" },
];

const PILLARS: { n: string; accent: Accent; name: string; title: string; body: string; points: string[]; mock: React.ReactNode }[] = [
  {
    n: "01",
    accent: "mandate",
    name: "Mandate",
    title: "A job description every agent can be held to",
    body: "Define what each agent may do — tools, data, amount thresholds, spend caps, autonomy level and identity rules. Mandates are versioned, and every change is re-checked against the agent's full history, so you see the impact of a rule before anyone enforces it.",
    points: ["Approval thresholds and sensitive-field rules", "Per-run and monthly spend caps", "Autonomy levels earned on track record"],
    mock: <MandateMock />,
  },
  {
    n: "02",
    accent: "ledger",
    name: "Ledger",
    title: "What each agent actually did — on both sides of the record",
    body: "Every run is reconstructed end to end: the trigger, each tool call, the approvals, the payment. Each action an agent claims is matched to independent evidence in the system of record, with an explicit link method and confidence. Gaps and contradictions become exceptions, not footnotes.",
    points: ["Runtime claims vs. system-of-record changes", "Identity of the agent, the person and the credential used", "Late evidence — approvals, payments — linked automatically"],
    mock: <LedgerMock />,
  },
  {
    n: "03",
    accent: "scorecard",
    name: "Scorecard",
    title: "Cost per outcome, comparable across every vendor",
    body: "Measure what each agent produced for what it cost — cost per completed workflow, straight-through and takeover rates, evidence coverage and mandate compliance — by agent, version, team and task type. Every metric is defined, versioned and traceable to its source records.",
    points: ["Version regressions caught in days, not quarters", "Routing decisions per task type, not per vendor", "Allocated platform fees labeled as allocated"],
    mock: <ScorecardMock />,
  },
  {
    n: "04",
    accent: "lifecycle",
    name: "Lifecycle",
    title: "An owner, a review date and a decision",
    body: "Treat agents like a workforce. Each agent has a named owner, an autonomy level and a quarterly review backed by its scorecard and exception history — so renewal, re-scoping and retirement are decisions, not defaults.",
    points: ["Named owners and review cadences", "Autonomy raised or lowered on evidence", "Retire agents that don't earn their cost"],
    mock: <LifecycleMock />,
  },
];

const DECISIONS = [
  {
    icon: <Coins className="h-5 w-5" />,
    accent: "ledger" as Accent,
    title: "Spend",
    items: ["Route each task to the cheapest agent that does it well", "Set spend caps and charge costs back to teams"],
    metric: "Cost per completed workflow, by team and tool",
  },
  {
    icon: <Gauge className="h-5 w-5" />,
    accent: "scorecard" as Accent,
    title: "Value",
    items: ["Scale, renew or retire each agent at quarterly review", "Decide build vs. buy on measured cost per outcome"],
    metric: "Output per euro of agent spend",
  },
  {
    icon: <Scale className="h-5 w-5" />,
    accent: "mandate" as Accent,
    title: "Control",
    items: ["Raise or lower each agent's autonomy on its track record", "Export evidence for internal audit, DORA and the EU AI Act"],
    metric: "Share of agent actions within mandate",
  },
];

const SOLUTIONS = [
  { href: "/solutions/finance-operations", icon: <Receipt className="h-5 w-5" />, accent: "ledger" as Accent, title: "Finance operations", body: "Invoice intake, vendor master and payment agents across email, spreadsheets and ERP.", flagship: true },
  { href: "/solutions/revenue-operations", icon: <Headset className="h-5 w-5" />, accent: "mandate" as Accent, title: "Revenue & customer ops", body: "Lead qualification, CRM updates and service agents, measured per resolved case." },
  { href: "/solutions/people-operations", icon: <Users className="h-5 w-5" />, accent: "lifecycle" as Accent, title: "People operations", body: "Onboarding and HRIS agents handling personal data under strict mandates." },
  { href: "/solutions/software-engineering", icon: <Code2 className="h-5 w-5" />, accent: "scorecard" as Accent, title: "Software engineering", body: "Coding agents measured by cost per merged change and revert rate." },
  { href: "/solutions/financial-services", icon: <Landmark className="h-5 w-5" />, accent: "theta" as Accent, title: "Financial services", body: "Audit-ready agent evidence for DORA, the EU AI Act and internal audit." },
];

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="bg-grid bg-grid-fade pointer-events-none absolute inset-0" aria-hidden="true" />
        <Container className="relative pb-16 pt-14 sm:pb-24 sm:pt-20">
          <Eyebrow className="mb-6">Mandate · Ledger · Scorecard · Lifecycle</Eyebrow>
          <H1 className="max-w-4xl">The accountability plane for AI agents</H1>
          <Lead className="mt-7 max-w-3xl">
            ThetaLayer gives every AI agent in your enterprise a mandate, a ledger and a scorecard — across every vendor and every system of record. See what each agent did, what it cost, and whether it was worth it.
          </Lead>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <ButtonLink href="/book-a-demo">Book a Demo</ButtonLink>
            <ButtonLink href="/platform/how-it-works" variant="secondary">
              How it works
            </ButtonLink>
          </div>
          <div className="mt-16 sm:mt-20">
            <PlaneDiagram />
          </div>
        </Container>
      </section>

      {/* Problem stats */}
      <Section tone="white" className="border-y border-line">
        <Container>
          <SectionHeader
            eyebrow="The gap"
            title="AI agents now spend real money. Almost nobody can say what they did."
            lead="Agents act across email, spreadsheets, CRM and systems of record. The ERP doesn't know an agent was involved; the agent runtime doesn't know what actually changed. You are paying for a digital workforce you can't yet manage."
          />
          <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.value} className="bg-white p-6">
                <div className="text-[44px] font-semibold leading-none tracking-[-0.04em] text-ink">{s.value}</div>
                <p className="mt-4 text-[15px] leading-relaxed text-ink-2">{s.label}</p>
                <SourceNote className="mt-4">{s.source}</SourceNote>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* Pillars */}
      <Section grid>
        <Container>
          <SectionHeader
            align="center"
            eyebrow="One plane · four pillars"
            title="Manage agents like a workforce — across every platform"
            lead="A job description, a timesheet, a performance review and an HR record for every agent. One plane above all your agent vendors, anchored in the systems of record below them."
          />
          <div className="mt-20 space-y-24">
            {PILLARS.map((p, i) => (
              <div key={p.name} className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
                <div className={i % 2 === 1 ? "lg:order-2" : undefined}>
                  <Eyebrow accent={p.accent}>
                    Pillar {p.n} · {p.name}
                  </Eyebrow>
                  <h3 className="mt-4 text-balance text-[28px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">{p.title}</h3>
                  <p className="mt-5 text-[16.5px] leading-relaxed text-muted">{p.body}</p>
                  <CheckList className="mt-6" accent={p.accent} items={p.points} />
                </div>
                <div className={i % 2 === 1 ? "lg:order-1" : undefined}>{p.mock}</div>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* Two-sided evidence */}
      <Section tone="ink" grid>
        <Container>
          <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.05fr]">
            <div>
              <p className="font-mono text-[11.5px] font-medium uppercase tracking-[0.22em] text-[#a99ffb]">Two-sided evidence</p>
              <h2 className="mt-4 text-balance text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[44px]">An agent&apos;s log is a claim. The system of record is the evidence.</h2>
              <p className="mt-6 text-[17px] leading-relaxed text-white/70">
                ThetaLayer matches every action an agent reports against what the ERP, CRM, HRIS, mailbox or approvals system actually recorded. When they disagree — a timeout that really posted, a success that never landed, a change nobody&apos;s agent made — you see it, with the evidence attached.
              </p>
              <dl className="mt-8 grid gap-4 sm:grid-cols-3">
                {[
                  ["Direct reference", "95%", "The agent returned the record's ID"],
                  ["Business key", "85%", "Hashed vendor + invoice number"],
                  ["Time window", "70%", "Identity and timing only"],
                ].map(([k, v, d]) => (
                  <div key={k} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                    <dt className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-white/55">{k}</dt>
                    <dd className="mt-1 text-[24px] font-semibold tracking-tight">{v}</dd>
                    <dd className="mt-1 text-[12.5px] leading-snug text-white/55">{d}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-[13px] text-white/50">Every link carries its method and confidence. Uncertainty is shown, never hidden.</p>
            </div>
            <EvidenceChainMock />
          </div>
        </Container>
      </Section>

      {/* Decisions */}
      <Section>
        <Container>
          <SectionHeader eyebrow="What you can decide" title="Every agent decision, backed by cost per outcome" lead="Built around the decisions a Chief AI Officer and CFO actually make — not around dashboards." />
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {DECISIONS.map((d) => (
              <Card key={d.title} className="flex flex-col">
                <IconTile accent={d.accent}>{d.icon}</IconTile>
                <H3 className="mt-5">{d.title}</H3>
                <ul className="mt-4 flex-1 space-y-2.5 text-[15px] leading-relaxed text-ink-2">
                  {d.items.map((it) => (
                    <li key={it} className="flex gap-2">
                      <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-subtle" />
                      {it}
                    </li>
                  ))}
                </ul>
                <div className="mt-6 border-t border-line pt-4">
                  <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-subtle">Metric</div>
                  <div className="mt-1 text-[14.5px] font-medium text-ink">{d.metric}</div>
                </div>
              </Card>
            ))}
          </div>
          <SourceNote className="mt-6">
            Leaders already measure this: more than 60% of &ldquo;future-built&rdquo; companies rigorously track AI value, against 17% of stagnating ones. — BCG, The Widening AI Value Gap (Sep 2025)
          </SourceNote>
        </Container>
      </Section>

      {/* Data stays yours */}
      <Section tone="white" className="border-y border-line">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <Eyebrow>Your data stays yours</Eyebrow>
              <h2 className="mt-4 text-balance text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[40px]">Read-only. Minimized. Runs where your data lives.</h2>
              <Lead className="mt-5">Credentials and raw records never leave your network. Only minimized, schema-validated evidence reaches the control plane.</Lead>
              <ButtonLink href="/platform/security" variant="ghost" className="mt-7">
                Security & trust
              </ButtonLink>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { icon: <ServerCog className="h-5 w-5" />, title: "Customer-side collector", body: "Runs in your environment with read-only access to agent runtimes and audit logs. Your credentials stay with you." },
                { icon: <EyeOff className="h-5 w-5" />, title: "Minimized by design", body: "IBANs, invoice numbers and message IDs are hashed; email bodies, subjects and cell values are dropped before export." },
                { icon: <Building2 className="h-5 w-5" />, title: "EU-hosted control plane", body: "Frankfurt by default, with tenant isolation at every layer. Other regions on request." },
                { icon: <LockKeyhole className="h-5 w-5" />, title: "Detection before enforcement", body: "Start read-only. Add enforcement only at the tool boundaries you choose, when you're ready." },
              ].map((c) => (
                <div key={c.title} className="rounded-2xl border border-line bg-paper p-5">
                  <IconTile>{c.icon}</IconTile>
                  <div className="mt-4 text-[16px] font-semibold text-ink">{c.title}</div>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{c.body}</p>
                </div>
              ))}
            </div>
          </div>
        </Container>
      </Section>

      {/* Solutions */}
      <Section>
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeader eyebrow="Solutions" title="Start where agents already touch money and records" />
            <ButtonLink href="/pilot" variant="ghost">
              How a pilot works
            </ButtonLink>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SOLUTIONS.map((s) => (
              <Link key={s.href} href={s.href} className="group relative flex flex-col rounded-2xl border border-line bg-white p-6 transition hover:-translate-y-0.5 hover:border-line-2 hover:shadow-[0_18px_40px_-24px_rgba(11,15,26,0.35)]">
                <div className="flex items-center justify-between">
                  <IconTile accent={s.accent}>{s.icon}</IconTile>
                  {s.flagship && <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-ledger">Flagship pilot</span>}
                </div>
                <div className="mt-5 text-[18px] font-semibold tracking-[-0.01em] text-ink">{s.title}</div>
                <p className="mt-2 flex-1 text-[14.5px] leading-relaxed text-muted">{s.body}</p>
                <div className="mt-5 inline-flex items-center gap-1 text-[14px] font-medium text-ink group-hover:text-theta">
                  Explore <ArrowUpRight className="h-4 w-4" />
                </div>
              </Link>
            ))}
            <Link href="/platform/integrations" className="group flex flex-col justify-between rounded-2xl border border-dashed border-line-2 p-6 transition hover:border-ink">
              <IconTile accent="muted">
                <Layers className="h-5 w-5" />
              </IconTile>
              <div>
                <div className="mt-5 text-[18px] font-semibold text-ink">Your workflow isn&apos;t listed?</div>
                <p className="mt-2 text-[14.5px] text-muted">If an agent writes to a system with an audit log, ThetaLayer can account for it.</p>
              </div>
            </Link>
          </div>
        </Container>
      </Section>

      {/* Neutral */}
      <Section tone="paper-2" className="border-y border-line">
        <Container>
          <SectionHeader
            eyebrow="Sits alongside, not instead of"
            title="Neutral by design"
            lead="Vendor control planes govern agents best inside their own ecosystems. Security tools protect the perimeter. ThetaLayer owns the link between what an agent costs and what it produces — across all of them."
          />
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              { title: "Vendor control planes", body: "Microsoft Agent 365, ServiceNow AI Control Tower and platform consoles catalog and control agents inside their ecosystems.", us: "We read across them and reconcile against your systems of record." },
              { title: "AI security tools", body: "Protect against prompt injection, data leakage and risky permissions — and sell to the CISO.", us: "We answer the CFO's and CAIO's question: was it worth it, and did it stay in mandate?" },
              { title: "Observability & APM", body: "Trace latency, errors and token usage inside one application.", us: "We follow the business outcome across systems: posted, approved, paid." },
            ].map((c) => (
              <div key={c.title} className="rounded-2xl border border-line bg-white p-6">
                <div className="text-[16px] font-semibold text-ink">{c.title}</div>
                <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{c.body}</p>
                <div className="mt-5 flex gap-2 border-t border-line pt-4 text-[14px] text-ink-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-theta" />
                  <span>{c.us}</span>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* Pilot */}
      <Section>
        <Container>
          <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr]">
            <div>
              <Eyebrow accent="ledger">The pilot</Eyebrow>
              <h2 className="mt-4 text-balance text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[40px]">Six weeks. Read-only. Success criteria agreed up front.</h2>
              <Lead className="mt-5">One workflow, one agent runtime, two or three systems of record. No changes to your agents.</Lead>
              <div className="mt-8 flex flex-wrap gap-4">
                <ButtonLink href="/book-a-demo">Book a Demo</ButtonLink>
                <ButtonLink href="/pilot" variant="secondary">
                  See the pilot
                </ButtonLink>
              </div>
            </div>
            <div className="grid gap-8 sm:grid-cols-2">
              <Step n="Week 0" title="Connect" accent="mandate">
                Read-only access to one agent runtime and its systems of record.
              </Step>
              <Step n="Week 2" title="Baseline" accent="ledger">
                Every run reconstructed; cost per completed workflow and evidence coverage.
              </Step>
              <Step n="Week 4" title="Mandates" accent="scorecard">
                Draft mandates re-checked against history; top exceptions reviewed with owners.
              </Step>
              <Step n="Week 6" title="Decide" accent="lifecycle">
                Routing, cap and control plan with projected savings — then go or no-go.
              </Step>
            </div>
          </div>
        </Container>
      </Section>

      <CtaBand />
    </>
  );
}
