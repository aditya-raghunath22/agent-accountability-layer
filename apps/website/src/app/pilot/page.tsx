import clsx from "clsx";
import {
  ArrowUpRight,
  BadgeCheck,
  Building2,
  Check,
  Clock,
  Database,
  EyeOff,
  FileCheck,
  FileText,
  Flag,
  Gauge,
  KeyRound,
  Layers,
  ListChecks,
  LockKeyhole,
  Plug,
  Route,
  ScrollText,
  ServerCog,
  Signature,
  UserCheck,
  Users,
  Workflow,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { CtaBand } from "@/components/cta-band";
import { Faq } from "@/components/faq";
import { PageHero } from "@/components/page-hero";
import { SolutionCard } from "@/components/solutions/solution-card";
import { ACCENT_BG, ACCENT_TEXT, ButtonLink, Container, Eyebrow, H3, IconTile, Lead, Section, SectionHeader, SourceNote, type Accent } from "@/components/ui";
import { SOLUTIONS } from "@/content/solutions";
import { SITE } from "@/lib/site";

const TITLE = "The pilot";
const DESCRIPTION =
  "A six-week, read-only pilot on one AI agent workflow: every run reconstructed, a cost-per-outcome baseline, draft mandates, and a routing, cap and control plan — with success criteria agreed up front. Paid, and credited to the annual contract.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/pilot" },
  openGraph: { type: "website", siteName: SITE.name, locale: "en_US", url: "/pilot", title: `${TITLE} · ${SITE.name}`, description: DESCRIPTION, images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "ThetaLayer — the accountability plane for AI agents" }] },
  twitter: { card: "summary_large_image", title: `${TITLE} · ${SITE.name}`, description: DESCRIPTION, images: ["/opengraph-image"] },
};

const AT_A_GLANCE: [string, string][] = [
  ["Duration", "Six weeks"],
  ["Scope", "One workflow · one agent runtime"],
  ["Systems", "Two or three systems of record"],
  ["Access", "Read-only. No changes to your agents"],
  ["Data", "Minimized in your network · EU-hosted"],
  ["Commercial", "Paid, credited to the annual contract"],
  ["Exit", "Criteria missed? You walk away"],
];

const SCOPE: { icon: ReactNode; title: string; body: string }[] = [
  { icon: <Workflow className="h-5 w-5" />, title: "One workflow", body: "A single agent workflow with a countable outcome — invoices posted, leads qualified, joiners onboarded, changes merged." },
  { icon: <ServerCog className="h-5 w-5" />, title: "One agent runtime", body: "An in-house orchestrator or one vendor agent platform. Sub-agents it delegates to are included." },
  { icon: <Database className="h-5 w-5" />, title: "Two or three systems of record", body: "The systems the agent writes to — for example ERP, mailbox and approvals — read through their audit logs." },
  { icon: <LockKeyhole className="h-5 w-5" />, title: "Read-only", body: "Detection, not enforcement. Nothing is blocked, rerouted or changed while the pilot runs." },
];

const NOT_IN_SCOPE = ["Changes to your agents, prompts or workflows", "Enforcement or blocking at any tool boundary", "A proxy in front of your agents", "Raw records or credentials leaving your network"];

type Milestone = { week: string; n: string; title: string; accent: Accent; icon: ReactNode; body: string; deliverables: string[] };

const MILESTONES: Milestone[] = [
  {
    week: "Week 0",
    n: "0",
    title: "Connect",
    accent: "mandate",
    icon: <Plug className="h-4 w-4" />,
    body: "The collector is installed in your network with read-only access to one agent runtime and two or three systems of record. Success criteria are signed off.",
    deliverables: ["Signed success criteria", "Collector running read-only", "Data-minimization settings reviewed with security"],
  },
  {
    week: "Week 2",
    n: "2",
    title: "Baseline",
    accent: "ledger",
    icon: <Gauge className="h-4 w-4" />,
    body: "Every run in the window is reconstructed end to end and linked to its evidence. The first scorecard goes to your sponsor.",
    deliverables: ["Cost per completed workflow", "Straight-through and takeover rates", "Evidence coverage by source"],
  },
  {
    week: "Week 4",
    n: "4",
    title: "Mandates",
    accent: "scorecard",
    icon: <ListChecks className="h-4 w-4" />,
    body: "Draft mandates for each agent are re-checked against the full history. The top exceptions are reviewed with their owners.",
    deliverables: ["Draft mandate per agent", "Exception review with owners", "Audit trail of review decisions"],
  },
  {
    week: "Week 6",
    n: "6",
    title: "Decide",
    accent: "lifecycle",
    icon: <Flag className="h-4 w-4" />,
    body: "A routing, cap and control plan with projected savings, judged against the criteria you signed in week 0. Then go or no-go.",
    deliverables: ["Routing, cap and control plan", "Projected savings, labeled as modeled", "Go / no-go against the criteria"],
  },
];

