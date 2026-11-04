import clsx from "clsx";
import type { Metadata } from "next";
import { Bot, Coins, Database, EyeOff, Receipt, Scale, ShieldCheck, Target, Telescope, Workflow } from "lucide-react";
import type { ReactNode } from "react";
import { CtaBand } from "@/components/cta-band";
import { PageHero } from "@/components/page-hero";
import { ComparisonTable } from "@/components/platform/comparison-table";
import { PartialViewsFigure } from "@/components/platform/figures";
import { ACCENT_BG, ACCENT_BORDER, ButtonLink, CheckList, Container, Eyebrow, H3, IconTile, Pill, Section, SectionHeader, SourceNote, type Accent } from "@/components/ui";

export const metadata: Metadata = {
  title: "One plane for every AI agent",
  description:
    "Agents act across systems that each hold part of the answer. ThetaLayer reconciles agent runtimes, systems of record and cost into one mandate, ledger and scorecard per agent — neutral across every vendor.",
  alternates: { canonical: "/platform" },
};

const PROBLEMS: { icon: ReactNode; title: string; body: string }[] = [
  {
    icon: <Workflow className="h-5 w-5" />,
    title: "Agents act across systems",
    body: "One invoice run reads an email, appends a tracker row, checks the vendor in the ERP, posts the invoice and requests an approval. That's five systems, five logs and five different identifiers for one piece of work.",
  },
  {
    icon: <Database className="h-5 w-5" />,
    title: "Systems of record don't know an agent was involved",
    body: "The ERP records a posting by a technical user — or by the clerk whose delegated credentials the agent was using. It can't tell you which run made the change, or who asked for it.",
  },
  {
    icon: <Bot className="h-5 w-5" />,
    title: "Runtimes don't know what actually changed",
    body: "An agent's log records what the agent believes happened. A timeout may have posted the invoice anyway; a reported success may never have landed. Nobody finds out until someone reconciles by hand.",
  },
  {
    icon: <Receipt className="h-5 w-5" />,
    title: "Cost bills don't map to outcomes",
    body: "Token invoices, platform credits and seat licenses arrive monthly, per vendor. None of them says what a completed invoice costs once failures, retries and sub-agents are counted.",
  },
];

const PILLARS: { n: string; accent: Accent; name: string; title: string; body: string; gets: string[]; example: string; roadmap?: boolean }[] = [
  {
    n: "01",
    accent: "mandate",
    name: "Mandate",
    title: "What each agent may do",
    body: "Tools, data, amount thresholds, spend caps, autonomy level and identity rules — written down per agent and versioned.",
    gets: ["A draft mandate per agent, checked against its full history", "Approval thresholds, sensitive-field rules and spend caps", "Autonomy levels from suggest-only to autonomous"],
    example: "Invoices over €10,000 need an approved request before posting.",
  },
  {
    n: "02",
    accent: "ledger",
    name: "Ledger",
    title: "What each agent actually did",
    body: "Every run reconstructed end to end and reconciled against your systems of record — with what it cost and what it touched.",
    gets: ["Each claimed action matched to independent evidence", "Agent, person and credential identified separately", "Metered and allocated cost per run, sub-agents included"],
    example: "Agent reported a timeout; the ERP shows the invoice posted — then the retry posted it again.",
  },
  {
    n: "03",
    accent: "scorecard",
    name: "Scorecard",
    title: "What it produced",
    body: "Cost per completed workflow, straight-through and takeover rates, evidence coverage and mandate compliance — comparable across vendors and versions.",
    gets: ["One set of metric definitions for every vendor", "Regressions tied to the version that caused them", "Routing decisions by task type, not by vendor"],
    example: "€0.70 → €2.40 per completed invoice after v2.4 shipped.",
  },
  {
    n: "04",
    accent: "lifecycle",
    name: "Lifecycle",
    title: "Who owns it",
    body: "A named owner, an autonomy level and a quarterly review for every agent, backed by its scorecard and exception history.",
    gets: ["Named owners and review dates", "Autonomy raised or lowered on track record", "Renew, re-scope or retire as an explicit decision"],
    example: "Quarterly review: renew, re-scope or retire.",
    roadmap: true,
  },
];

