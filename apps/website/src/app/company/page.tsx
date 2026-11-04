import type { Metadata } from "next";
import { ArrowUpRight, CalendarDays, Globe, MapPin, Server, Sprout } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { CtaBand } from "@/components/cta-band";
import { PageHero } from "@/components/page-hero";
import { ThetaAnatomy } from "@/components/platform/figures";
import { ButtonLink, CheckList, Container, Eyebrow, Section, SectionHeader, SourceNote } from "@/components/ui";

export const metadata: Metadata = {
  title: "About",
  description:
    "ThetaLayer is building the accountability plane for AI agents: one record of what each agent did, what it cost and whether it was worth it. Founded in 2026 in Berlin, serving enterprises across Europe, the UK and North America.",
  alternates: { canonical: "/company" },
};

const SHIFTS: { title: string; body: string; stat: string; label: string; source: string; extra?: ReactNode }[] = [
  {
    title: "Agents moved from pilots to production",
    body: "Agents now post invoices, change vendor records and update CRMs without a person checking every step. They run on more platforms each quarter, under their own identities and borrowed ones. Governance hasn't kept pace.",
    stat: "21%",
    label: "have a mature governance model for autonomous agents",
    source: "Deloitte, State of AI in the Enterprise 2026",
  },
  {
    title: "The spend is real. The value is unproven.",
    body: "Token bills, platform credits and seat licenses are growing faster than anyone's ability to tie them to outcomes — and cost is already holding adoption back.",
    stat: "37%",
    label: "of organizations see any EBIT impact from AI — flat on 2025",
    source: "McKinsey, The state of AI in 2026",
    extra: (
      <div className="mt-4 border-t border-line pt-4">
        <div className="text-[22px] font-semibold leading-none tracking-[-0.03em] text-ink">1 in 5</div>
        <p className="mt-2 text-[13.5px] leading-relaxed text-ink-2">already limit AI use because of token and running costs</p>
        <SourceNote className="mt-2">McKinsey, The state of AI in 2026</SourceNote>
      </div>
    ),
  },
  {
    title: "Someone now owns the return",
    body: "AI returns have a named owner, and that owner needs numbers that hold up in front of the CFO. The leaders already measure: more than 60% of “future-built” companies rigorously track AI value, against 17% of stagnating ones.",
    stat: "76%",
    label: "now have a Chief AI Officer",
    source: "IBM Institute for Business Value, CEO Study 2026",
    extra: <SourceNote className="mt-3">Value tracking: BCG, The Widening AI Value Gap (Sep 2025)</SourceNote>,
  },
  {
    title: "Regulation is arriving",
    body: "DORA already applies to financial entities. Both regimes expect organizations to show what automated systems did and who oversaw them — with records, not recollections.",
    stat: "2 Dec 2027",
    label: "EU AI Act human-oversight and logging duties for high-risk uses apply",
    source: "EU AI Act, Regulation (EU) 2024/1689; DORA, Regulation (EU) 2022/2554",
  },
];

const BELIEFS: { title: string; body: string }[] = [
  { title: "An agent's log is a claim.", body: "The system of record is the evidence. Accountability starts where the two are reconciled." },
  { title: "Cost per outcome beats cost per token.", body: "Token prices say little. What a completed invoice costs — failures and retries included — says a lot." },
  { title: "Autonomy is earned.", body: "Agents should gain or lose autonomy on their track record, the way people do." },
  { title: "Neutrality is a feature.", body: "Comparisons only hold if every vendor is measured with the same definitions, by someone who doesn't sell agents." },
  { title: "Observe before you enforce.", body: "Rules written against real history are better rules. Enforcement comes after the evidence." },
  { title: "The safest data is data you never collect.", body: "Minimize at the source, hash what you need to join, and drop the rest." },
];