const DELIVERABLES: { icon: ReactNode; title: string; body: string }[] = [
  { icon: <Gauge className="h-5 w-5" />, title: "Baseline report", body: "Cost per completed workflow, straight-through and takeover rates and evidence coverage for every agent in scope — with the metric definitions behind them." },
  { icon: <ScrollText className="h-5 w-5" />, title: "Reconstructed runs", body: "Every run in the pilot window rebuilt end to end, each step linked to its system-of-record evidence with a method and confidence." },
  { icon: <FileText className="h-5 w-5" />, title: "Draft mandates", body: "A versioned mandate per agent — tools, data, thresholds, spend caps, identity — already re-checked against the full history." },
  { icon: <UserCheck className="h-5 w-5" />, title: "Exception review", body: "The highest-severity findings reviewed with their owners, each decision kept in an audit trail." },
  { icon: <Route className="h-5 w-5" />, title: "Routing, cap and control plan", body: "Which tasks go to which agent, where to set spend caps and which controls to enforce first — with projected savings labeled as modeled." },
  { icon: <BadgeCheck className="h-5 w-5" />, title: "Go / no-go", body: "A written recommendation measured against the success criteria you signed off in week 0." },
];

const CRITERIA: { criterion: string; measure: string; target: string }[] = [
  { criterion: "Agent spend at equal output", measure: "Cost per completed workflow, at the same volume and task mix", target: "Reduction you set" },
  { criterion: "Control findings", measure: "A defined set of exceptions found and reviewed with owners", target: "Findings list agreed" },
  { criterion: "Evidence coverage", measure: "Share of agent-claimed actions confirmed in a system of record", target: "Threshold you set" },
];

const PEOPLE: { icon: ReactNode; role: string; who: string; body: string }[] = [
  { icon: <Users className="h-5 w-5" />, role: "Sponsor", who: "Chief AI Officer or Head of AI", body: "Owns the decision at week 6 and the agent portfolio it affects." },
  { icon: <Workflow className="h-5 w-5" />, role: "Operational champion", who: "e.g. Finance Ops lead or VP Engineering", body: "Knows the workflow, joins the weekly check-ins and reviews exceptions with owners." },
  { icon: <Signature className="h-5 w-5" />, role: "Co-signer", who: "CFO or finance leadership", body: "Agrees the success criteria up front and signs the go / no-go." },
];

const SECURITY: { icon: ReactNode; title: string; body: string }[] = [
  { icon: <ServerCog className="h-5 w-5" />, title: "Collector in your network", body: "Runs in your environment with read-only access. Your credentials stay with you, and you can revoke access at any time." },
  { icon: <EyeOff className="h-5 w-5" />, title: "Minimized events", body: "Identifiers such as IBANs, invoice numbers and message IDs are hashed; email bodies, subjects and cell values are dropped before export." },
  { icon: <Building2 className="h-5 w-5" />, title: "EU-hosted control plane", body: "Frankfurt by default, with tenant isolation at every layer. Other regions on request." },
  { icon: <KeyRound className="h-5 w-5" />, title: "DPA before access", body: "Security documentation and a data processing agreement are available on request. The DPA is signed before any access is granted." },
];

