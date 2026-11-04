import clsx from "clsx";
import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand } from "@/components/cta-band";
import { ScorecardMock } from "@/components/mocks";
import { PageHero } from "@/components/page-hero";
import { ACCENT_BG, ACCENT_TEXT, ButtonLink, Container, Eyebrow, Pill } from "@/components/ui";
import { ARTICLES, FEATURED_SLUG, OG_IMAGE, TOPICS, getArticle, getTopic } from "@/content/articles";
import { SITE } from "@/lib/site";

const DESCRIPTION =
  "Practical writing on AI agent accountability: cost per outcome, two-sided evidence from systems of record, and what the EU AI Act and DORA mean for agent owners.";

export const metadata: Metadata = {
  title: "Insights",
  description: DESCRIPTION,
  alternates: { canonical: "/resources" },
  openGraph: {
    type: "website",
    url: "/resources",
    siteName: SITE.name,
    locale: "en_US",
    title: `Insights · ${SITE.name}`,
    description: DESCRIPTION,
    images: [OG_IMAGE],
  },
  twitter: { card: "summary_large_image", title: `Insights · ${SITE.name}`, description: DESCRIPTION, images: [OG_IMAGE] },
};

function ArticleMeta({ date, readingTime, className }: { date: string; readingTime: string; className?: string }) {
  return (
    <p className={clsx("font-mono text-[11px] uppercase tracking-[0.16em] text-subtle", className)}>
      {date} · {readingTime}
    </p>
  );
}

export default function ResourcesPage() {
  const featured = getArticle(FEATURED_SLUG);
  const featuredTopic = getTopic(featured.topic);

  return (
    <>
      <PageHero
        eyebrow="Insights"
        title="Thinking on agent accountability"
        lead="Practical writing for the people who own AI agents in production: how to measure what agents produce, how to trust what they report, and what regulators will expect you to show."
        primary={null}
      />

      {/* Topic strip */}
      <div className="border-b border-line bg-white">
        <Container>
          <ul className="grid divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {TOPICS.map((topic) => {
              const articles = ARTICLES.filter((a) => a.topic === topic.id);
              return (
                <li key={topic.id} className="py-6 sm:px-6 sm:first:pl-0 sm:last:pr-0">
                  <div className="flex items-center gap-2">
                    <span className={clsx("h-1.5 w-1.5 rounded-full", ACCENT_BG[topic.accent])} aria-hidden="true" />
                    <span className={clsx("font-mono text-[11px] font-medium uppercase tracking-[0.2em]", ACCENT_TEXT[topic.accent])}>{topic.label}</span>
                  </div>
                  <p className="mt-2 text-[14px] leading-relaxed text-muted">{topic.description}</p>
                  <ul className="mt-3 space-y-1">
                    {articles.map((a) => (
                      <li key={a.slug}>
                        <Link href={a.href} className="group inline-flex items-start gap-1 text-[14px] font-medium text-ink hover:text-theta">
                          <span>{a.shortTitle}</span>
                          <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-subtle transition group-hover:text-theta" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        </Container>
      </div>

      {/* Featured */}
      <section className="pt-16 pb-12 sm:pt-20 sm:pb-16">
        <Container>
          <Eyebrow accent="muted">Featured</Eyebrow>
          <Link
            href={featured.href}
            className="group mt-5 grid items-center gap-10 overflow-hidden rounded-2xl border border-line bg-white p-6 transition hover:border-line-2 hover:shadow-[0_18px_40px_-24px_rgba(11,15,26,0.35)] sm:p-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14"
          >
            <div>
              <Pill accent={featuredTopic.accent}>{featuredTopic.label}</Pill>
              <h2 className="mt-5 text-balance text-[30px] font-semibold leading-[1.12] tracking-[-0.03em] text-ink sm:text-[40px]">{featured.title}</h2>
              <p className="mt-5 text-pretty text-[17px] leading-relaxed text-muted">{featured.dek}</p>
              <ArticleMeta date={featured.date} readingTime={featured.readingTime} className="mt-6" />
              <span className="mt-8 inline-flex items-center gap-1.5 text-[15px] font-medium text-ink group-hover:text-theta">
                Read the article
                <ArrowUpRight className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </div>
            <div aria-hidden="true">
              <ScorecardMock />
            </div>
          </Link>
        </Container>
      </section>

      {/* All articles */}
      <section className="pb-20 sm:pb-28">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4 border-t border-line pt-12">
            <h2 className="text-[26px] font-semibold tracking-[-0.025em] text-ink sm:text-[30px]">All articles</h2>
            <p className="text-[14px] text-subtle">
              {ARTICLES.length} articles · {TOPICS.map((t) => t.label).join(", ")}
            </p>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {ARTICLES.map((a) => {
              const topic = getTopic(a.topic);
              return (
                <Link
                  key={a.slug}
                  href={a.href}
                  className="group flex flex-col rounded-2xl border border-line bg-white p-6 transition hover:-translate-y-0.5 hover:border-line-2 hover:shadow-[0_18px_40px_-24px_rgba(11,15,26,0.35)]"
                >
                  <Eyebrow accent={topic.accent}>{topic.label}</Eyebrow>
                  <h3 className="mt-4 text-balance text-[19px] font-semibold leading-snug tracking-[-0.015em] text-ink group-hover:text-theta">{a.title}</h3>
                  <p className="mt-3 flex-1 text-[14.5px] leading-relaxed text-muted">{a.dek}</p>
                  <div className="mt-5 flex flex-wrap gap-1.5">
                    {a.tags.slice(0, 3).map((tag) => (
                      <Pill key={tag}>{tag}</Pill>
                    ))}
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
                    <ArticleMeta date={a.date} readingTime={a.readingTime} />
                    <ArrowUpRight className="h-4 w-4 text-subtle transition group-hover:text-theta" />
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Demo nudge */}
          <div className="mt-14 flex flex-col gap-6 rounded-2xl border border-theta/25 bg-theta-soft/60 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <Eyebrow>See it on your own workflow</Eyebrow>
              <p className="mt-3 text-[20px] font-semibold leading-snug tracking-[-0.015em] text-ink">Reading is one thing. Seeing cost per outcome and two-sided evidence on a real workflow is another.</p>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">
                In a 30-minute walkthrough we reconstruct a workflow end to end — mandates, evidence and cost per completed workflow — and show what a six-week, read-only pilot would cover.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-4">
              <ButtonLink href="/book-a-demo">Book a Demo</ButtonLink>
              <ButtonLink href="/platform/how-it-works" variant="ghost">
                How it works
              </ButtonLink>
            </div>
          </div>
        </Container>
      </section>

      <CtaBand />
    </>
  );
}
