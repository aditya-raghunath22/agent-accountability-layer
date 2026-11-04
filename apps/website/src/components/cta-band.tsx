import type { ReactNode } from "react";
import { ThetaMark } from "./logo";
import { ButtonLink, Container } from "./ui";

/** Closing call to action used at the bottom of every page. */
export function CtaBand({
  title = "See your agents through one plane.",
  body = "Book a 30-minute walkthrough. We'll reconstruct a real workflow end to end — mandates, evidence and cost per outcome — and scope a six-week, read-only pilot around your agents.",
  secondary = { href: "/pilot", label: "See the pilot" },
}: {
  title?: ReactNode;
  body?: ReactNode;
  secondary?: { href: string; label: string } | null;
}) {
  return (
    <section className="relative overflow-hidden bg-ink text-white">
      <div className="bg-grid-dark pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-24 -top-24 opacity-[0.07]" aria-hidden="true">
        <ThetaMark className="h-[420px] w-[420px]" tone="light" />
      </div>
      <Container className="relative py-20 sm:py-24">
        <div className="max-w-3xl">
          <p className="font-mono text-[11.5px] font-medium uppercase tracking-[0.22em] text-[#a99ffb]">Book a Demo</p>
          <h2 className="mt-4 text-balance text-[34px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[48px]">{title}</h2>
          <p className="mt-5 max-w-2xl text-[18px] leading-relaxed text-white/70">{body}</p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <ButtonLink href="/book-a-demo" variant="light">
              Book a Demo
            </ButtonLink>
            {secondary && (
              <a href={secondary.href} className="inline-flex h-[52px] items-center border-[1.5px] border-white/40 px-6 font-mono text-[13px] font-medium uppercase tracking-[0.14em] text-white transition hover:border-white hover:bg-white hover:text-ink">
                {secondary.label}
              </a>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
