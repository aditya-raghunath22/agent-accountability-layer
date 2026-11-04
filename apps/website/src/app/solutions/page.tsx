import { Layers } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand } from "@/components/cta-band";
import { PageHero } from "@/components/page-hero";
import { SolutionCard } from "@/components/solutions/solution-card";
import { CheckList, Container, Eyebrow, IconTile, Section, SectionHeader } from "@/components/ui";
import { SOLUTIONS } from "@/content/solutions";
import { SITE } from "@/lib/site";

const TITLE = "Solutions";
const DESCRIPTION =
  "ThetaLayer accounts for AI agents in finance operations, revenue and customer operations, people operations and software engineering — and helps financial-services firms evidence what their agents did.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/solutions" },
  openGraph: { type: "website", siteName: SITE.name, locale: "en_US", url: "/solutions", title: `${TITLE} · ${SITE.name}`, description: DESCRIPTION, images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "ThetaLayer — the accountability plane for AI agents" }] },
  twitter: { card: "summary_large_image", title: `${TITLE} · ${SITE.name}`, description: DESCRIPTION, images: ["/opengraph-image"] },
};

const CRITERIA = [
  "Agents already write to a system of record with an audit log — an ERP, CRM, HRIS or Git host",
  "The unit of work is countable: an invoice, a qualified lead, an onboarding, a merged change",
  "Mistakes cost money or touch sensitive data, so control findings matter",
  "A named owner can act on what the pilot finds",
];

export default function SolutionsPage() {
  const byFunction = SOLUTIONS.filter((s) => s.category === "function");
  const byIndustry = SOLUTIONS.filter((s) => s.category === "industry");

  return (
    <>
      <PageHero
        eyebrow="Solutions"
        title="Accountability for the workflows your agents already run"
        lead="ThetaLayer works wherever an agent writes to a system with an audit log. These are the workflows where the evidence is richest, the unit of work is easy to count, and the decisions — route, cap, renew, retire — are clearest."
        secondary={{ href: "/pilot", label: "See the pilot" }}
      />

      <Section>
        <Container>
          <Eyebrow accent="muted">By function</Eyebrow>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {byFunction.map((s) => (
              <SolutionCard key={s.slug} solution={s} />
            ))}
          </div>

          <Eyebrow accent="muted" className="mt-16">
            By industry
          </Eyebrow>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {byIndustry.map((s) => (
              <SolutionCard key={s.slug} solution={s} />
            ))}
            <Link
              href="/platform/integrations"
              className="group flex flex-col justify-between rounded-2xl border border-dashed border-line-2 p-6 transition hover:border-ink sm:col-span-1 lg:col-span-3"
            >
              <IconTile accent="muted">
                <Layers className="h-5 w-5" />
              </IconTile>
              <div className="mt-8 max-w-xl">
                <div className="text-[18px] font-semibold text-ink">Your workflow isn&apos;t listed?</div>
                <p className="mt-2 text-[14.5px] leading-relaxed text-muted">
                  If an agent writes to a system with an audit log, ThetaLayer can account for it. See what we&apos;re built to read from — connector availability is confirmed during pilot scoping.
                </p>
              </div>
            </Link>
          </div>
        </Container>
      </Section>

      <Section tone="white" className="border-y border-line">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-center">
            <SectionHeader
              eyebrow="Choosing a first workflow"
              title="Start where the evidence is strongest"
              lead="A good first workflow gives you a clean baseline in two weeks and a decision in six. Four things make that likely."
            />
            <div className="rounded-2xl border border-line bg-paper p-7">
              <CheckList items={CRITERIA} />
              <p className="mt-6 border-t border-line pt-5 text-[14.5px] leading-relaxed text-muted">
                Accounts-payable invoice processing ticks all four, which is why it&apos;s our flagship pilot.{" "}
                <Link href="/solutions/finance-operations" className="font-medium text-ink underline decoration-line-2 underline-offset-4 hover:text-theta">
                  See finance operations
                </Link>
              </p>
            </div>
          </div>
        </Container>
      </Section>

      <CtaBand
        title="Pick a workflow. We'll reconstruct it end to end."
        body="Book a 30-minute walkthrough. We'll show mandates, the evidence ledger and cost per outcome on a real workflow, then scope a six-week, read-only pilot around yours."
      />
    </>
  );
}