const FAQ_ITEMS = [
  {
    q: "What does the pilot cost?",
    a: "It's a paid pilot, scoped to your workflow, and the fee is credited to the annual contract if you continue. We share commercial terms when we scope the pilot with you.",
  },
  {
    q: "Do you need write access or changes to our agents?",
    a: "No. The pilot is read-only: we read agent traces or platform exports and the audit logs of two or three systems of record. Your agents keep running exactly as they do today.",
  },
  {
    q: "What happens if the success criteria aren't met?",
    a: "You walk away with no further commitment. The criteria are agreed and signed off in week 0, and the week-6 go / no-go is judged against them, not against a demo.",
  },
  {
    q: "How much of our team's time does it take?",
    a: "Typically two to four hours a week from the workflow owner, plus time from IT or security to set up read-only access in week 0, and short reviews with your sponsor at weeks 2, 4 and 6.",
  },
  {
    q: "Which workflow should we start with?",
    a: "One where agents already write to a system of record with an audit log, the unit of work is countable and there's a named owner. Accounts-payable invoice processing is our flagship; CRM lead handling, employee onboarding and coding agents also work well.",
  },
  {
    q: "What data leaves our network during the pilot?",
    a: "Only minimized, schema-validated events. The collector runs inside your network; sensitive values such as IBANs, invoice numbers and message IDs are hashed, and email bodies and cell values are dropped before export. The control plane is EU-hosted in Frankfurt by default, and the DPA is signed before any access.",
  },
];