const ROLES: { icon: ReactNode; title: string; owns: string; gets: string[]; question: string }[] = [
  {
    icon: <Target className="h-5 w-5" />,
    title: "Chief AI Officer / Head of AI",
    owns: "Owns the return on AI",
    gets: [
      "Every agent, on every platform, in one inventory with cost per outcome",
      "Evidence to scale, renew or retire each agent at review",
      "Build-vs-buy decisions on measured cost, not vendor claims",
    ],
    question: "Which of our agents earn their cost?",
  },
  {
    icon: <Coins className="h-5 w-5" />,
    title: "CFO and finance",
    owns: "Co-signs the spend and the controls",
    gets: [
      "Agent spend allocated to teams, workflows and versions",
      "Cost per completed workflow, including failures and retries",
      "Approval and payment controls evidenced, not asserted",
    ],
    question: "What do we pay per invoice processed — and is it rising?",
  },
  {
    icon: <Workflow className="h-5 w-5" />,
    title: "Operations and shared services",
    owns: "Runs the workflows agents work in",
    gets: [
      "An exception queue with the evidence attached",
      "Straight-through and takeover rates by task type",
      "Each task type routed to the agent that handles it best",
    ],
    question: "Where are people still cleaning up after agents?",
  },
  {
    icon: <ShieldCheck className="h-5 w-5" />,
    title: "Risk, audit and the CISO",
    owns: "Signs off on control and data protection",
    gets: [
      "The agent, person and credential behind every change",
      "Mandate compliance re-checked whenever a rule changes",
      "An audit trail of every human review decision",
    ],
    question: "Did an agent change something it shouldn't have — and who approved it?",
  },
];

const PRINCIPLES: { icon: ReactNode; title: string; body: string }[] = [
  {
    icon: <Scale className="h-5 w-5" />,
    title: "Neutral",
    body: "We don't build agents or sell models. Every vendor is measured with the same definitions, so comparisons between them hold up.",
  },
  {
    icon: <ShieldCheck className="h-5 w-5" />,
    title: "Evidence over assertions",
    body: "An agent's log is a claim. Every metric traces back to records in your own systems, with the link method and confidence shown.",
  },
  {
    icon: <Telescope className="h-5 w-5" />,
    title: "Read-only first",
    body: "Start by observing. Add enforcement later, only at the tool boundaries you choose, once the evidence supports it.",
  },
  {
    icon: <EyeOff className="h-5 w-5" />,
    title: "Privacy by design",
    body: "Sensitive values are hashed or dropped inside your network before anything is sent. Credentials never leave it.",
  },
];

