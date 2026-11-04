import type { ReactNode } from "react";
import { ButtonLink, Container, Eyebrow, H1, Lead, type Accent } from "./ui";

/** Standard hero for inner pages. Optional `aside` renders a visual on the right. */
export function PageHero({
  eyebrow,
  title,
  lead,
  accent = "theta",
  primary = { href: "/book-a-demo", label: "Book a Demo" },
  secondary,
  aside,
  children,
}: {
  eyebrow: ReactNode;
  title: ReactNode;
  lead?: ReactNode;
  accent?: Accent;
  primary?: { href: string; label: string } | null;
  secondary?: { href: string; label: string };
  aside?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden border-b border-line">
      <div className="bg-grid bg-grid-fade pointer-events-none absolute inset-0" aria-hidden="true" />
      <Container className="relative py-16 sm:py-24">
        <div className={aside ? "grid items-center gap-12 lg:grid-cols-[1.05fr_1fr]" : "max-w-4xl"}>
          <div>
            <Eyebrow accent={accent} className="mb-5">
              {eyebrow}
            </Eyebrow>
            <H1 className={aside ? "sm:text-[54px] lg:text-[58px]" : undefined}>{title}</H1>
            {lead && <Lead className="mt-6 max-w-2xl">{lead}</Lead>}
            {(primary || secondary) && (
              <div className="mt-9 flex flex-wrap items-center gap-4">
                {primary && <ButtonLink href={primary.href}>{primary.label}</ButtonLink>}
                {secondary && (
                  <ButtonLink href={secondary.href} variant="secondary">
                    {secondary.label}
                  </ButtonLink>
                )}
              </div>
            )}
            {children}
          </div>
          {aside && <div className="relative">{aside}</div>}
        </div>
      </Container>
    </section>
  );
}