function AtAGlance() {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_50px_-28px_rgba(11,15,26,0.35)]">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-paper/60 px-5 py-3">
        <span className="text-[13px] font-semibold text-ink">The pilot at a glance</span>
        <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-subtle">6 weeks</span>
      </div>
      <div className="grid grid-cols-4 gap-px border-b border-line bg-line">
        {MILESTONES.map((m) => (
          <div key={m.week} className="bg-white px-3 py-3">
            <div className={clsx("h-1 w-full rounded-full", ACCENT_BG[m.accent])} />
            <div className={clsx("mt-2.5 font-mono text-[9.5px] uppercase tracking-[0.14em]", ACCENT_TEXT[m.accent])}>{m.week}</div>
            <div className="text-[13px] font-semibold text-ink">{m.title}</div>
          </div>
        ))}
      </div>
      <dl className="divide-y divide-line">
        {AT_A_GLANCE.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[110px_1fr] gap-4 px-5 py-2.5">
            <dt className="pt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-subtle">{k}</dt>
            <dd className="text-[14px] font-medium text-ink-2">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Timeline() {
  return (
    <ol className="grid gap-10 lg:grid-cols-4 lg:gap-0">
      {MILESTONES.map((m, i) => {
        const next = MILESTONES[i + 1];
        return (
          <li key={m.week} className="relative flex flex-col lg:pr-5">
            {/* Track: node, then a two-week segment to the next milestone */}
            <div className="flex items-center">
              <span className={clsx("relative z-10 grid h-11 w-11 shrink-0 place-items-center rounded-full text-white ring-[6px] ring-paper", ACCENT_BG[m.accent])}>{m.icon}</span>
              {next ? (
                <div className="relative ml-3 hidden flex-1 lg:block" aria-hidden="true">
                  <div className={clsx("h-[3px] rounded-full bg-linear-to-r opacity-70", GRADIENT[m.accent], GRADIENT_TO[next.accent])} />
                  <span className="absolute left-1/2 top-2 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">2 weeks</span>
                </div>
              ) : (
                <span className="ml-3 hidden rounded-full border border-lifecycle/30 bg-lifecycle-soft px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-lifecycle lg:inline-flex">Go / no-go</span>
              )}
            </div>
            <div className="mt-5 flex items-baseline gap-3">
              <span className={clsx("font-mono text-[12px] font-medium uppercase tracking-[0.2em]", ACCENT_TEXT[m.accent])}>{m.week}</span>
            </div>
            <div className="mt-1 text-[24px] font-semibold tracking-[-0.02em] text-ink">{m.title}</div>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">{m.body}</p>
            <div className="mt-5 flex-1 rounded-2xl border border-line bg-white p-4">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">Deliverables</div>
              <ul className="mt-3 space-y-2">
                {m.deliverables.map((d) => (
                  <li key={d} className="flex gap-2.5 text-[14px] leading-snug text-ink-2">
                    <Check className={clsx("mt-0.5 h-3.5 w-3.5 shrink-0", ACCENT_TEXT[m.accent])} strokeWidth={3} />
                    {d}
                  </li>
                ))}
              </ul>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

const GRADIENT: Record<Accent, string> = {
  theta: "from-theta",
  mandate: "from-mandate",
  ledger: "from-ledger",
  scorecard: "from-scorecard",
  lifecycle: "from-lifecycle",
  muted: "from-subtle",
};
const GRADIENT_TO: Record<Accent, string> = {
  theta: "to-theta",
  mandate: "to-mandate",
  ledger: "to-ledger",
  scorecard: "to-scorecard",
  lifecycle: "to-lifecycle",
  muted: "to-subtle",
};

function CriteriaSheet() {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_50px_-28px_rgba(11,15,26,0.35)]">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-paper/60 px-5 py-3">
        <span className="flex items-center gap-2 text-[13px] font-semibold text-ink">
          <FileCheck className="h-4 w-4 text-theta" /> Pilot success criteria
        </span>
        <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-subtle">Signed off · Week 0</span>
      </div>
      <div className="hidden grid-cols-[1fr_1.4fr_0.8fr] gap-4 border-b border-line px-5 py-2 font-mono text-[9.5px] uppercase tracking-[0.16em] text-subtle sm:grid">
        <span>Criterion</span>
        <span>Measured by</span>
        <span>Target</span>
      </div>
      <ul className="divide-y divide-line">
        {CRITERIA.map((c) => (
          <li key={c.criterion} className="grid gap-1 px-5 py-3.5 sm:grid-cols-[1fr_1.4fr_0.8fr] sm:gap-4">
            <span className="text-[14px] font-semibold text-ink">{c.criterion}</span>
            <span className="text-[13.5px] leading-relaxed text-muted">{c.measure}</span>
            <span className="font-mono text-[11.5px] text-mandate sm:pt-0.5">{c.target}</span>
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-3 gap-4 border-t border-line bg-paper/60 px-5 py-4">
        {["Sponsor · Head of AI", "Co-signer · CFO", "ThetaLayer"].map((s) => (
          <div key={s}>
            <div className="h-6 border-b border-dashed border-line-2" />
            <div className="mt-1.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-subtle">{s}</div>
          </div>
        ))}
      </div>
      <div className="border-t border-line px-5 py-2 font-mono text-[9.5px] uppercase tracking-[0.14em] text-subtle">Example criteria · yours are set during scoping</div>
    </div>
  );
}

export default function PilotPage() {
  return (
    <>
      <PageHero
        eyebrow="The pilot"
        title="A six-week, read-only pilot on one agent workflow"
        lead="Connect one agent runtime and the systems of record it writes to. In six weeks you'll know what the agent did, what each completed workflow cost, and which routing, caps and controls to put in place — measured against success criteria you set before we start."
        accent="ledger"
        secondary={{ href: "/platform/how-it-works", label: "How it works" }}
        aside={<AtAGlance />}
      />

      {/* Scope */}
      <Section tone="white" className="border-b border-line">
        <Container>
          <SectionHeader eyebrow="What's in scope" accent="ledger" title="Narrow enough to set up quickly. Real enough to decide on." lead="A tight scope keeps security review short and the baseline clean. Everything runs alongside your agents; nothing sits in front of them." />
          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SCOPE.map((c) => (
              <div key={c.title} className="rounded-2xl border border-line bg-paper p-6">
                <IconTile accent="ledger">{c.icon}</IconTile>
                <div className="mt-5 text-[17px] font-semibold tracking-[-0.01em] text-ink">{c.title}</div>
                <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{c.body}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-dashed border-line-2 px-6 py-5 lg:flex-row lg:items-center lg:gap-10">
            <div className="shrink-0 font-mono text-[10.5px] uppercase tracking-[0.18em] text-subtle">Not in the pilot</div>
            <ul className="flex flex-wrap gap-x-8 gap-y-2">
              {NOT_IN_SCOPE.map((n) => (
                <li key={n} className="flex items-center gap-2 text-[14px] text-ink-2">
                  <span className="h-px w-3 bg-subtle" />
                  {n}
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </Section>

      {/* Timeline */}
      <Section grid>
        <Container>
          <SectionHeader
            align="center"
            eyebrow="Timeline"
            accent="ledger"
            title="Connect, baseline, mandates, decide"
            lead="Four milestones, two weeks apart. Each one ends with something you can hold — a scorecard, a mandate, a plan."
          />
          <div className="mt-16">
            <Timeline />
          </div>
          <div className="mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[14px] text-muted">
            <span className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-subtle" /> Weekly check-ins with your champion
            </span>
            <span className="flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-subtle" /> Shared exception queue from week 2
            </span>
            <span className="flex items-center gap-2">
              <LockKeyhole className="h-4 w-4 text-subtle" /> No changes to your agents
            </span>
          </div>
        </Container>
      </Section>

      {/* Deliverables */}
      <Section tone="ink" grid>
        <Container>
          <div className="max-w-3xl">
            <p className="font-mono text-[11.5px] font-medium uppercase tracking-[0.22em] text-[#a99ffb]">Deliverables</p>
            <h2 className="mt-4 text-balance text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[44px]">What you walk away with — whatever you decide</h2>
            <p className="mt-6 text-[17px] leading-relaxed text-white/70">Six artefacts, each traceable to the runs and records behind it. They&apos;re yours whether the answer at week 6 is go or no-go.</p>
          </div>
          <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {DELIVERABLES.map((d, i) => (
              <div key={d.title} className="bg-ink p-6">
                <div className="flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.06] text-[#a99ffb]">{d.icon}</span>
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-white/40">D{String(i + 1).padStart(2, "0")}</span>
                </div>
                <div className="mt-5 text-[17px] font-semibold tracking-[-0.01em]">{d.title}</div>
                <p className="mt-2 text-[14.5px] leading-relaxed text-white/60">{d.body}</p>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* Success criteria */}
      <Section tone="paper-2" className="border-b border-line">
        <Container>
          <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.15fr]">
            <div>
              <Eyebrow accent="lifecycle">Success criteria</Eyebrow>
              <h2 className="mt-4 text-balance text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[44px]">Agreed up front. If we miss them, you walk away.</h2>
              <Lead className="mt-5">
                Before any access is granted, we agree in writing what the pilot has to show — and your sponsor and CFO sign it. The week-6 decision is judged against those criteria, not against a demo.
              </Lead>
            </div>
            <CriteriaSheet />
          </div>
        </Container>
      </Section>

      {/* What we need from you */}
      <Section>
        <Container>
          <SectionHeader eyebrow="What we need from you" accent="ledger" title="Three people, read-only access and a few hours a week" />
          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {PEOPLE.map((p) => (
              <div key={p.role} className="flex flex-col rounded-2xl border border-line bg-white p-6">
                <IconTile accent="mandate">{p.icon}</IconTile>
                <div className="mt-5 font-mono text-[10.5px] uppercase tracking-[0.16em] text-mandate">{p.role}</div>
                <H3 className="mt-1.5 text-[18px]">{p.who}</H3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{p.body}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="flex gap-4 rounded-2xl border border-line bg-white p-6">
              <IconTile accent="scorecard">
                <KeyRound className="h-5 w-5" />
              </IconTile>
              <div>
                <div className="text-[17px] font-semibold tracking-[-0.01em] text-ink">Read-only access</div>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted">To one agent runtime and two or three systems of record, set up by your IT or platform team in week 0. You hold the credentials.</p>
              </div>
            </div>
            <div className="flex gap-4 rounded-2xl border border-line bg-white p-6">
              <IconTile accent="scorecard">
                <Clock className="h-5 w-5" />
              </IconTile>
              <div>
                <div className="text-[17px] font-semibold tracking-[-0.01em] text-ink">A few hours a week</div>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted">Typically two to four hours of owner time per week — mostly reviewing exceptions and draft mandates with us.</p>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      {/* Security */}
      <Section tone="white" className="border-y border-line">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <Eyebrow>Security during the pilot</Eyebrow>
              <h2 className="mt-4 text-balance text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[40px]">Your data stays in your network. Evidence leaves minimized.</h2>
              <Lead className="mt-5">The pilot runs on the same two-plane architecture as production, so your security review covers what you&apos;d deploy.</Lead>
              <ButtonLink href="/platform/security" variant="ghost" className="mt-7">
                Security & trust
              </ButtonLink>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {SECURITY.map((c) => (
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

      {/* Commercial */}
      <Section>
        <Container>
          <div className="grid overflow-hidden rounded-3xl border border-line bg-white lg:grid-cols-[1.1fr_1fr]">
            <div className="p-8 sm:p-12">
              <Eyebrow accent="ledger">Commercial</Eyebrow>
              <h2 className="mt-4 text-balance text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[40px]">Paid pilot, credited to the annual contract</h2>
              <p className="mt-5 text-[17px] leading-relaxed text-muted">
                A paid pilot keeps both sides focused on a decision. If you go ahead, the pilot fee is credited to your annual contract. If the success criteria aren&apos;t met, you walk away with no further commitment.
              </p>
              <ButtonLink href="/book-a-demo" className="mt-8">
                Book a Demo
              </ButtonLink>
            </div>
            <div className="border-t border-line bg-paper p-8 sm:p-12 lg:border-l lg:border-t-0">
              <div className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-subtle">After week 6</div>
              <div className="mt-6 space-y-5">
                <div className="rounded-2xl border border-scorecard/30 bg-white p-5">
                  <div className="flex items-center gap-2 text-[15px] font-semibold text-ink">
                    <span className="h-2 w-2 rounded-full bg-scorecard" /> Go
                  </div>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-muted">The pilot rolls into an annual contract with the fee credited. You choose the next workflows and, when you&apos;re ready, where to add enforcement at tool boundaries.</p>
                </div>
                <div className="rounded-2xl border border-line-2 bg-white p-5">
                  <div className="flex items-center gap-2 text-[15px] font-semibold text-ink">
                    <span className="h-2 w-2 rounded-full bg-subtle" /> No-go
                  </div>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-muted">You keep the deliverables, remove the collector and revoke access. Data handling after the pilot follows the DPA.</p>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      {/* Recommended first workflows */}
      <Section tone="paper-2" className="border-y border-line">
        <Container>
          <SectionHeader eyebrow="Recommended first workflows" accent="ledger" title="Where pilots start" lead="Each of these has a countable outcome and a system of record with an audit log — the two things a clean baseline needs." />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SOLUTIONS.map((s) => (
              <SolutionCard key={s.slug} solution={s} detail="pilot" />
            ))}
            <Link href="/book-a-demo" className="group flex flex-col justify-between rounded-2xl border border-dashed border-line-2 p-6 transition hover:border-ink">
              <IconTile accent="muted">
                <Layers className="h-5 w-5" />
              </IconTile>
              <div className="mt-8">
                <div className="text-[18px] font-semibold text-ink">Another workflow in mind?</div>
                <p className="mt-2 text-[14.5px] leading-relaxed text-muted">If an agent writes to a system with an audit log, we can scope a pilot around it.</p>
                <div className="mt-5 inline-flex items-center gap-1 text-[14px] font-medium text-ink group-hover:text-theta">
                  Talk to us <ArrowUpRight className="h-4 w-4" />
                </div>
              </div>
            </Link>
          </div>
          <SourceNote className="mt-6">Connector availability for your systems is confirmed during pilot scoping.</SourceNote>
        </Container>
      </Section>

      {/* FAQ */}
      <Section tone="white" className="border-b border-line">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr]">
            <SectionHeader eyebrow="FAQ" accent="ledger" title="Questions about the pilot" />
            <Faq items={FAQ_ITEMS} plainAnswers={FAQ_ITEMS.map((f) => f.a)} />
          </div>
        </Container>
      </Section>

      <CtaBand
        title="Scope a pilot around your agents."
        body="Book a 30-minute walkthrough. We'll reconstruct a workflow end to end, then agree the scope and success criteria for six weeks on yours."
        secondary={{ href: "/platform/how-it-works", label: "How it works" }}
      />
    </>
  );
}