const FACTS: { icon: ReactNode; k: string; v: string }[] = [
  { icon: <CalendarDays className="h-4 w-4" />, k: "Founded", v: "2026" },
  { icon: <MapPin className="h-4 w-4" />, k: "Based in", v: "Berlin, Germany" },
  { icon: <Globe className="h-4 w-4" />, k: "Serving", v: "Enterprises across Europe, the UK and North America" },
  { icon: <Sprout className="h-4 w-4" />, k: "Stage", v: "Six-week, read-only pilots with design partners" },
  { icon: <Server className="h-4 w-4" />, k: "Hosting", v: "EU control plane (Frankfurt) by default" },
];

export default function CompanyPage() {
  return (
    <>
      <PageHero
        eyebrow="About ThetaLayer"
        title="Every AI agent accountable for what it does — and what it costs"
        lead="ThetaLayer is building the accountability plane for AI agents: one record of what each agent did, what it cost and whether it was worth it, across every vendor and every system of record."
        secondary={{ href: "/contact", label: "Contact us" }}
      >
        <p className="mt-10 font-mono text-[11.5px] uppercase tracking-[0.18em] text-subtle">Founded 2026 · Berlin · Europe, the UK and North America</p>
      </PageHero>

      {/* Mission */}
      <Section tone="white" className="border-b border-line">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-20">
            <div>
              <Eyebrow>Our mission</Eyebrow>
              <p className="mt-5 text-balance text-[30px] font-semibold leading-[1.18] tracking-[-0.025em] text-ink sm:text-[40px]">
                Enterprises are paying for a digital workforce they can&apos;t yet manage. We&apos;re building the layer that lets them.
              </p>
            </div>
            <div className="space-y-5 text-[17px] leading-relaxed text-muted lg:pt-10">
              <p>
                AI agents now read email, update spreadsheets, change CRM records and post to ERPs. They run on a growing number of platforms, under a mix of their own identities and borrowed ones, and they bill by the token, the credit and the seat.
              </p>
              <p>
                Each of those systems keeps its own partial record. None of them can answer the questions a CFO, a Chief AI Officer or an auditor actually asks: what did this agent do, what did it cost, and was it worth it?
              </p>
              <p className="text-ink-2">
                ThetaLayer answers them with evidence — by reconciling what agents claim against what the systems of record show, and attaching the cost to the outcome.
              </p>
            </div>
          </div>
        </Container>
      </Section>

      {/* Why now */}
      <Section grid>
        <Container>
          <SectionHeader eyebrow="Why now" title="Four shifts, arriving at once" />
          <div className="mt-14">
            {SHIFTS.map((s, i) => (
              <div key={s.title} className="grid gap-6 border-t border-line py-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)_minmax(0,0.8fr)] lg:gap-12">
                <div>
                  <div className="font-mono text-[11px] tracking-[0.18em] text-theta">0{i + 1}</div>
                  <h3 className="mt-2 text-balance text-[24px] font-semibold leading-[1.2] tracking-[-0.02em] text-ink">{s.title}</h3>
                </div>
                <p className="text-[16px] leading-relaxed text-muted">{s.body}</p>
                <div className="rounded-2xl border border-line bg-white p-5">
                  <div className="text-[34px] font-semibold leading-none tracking-[-0.04em] text-ink">{s.stat}</div>
                  <p className="mt-3 text-[14px] leading-relaxed text-ink-2">{s.label}</p>
                  <SourceNote className="mt-3">{s.source}</SourceNote>
                  {s.extra}
                </div>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* Beliefs */}
      <Section tone="ink" grid>
        <Container>
          <div className="max-w-3xl">
            <p className="font-mono text-[11.5px] font-medium uppercase tracking-[0.22em] text-[#a99ffb]">What we believe</p>
            <h2 className="mt-4 text-balance text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[44px]">Six convictions behind the product</h2>
          </div>
          <ol className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {BELIEFS.map((b, i) => (
              <li key={b.title} className="bg-ink p-7">
                <div className="font-mono text-[11px] tracking-[0.18em] text-[#a99ffb]">0{i + 1}</div>
                <div className="mt-4 text-[20px] font-semibold leading-snug tracking-[-0.015em]">{b.title}</div>
                <p className="mt-2.5 text-[15px] leading-relaxed text-white/65">{b.body}</p>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      {/* The mark */}
      <Section tone="white" className="border-b border-line">
        <Container>
          <SectionHeader eyebrow="The name" title="Why θ" lead="Our mark is a theta split by a plane — a small picture of what the product does." />
          <div className="mt-14">
            <ThetaAnatomy />
          </div>
        </Container>
      </Section>

      {/* Where we are */}
      <Section>
        <Container>
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
            <div>
              <SectionHeader
                eyebrow="Where we are"
                title="Early, focused, and working with design partners"
                lead="We run six-week, read-only pilots with design partners, starting where agents already touch money and records — accounts-payable invoice processing first."
              />
              <dl className="mt-10 divide-y divide-line border-y border-line">
                {FACTS.map((f) => (
                  <div key={f.k} className="grid grid-cols-[130px_minmax(0,1fr)] items-baseline gap-4 py-3.5">
                    <dt className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-subtle">
                      <span className="translate-y-[2px] text-muted">{f.icon}</span>
                      {f.k}
                    </dt>
                    <dd className="text-[15.5px] text-ink">{f.v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="flex flex-col rounded-2xl border border-line bg-white p-7">
              <Eyebrow accent="ledger">Design partners</Eyebrow>
              <div className="mt-4 text-[24px] font-semibold leading-tight tracking-[-0.02em] text-ink">What a good design partner brings</div>
              <CheckList
                className="mt-6 flex-1"
                accent="ledger"
                items={[
                  "Agents in production that act on at least one system of record",
                  "A Chief AI Officer or Head of AI as sponsor",
                  "An operational champion — a Finance Ops lead or VP Engineering",
                  "A CFO co-signer for the success criteria, agreed up front",
                ]}
              />
              <div className="mt-8 border-t border-line pt-5">
                <ButtonLink href="/pilot" variant="ghost">
                  How the pilot works
                </ButtonLink>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      {/* Talk to us */}
      <Section tone="paper-2" className="border-y border-line">
        <Container>
          <SectionHeader eyebrow="Talk to us" title="Two ways to get in touch" />
          <div className="mt-12 grid gap-4 md:grid-cols-2">
            {[
              {
                href: "/book-a-demo",
                eyebrow: "Evaluating ThetaLayer",
                title: "Book a Demo",
                body: "A 30-minute walkthrough on a real workflow — mandates, evidence and cost per outcome — and a scoped pilot if it fits.",
                dark: true,
              },
              {
                href: "/contact",
                eyebrow: "Everything else",
                title: "Contact",
                body: "Partnerships, press, research collaborations and any other questions.",
                dark: false,
              },
            ].map((c) => (
              <Link
                key={c.href}
                href={c.href}
                className={
                  c.dark
                    ? "group relative flex flex-col overflow-hidden rounded-2xl bg-ink p-7 text-white transition hover:-translate-y-0.5"
                    : "group relative flex flex-col rounded-2xl border border-line bg-white p-7 transition hover:-translate-y-0.5 hover:border-line-2 hover:shadow-[0_18px_40px_-24px_rgba(11,15,26,0.35)]"
                }
              >
                <span className={c.dark ? "font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#a99ffb]" : "font-mono text-[10.5px] uppercase tracking-[0.18em] text-subtle"}>{c.eyebrow}</span>
                <span className="mt-4 flex items-center justify-between gap-4 text-[26px] font-semibold tracking-[-0.02em]">
                  {c.title}
                  <ArrowUpRight className={c.dark ? "h-6 w-6 text-[#a99ffb] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" : "h-6 w-6 text-subtle transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-theta"} />
                </span>
                <span className={c.dark ? "mt-2 text-[15.5px] leading-relaxed text-white/70" : "mt-2 text-[15.5px] leading-relaxed text-muted"}>{c.body}</span>
              </Link>
            ))}
          </div>
        </Container>
      </Section>

      <CtaBand title="See what your agents did — and what it cost." />
    </>
  );
}