export default function PlatformPage() {
  return (
    <>
      <PageHero
        eyebrow="Why ThetaLayer"
        title="One plane for every agent, vendor and system of record"
        lead="Your agents run on different platforms, act under different identities and write to different systems. ThetaLayer reconciles all of it into one record per agent: what it did, what it cost, and whether it was worth it."
        secondary={{ href: "/platform/how-it-works", label: "How it works" }}
        aside={<PartialViewsFigure />}
      />

      {/* The problem */}
      <Section tone="white" className="border-b border-line">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16">
            <div>
              <SectionHeader
                eyebrow="The problem"
                title="Every system holds part of the answer. None holds all of it."
                lead="Ask who did what, at what cost, with what result — and you get four partial answers from four teams. That's why most organizations still can't say what their agents are worth."
              />
              <div className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2">
                <div className="bg-paper p-5">
                  <div className="text-[36px] font-semibold leading-none tracking-[-0.04em] text-ink">1 in 5</div>
                  <p className="mt-3 text-[14px] leading-relaxed text-ink-2">already limit AI use because of token and running costs</p>
                  <SourceNote className="mt-3">McKinsey, The state of AI in 2026</SourceNote>
                </div>
                <div className="bg-paper p-5">
                  <div className="text-[36px] font-semibold leading-none tracking-[-0.04em] text-ink">21%</div>
                  <p className="mt-3 text-[14px] leading-relaxed text-ink-2">have a mature governance model for autonomous agents</p>
                  <SourceNote className="mt-3">Deloitte, State of AI in the Enterprise 2026</SourceNote>
                </div>
              </div>
            </div>
            <ol className="grid gap-4 sm:grid-cols-2">
              {PROBLEMS.map((p, i) => (
                <li key={p.title} className="flex flex-col rounded-2xl border border-line bg-paper p-6">
                  <div className="flex items-center justify-between">
                    <IconTile accent="muted">{p.icon}</IconTile>
                    <span className="font-mono text-[11px] tracking-[0.16em] text-subtle">0{i + 1}</span>
                  </div>
                  <h3 className="mt-5 text-[18px] font-semibold leading-snug tracking-[-0.015em]">{p.title}</h3>
                  <p className="mt-2.5 text-[14.5px] leading-relaxed text-muted">{p.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </Container>
      </Section>

      {/* Four pillars */}
      <Section grid>
        <Container>
          <SectionHeader
            align="center"
            eyebrow="One plane · four pillars"
            title="A mandate, a ledger and a scorecard for every agent"
            lead="The same four records for every agent, whichever vendor built it and whichever systems it touches."
          />
          <div className="mt-16 grid gap-5 md:grid-cols-2">
            {PILLARS.map((p) => (
              <div key={p.name} className={clsx("flex flex-col overflow-hidden rounded-2xl border bg-white shadow-[0_1px_0_rgba(11,15,26,0.04)]", ACCENT_BORDER[p.accent])}>
                <div className={clsx("h-1 w-full", ACCENT_BG[p.accent])} aria-hidden="true" />
                <div className="flex flex-1 flex-col p-7">
                  <div className="flex items-center justify-between gap-3">
                    <Eyebrow accent={p.accent}>
                      {p.n} · {p.name}
                    </Eyebrow>
                    {p.roadmap && <Pill accent="lifecycle">Roadmap</Pill>}
                  </div>
                  <h3 className="mt-4 text-[26px] font-semibold leading-tight tracking-[-0.025em]">{p.title}</h3>
                  <p className="mt-3 text-[15.5px] leading-relaxed text-muted">{p.body}</p>
                  <div className="mt-6 font-mono text-[10.5px] uppercase tracking-[0.16em] text-subtle">What you get</div>
                  <CheckList className="mt-3 flex-1" accent={p.accent} items={p.gets} />
                  <div className="mt-6 rounded-xl border border-line bg-paper px-4 py-3">
                    <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">Example</div>
                    <p className="mt-1 text-[14.5px] leading-snug text-ink">&ldquo;{p.example}&rdquo;</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <SourceNote className="mt-6 text-center">Examples are from a demo environment with simulated data.</SourceNote>
        </Container>
      </Section>

      {/* Roles */}
      <Section tone="ink" grid>
        <Container>
          <div className="max-w-3xl">
            <p className="font-mono text-[11.5px] font-medium uppercase tracking-[0.22em] text-[#a99ffb]">Who it&apos;s for</p>
            <h2 className="mt-4 text-balance text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[44px]">Built for the people who own the outcome</h2>
            <p className="mt-5 text-[18px] leading-relaxed text-white/70">
              Agent decisions cut across budget, operations and control. ThetaLayer gives each owner the same evidence, framed for the decision they have to make.
            </p>
          </div>
          <div className="mt-14 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {ROLES.map((r) => (
              <div key={r.title} className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.07] text-[#a99ffb]">{r.icon}</div>
                <div className="mt-5 text-[17px] font-semibold leading-snug tracking-[-0.01em]">{r.title}</div>
                <div className="mt-1 font-mono text-[10.5px] uppercase tracking-[0.14em] text-white/50">{r.owns}</div>
                <ul className="mt-5 flex-1 space-y-2.5">
                  {r.gets.map((g) => (
                    <li key={g} className="flex gap-2.5 text-[14px] leading-relaxed text-white/75">
                      <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-[#a99ffb]" />
                      {g}
                    </li>
                  ))}
                </ul>
                <div className="mt-6 border-t border-white/10 pt-4">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/45">The question they can answer</div>
                  <p className="mt-1.5 text-[15px] font-medium leading-snug text-white">&ldquo;{r.question}&rdquo;</p>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* Comparison */}
      <Section>
        <Container>
          <SectionHeader
            eyebrow="How it compares"
            title="Different tools answer different questions"
            lead="Vendor control planes govern agents inside their own ecosystems. Security tools protect them. APM debugs them. ThetaLayer reconciles what every agent did and cost against your systems of record — alongside all of them."
          />
          <div className="mt-12">
            <ComparisonTable />
          </div>
          <SourceNote className="mt-4 max-w-3xl">
            Based on the typical scope of each category; individual products vary. Most enterprises will run several of these side by side — ThetaLayer reads from them rather than replacing them.
          </SourceNote>
          <ButtonLink href="/platform/integrations" variant="ghost" className="mt-8">
            What ThetaLayer reads from and sits alongside
          </ButtonLink>
        </Container>
      </Section>

      {/* Principles */}
      <Section tone="paper-2" className="border-y border-line">
        <Container>
          <SectionHeader eyebrow="Principles" title="How we build it" />
          <div className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {PRINCIPLES.map((p, i) => (
              <div key={p.title} className="border-t-2 border-ink pt-5">
                <div className="flex items-center justify-between text-ink">
                  {p.icon}
                  <span className="font-mono text-[11px] tracking-[0.16em] text-subtle">0{i + 1}</span>
                </div>
                <H3 className="mt-5">{p.title}</H3>
                <p className="mt-2.5 text-[15px] leading-relaxed text-muted">{p.body}</p>
              </div>
            ))}
          </div>
          <div className="mt-12 flex flex-wrap gap-x-8 gap-y-3">
            <ButtonLink href="/platform/how-it-works" variant="ghost">
              How it works
            </ButtonLink>
            <ButtonLink href="/platform/security" variant="ghost">
              Security & trust
            </ButtonLink>
          </div>
        </Container>
      </Section>

      <CtaBand />
    </>
  );
}
