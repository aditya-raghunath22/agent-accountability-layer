import { Clock, LockKeyhole, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { LeadForm } from "@/components/lead-form";
import { Container, Eyebrow, H1, Lead } from "@/components/ui";

export const metadata: Metadata = {
  title: "Book a Demo",
  description: "See ThetaLayer on a real agent workflow: mandates, two-sided evidence and cost per outcome. 30 minutes, and we'll scope a six-week read-only pilot around your agents.",
  alternates: { canonical: "/book-a-demo" },
};

const STEPS = [
  { n: "01", title: "A real workflow, end to end", body: "We reconstruct an agent-run invoice workflow across email, spreadsheet, ERP and approvals — every claim next to its evidence." },
  { n: "02", title: "Your agents, mapped", body: "Which agents you run, on which platforms, touching which systems of record — and where the evidence already exists." },
  { n: "03", title: "A pilot you can sign off", body: "One workflow, six weeks, read-only, with success criteria agreed before we start." },
];

export default function BookADemoPage() {
  return (
    <section className="relative overflow-hidden">
      <div className="bg-grid bg-grid-fade pointer-events-none absolute inset-0" aria-hidden="true" />
      <Container className="relative py-14 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
          <div>
            <Eyebrow>Book a Demo</Eyebrow>
            <H1 className="mt-5 sm:text-[52px] lg:text-[56px]">See your agents through one plane</H1>
            <Lead className="mt-6">
              A 30-minute walkthrough with the team building ThetaLayer. Bring one agent workflow you care about — we&apos;ll show you what its mandate, ledger and scorecard would look like.
            </Lead>

            <ol className="mt-10 space-y-7">
              {STEPS.map((s) => (
                <li key={s.n} className="grid grid-cols-[44px_1fr] gap-4">
                  <span className="font-mono text-[12px] font-medium uppercase tracking-[0.2em] text-theta">{s.n}</span>
                  <div>
                    <div className="text-[17px] font-semibold text-ink">{s.title}</div>
                    <p className="mt-1 text-[15px] leading-relaxed text-muted">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-10 grid gap-3 border-t border-line pt-8 text-[14px] text-ink-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-theta" /> Reply within one business day
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-theta" /> Read-only pilots
              </div>
              <div className="flex items-center gap-2">
                <LockKeyhole className="h-4 w-4 text-theta" /> EU-hosted by default
              </div>
            </div>
          </div>

          <div>
            <LeadForm kind="demo" />
            <p className="mt-4 text-[12.5px] leading-relaxed text-subtle">
              For partnerships, press or anything else, use the <a href="/contact" className="underline underline-offset-2 hover:text-ink">contact form</a>.
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}
