import clsx from "clsx";
import { ArrowRight, Check, Scale, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CtaBand } from "@/components/cta-band";
import { Faq } from "@/components/faq";
import { PageHero } from "@/components/page-hero";
import { SolutionVisual } from "@/components/solutions/solution-visual";
import { WorkflowDiagram } from "@/components/solutions/workflow-diagram";
import { ACCENT_BG, ACCENT_TEXT, ButtonLink, Card, CheckList, Container, Eyebrow, H3, Lead, Section, SectionHeader, SourceNote, type Accent } from "@/components/ui";
import { getSolution, SOLUTIONS, type Pillar } from "@/content/solutions";
import { SITE } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return SOLUTIONS.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/solutions/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const solution = getSolution(slug);
  if (!solution) return {};
  const url = `/solutions/${solution.slug}`;
  const title = `${solution.seo.title} · ${SITE.name}`;
  return {
    title: solution.seo.title,
    description: solution.seo.description,
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: SITE.name, locale: "en_US", url, title, description: solution.seo.description, images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "ThetaLayer — the accountability plane for AI agents" }] },
    twitter: { card: "summary_large_image", title, description: solution.seo.description, images: ["/opengraph-image"] },
  };
}

const PILLAR_NAME: Record<Pillar, string> = { mandate: "Mandate", ledger: "Ledger", scorecard: "Scorecard" };

const MANDATE_MECHANICS = [
  "Versioned: edit a rule and every historical run is re-checked",
  "Detection first: breaches become exceptions for a named owner",
  "Enforcement later, only at the tool boundaries you choose",
];

const PILOT_WEEKS: { week: string; title: string; accent: Accent }[] = [
  { week: "Week 0", title: "Connect", accent: "mandate" },
  { week: "Week 2", title: "Baseline", accent: "ledger" },
  { week: "Week 4", title: "Mandates", accent: "scorecard" },
  { week: "Week 6", title: "Decide", accent: "lifecycle" },
];

