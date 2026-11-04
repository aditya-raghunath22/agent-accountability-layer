import { ArrowRight, Handshake, Newspaper, ShieldQuestion } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { LeadForm } from "@/components/lead-form";
import { Container, Eyebrow, H1, Lead } from "@/components/ui";

export const metadata: Metadata = {
  title: "Contact",
  description: "Partnerships, press, security questions or anything else — get in touch with the ThetaLayer team in Berlin.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <section className="relative overflow-hidden">
      <div className="bg-grid bg-grid-fade pointer-events-none absolute inset-0" aria-hidden="true" />
      <Container className="relative py-14 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
          <div>
            <Eyebrow>Contact</Eyebrow>
            <H1 className="mt-5 sm:text-[52px] lg:text-[56px]">Talk to us</H1>
            <Lead className="mt-6">We&apos;re a Berlin-based team working with enterprises across Europe, the UK and North America. Tell us what you&apos;re working on.</Lead>

            <Link href="/book-a-demo" className="group mt-10 flex items-center justify-between rounded-2xl bg-ink p-6 text-white">
              <div>
                <div className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#a99ffb]">Evaluating ThetaLayer?</div>
                <div className="mt-2 text-[18px] font-semibold">Book a Demo instead</div>
                <div className="mt-1 text-[14px] text-white/60">The fastest way to see it on a real workflow.</div>
              </div>
              <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
            </Link>

            <ul className="mt-8 space-y-5">
              {[
                { icon: <Handshake className="h-4 w-4" />, title: "Partnerships", body: "Consultancies, system integrators and platform vendors." },
                { icon: <ShieldQuestion className="h-4 w-4" />, title: "Security & privacy", body: "Questionnaires, DPA requests and responsible disclosure." },
                { icon: <Newspaper className="h-4 w-4" />, title: "Press", body: "Interviews and background on agent accountability." },
              ].map((c) => (
                <li key={c.title} className="flex gap-4">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-theta-soft text-theta">{c.icon}</span>
                  <div>
                    <div className="text-[15.5px] font-semibold text-ink">{c.title}</div>
                    <p className="text-[14.5px] text-muted">{c.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <LeadForm kind="contact" />
        </div>
      </Container>
    </section>
  );
}