export default async function SolutionPage({ params }: PageProps<"/solutions/[slug]">) {
  const { slug } = await params;
  const s = getSolution(slug);
  if (!s) notFound();

  const others = SOLUTIONS.filter((o) => o.slug !== s.slug);

  return (
    <>
      <PageHero
        eyebrow={s.hero.eyebrow}
        title={s.hero.title}
        lead={s.hero.lead}
        accent={s.accent}
        secondary={{ href: "/pilot", label: "See the pilot" }}
        aside={<SolutionVisual visual={s.hero.visual} />}
      >
        <div className="mt-10">
          <div className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-subtle">Evidence from</div>
          <ul className="mt-3 flex flex-wrap gap-2">
            {s.hero.systems.map((sys) => (
              <li key={sys} className="rounded-full border border-line bg-white px-3 py-1 text-[12.5px] text-ink-2">
                {sys}
              </li>
            ))}
          </ul>
        </div>
      </PageHero>

      {/* The workflow */}
      <Section tone="white" className="border-b border-line">
        <Container>
          <SectionHeader eyebrow="The workflow" accent={s.accent} title={s.workflow.title} lead={s.workflow.lead} />
          <div className="mt-14">
            <WorkflowDiagram steps={s.workflow.steps} note={s.workflow.note} />
          </div>
        </Container>
      </Section>

      {/* What ThetaLayer shows you */}
      <Section grid>
        <Container>
          <SectionHeader eyebrow="What ThetaLayer shows you" accent={s.accent} title={s.findings.title} lead={s.findings.lead} />
          <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {s.findings.items.map((f) => (
              <Card key={f.title} className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className={clsx("h-1.5 w-1.5 rounded-full", ACCENT_BG[f.pillar])} />
                  <span className={clsx("font-mono text-[10.5px] font-medium uppercase tracking-[0.16em]", ACCENT_TEXT[f.pillar])}>
                    {PILLAR_NAME[f.pillar]} · {f.label}
                  </span>
                </div>
                <H3 className="mt-4 text-[18.5px]">{f.title}</H3>
                <p className="mt-2.5 flex-1 text-[14.5px] leading-relaxed text-muted">{f.body}</p>
                <div className="mt-5 rounded-xl bg-paper-2 px-3.5 py-2.5">
                  <div className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-subtle">Evidence</div>
                  <div className="mt-1 text-[12.5px] leading-relaxed text-ink-2">{f.evidence}</div>
                </div>
              </Card>
            ))}
          </div>
          <SourceNote className="mt-6">{s.findings.note}</SourceNote>

          {s.findings.spotlights && s.findings.spotlights.length > 0 && (
            <div className="mt-24 space-y-24">
              {s.findings.spotlights.map((sp, i) => (
                <div key={sp.title} className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
                  <div className={i % 2 === 1 ? "lg:order-2" : undefined}>
                    <Eyebrow accent={sp.accent}>{sp.eyebrow}</Eyebrow>
                    <h3 className="mt-4 text-balance text-[28px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">{sp.title}</h3>
                    <p className="mt-5 text-[16.5px] leading-relaxed text-muted">{sp.body}</p>
                    <CheckList className="mt-6" accent={sp.accent} items={sp.points} />
                  </div>
                  <div className={i % 2 === 1 ? "lg:order-1" : undefined}>
                    <SolutionVisual visual={sp.visual} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Container>
      </Section>

      {/* Regulation and audit (industry pages) */}
      {s.frameworks && (
        <Section tone="white" className="border-y border-line">
          <Container>
            <SectionHeader eyebrow="Regulation and audit" accent={s.accent} title={s.frameworks.title} lead={s.frameworks.lead} />
            <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {s.frameworks.items.map((f) => (
                <div key={f.name} className="flex flex-col rounded-2xl border border-line bg-paper p-6">
                  <div className={clsx("font-mono text-[11.5px] font-medium uppercase tracking-[0.18em]", ACCENT_TEXT[s.accent])}>{f.name}</div>
                  <p className="mt-3 flex-1 text-[14.5px] leading-relaxed text-muted">{f.context}</p>
                  <div className="mt-5 flex gap-2 border-t border-line pt-4 text-[14px] leading-relaxed text-ink-2">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-theta" />
                    <span>{f.support}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-8 flex gap-3 rounded-2xl border border-theta/25 bg-theta-soft/60 px-5 py-4 text-[14.5px] leading-relaxed text-ink-2">
              <Scale className="mt-0.5 h-4 w-4 shrink-0 text-theta" />
              <span>{s.frameworks.note}</span>
            </div>
            {s.frameworks.sources && <SourceNote className="mt-4">{s.frameworks.sources}</SourceNote>}
          </Container>
        </Section>
      )}

      {/* Mandates that fit this work */}
      <Section tone="ink" grid>
        <Container>
          <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-start lg:gap-16">
            <div className="lg:sticky lg:top-28">
              <p className="font-mono text-[11.5px] font-medium uppercase tracking-[0.22em] text-[#a99ffb]">Mandates that fit this work</p>
              <h2 className="mt-4 text-balance text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[40px]">{s.mandates.title}</h2>
              <p className="mt-6 text-[17px] leading-relaxed text-white/70">{s.mandates.lead}</p>
              <ul className="mt-8 space-y-3">
                {MANDATE_MECHANICS.map((m) => (
                  <li key={m} className="flex gap-3 text-[15px] leading-relaxed text-white/80">
                    <span className="mt-[3px] grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white/10 text-[#a99ffb]">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                    {m}
                  </li>
                ))}
              </ul>
            </div>
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3.5">
                <span className="text-[13.5px] font-semibold">Mandate · {s.mandates.agent}</span>
                <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-white/50">{s.mandates.autonomy}</span>
              </div>
              <ul className="divide-y divide-white/10">
                {s.mandates.rules.map((r) => (
                  <li key={r.rule} className="grid gap-2 px-5 py-4 sm:grid-cols-[1fr_1.1fr] sm:gap-6">
                    <div>
                      <div className="text-[15px] font-medium">{r.rule}</div>
                      <div className="mt-1 font-mono text-[11.5px] text-[#a99ffb]">{r.value}</div>
                    </div>
                    <p className="text-[14px] leading-relaxed text-white/60">{r.detail}</p>
                  </li>
                ))}
              </ul>
              <div className="border-t border-white/10 px-5 py-2.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-white/40">Example mandate · adapted to your policy during the pilot</div>
            </div>
          </div>
        </Container>
      </Section>

      {/* Metrics on the scorecard */}
      <Section>
        <Container>
          <SectionHeader eyebrow="Metrics on the scorecard" accent="scorecard" title={s.metrics.title} lead={s.metrics.lead} />
          <dl className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {s.metrics.items.map((m, i) => (
              <div key={m.name} className="bg-white p-6">
                <dt>
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-scorecard">M{String(i + 1).padStart(2, "0")}</span>
                  <span className="mt-3 block text-[18px] font-semibold tracking-[-0.01em] text-ink">{m.name}</span>
                </dt>
                <dd className="mt-2 text-[14.5px] leading-relaxed text-muted">{m.definition}</dd>
              </div>
            ))}
          </dl>
          <SourceNote className="mt-6">Every metric is defined, versioned and traceable to its source records. Allocated platform fees are labeled as allocated.</SourceNote>
        </Container>
      </Section>

      {/* Who it's for */}
      <Section tone="paper-2" className="border-y border-line">
        <Container>
          <SectionHeader eyebrow="Who it's for" accent={s.accent} title={s.audience.title} />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {s.audience.roles.map((r) => (
              <div key={r.role} className="flex flex-col rounded-2xl border border-line bg-white p-6">
                <div className="text-[16px] font-semibold tracking-[-0.01em] text-ink">{r.role}</div>
                <p className="mt-3 flex-1 text-[15px] leading-relaxed text-ink-2">&ldquo;{r.question}&rdquo;</p>
                <div className="mt-5 flex gap-2 border-t border-line pt-4 text-[14px] leading-relaxed text-muted">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-theta" />
                  <span>{r.gets}</span>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* How a pilot works here */}
      <Section>
        <Container>
          <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-center">
            <div>
              <Eyebrow accent={s.accent}>How a pilot works here</Eyebrow>
              <h2 className="mt-4 text-balance text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[40px]">{s.pilot.title}</h2>
              <Lead className="mt-5">{s.pilot.summary}</Lead>
              <div className="mt-8 flex flex-wrap items-center gap-6">
                <ButtonLink href="/pilot" variant="secondary">
                  See the pilot
                </ButtonLink>
                <ButtonLink href="/platform/how-it-works" variant="ghost">
                  How it works
                </ButtonLink>
              </div>
            </div>
            <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_50px_-28px_rgba(11,15,26,0.25)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-paper/60 px-5 py-3">
                <span className="text-[13px] font-semibold text-ink">Pilot scope · {s.card.title}</span>
                <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-subtle">Six weeks · read-only</span>
              </div>
              <dl className="divide-y divide-line">
                {[
                  ["Workflow", s.pilot.workflow],
                  ["Agent runtime", s.pilot.runtime],
                  ["Systems of record", s.pilot.systems],
                  ["Access", "Read-only. No changes to your agents."],
                  ["Success criteria", s.pilot.criteria],
                ].map(([k, v]) => (
                  <div key={k} className="grid gap-1 px-5 py-3.5 sm:grid-cols-[150px_1fr] sm:gap-4">
                    <dt className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-subtle sm:pt-0.5">{k}</dt>
                    <dd className="text-[14.5px] leading-relaxed text-ink-2">{v}</dd>
                  </div>
                ))}
              </dl>
              <ol className="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-4">
                {PILOT_WEEKS.map((w) => (
                  <li key={w.week} className="bg-paper px-4 py-3">
                    <div className={clsx("font-mono text-[10px] uppercase tracking-[0.16em]", ACCENT_TEXT[w.accent])}>{w.week}</div>
                    <div className="mt-0.5 text-[14px] font-semibold text-ink">{w.title}</div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </Container>
      </Section>

      {/* FAQ */}
      <Section tone="white" className="border-y border-line">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr]">
            <div>
              <SectionHeader eyebrow="FAQ" accent={s.accent} title="Common questions" />
              <div className="mt-10">
                <div className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-subtle">Other solutions</div>
                <ul className="mt-4 space-y-2.5">
                  {others.map((o) => (
                    <li key={o.slug}>
                      <Link href={`/solutions/${o.slug}`} className="group inline-flex items-center gap-1.5 text-[15px] font-medium text-ink hover:text-theta">
                        {o.card.title}
                        <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <Faq items={s.faq.map((f) => ({ q: f.q, a: f.a }))} plainAnswers={s.faq.map((f) => f.a)} />
          </div>
        </Container>
      </Section>

      <CtaBand title={s.cta.title} body={s.cta.body} />
    </>
  );
}
