import Link from "next/link";
import type { ReactNode } from "react";
import { Container, Eyebrow } from "./ui";

/** Layout for legal pages: title, last-updated line, optional table of contents, prose body. */
export function LegalLayout({ title, updated, intro, toc, children }: { title: string; updated: string; intro?: ReactNode; toc?: { id: string; label: string }[]; children: ReactNode }) {
  return (
    <div className="border-b border-line">
      <Container className="py-16 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-[220px_minmax(0,1fr)]">
          <aside className="hidden lg:block">
            {toc && toc.length > 0 && (
              <nav aria-label="On this page" className="sticky top-28">
                <div className="font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-subtle">On this page</div>
                <ul className="mt-4 space-y-2 text-[13.5px]">
                  {toc.map((t) => (
                    <li key={t.id}>
                      <a href={`#${t.id}`} className="text-muted transition hover:text-ink">
                        {t.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </aside>
          <article className="max-w-3xl">
            <Eyebrow accent="muted">Legal</Eyebrow>
            <h1 className="mt-4 text-[36px] font-semibold leading-tight tracking-[-0.03em] sm:text-[44px]">{title}</h1>
            <p className="mt-3 text-[14px] text-subtle">Last updated: {updated}</p>
            {intro && <div className="prose-tl mt-8">{intro}</div>}
            <div className="prose-tl mt-8 [&_h2]:scroll-mt-28">{children}</div>
          </article>
        </div>
      </Container>
    </div>
  );
}

/** Layout for articles in /resources. */
export function ArticleLayout({ eyebrow = "Insight", title, dek, date, readingTime, children }: { eyebrow?: string; title: string; dek: string; date: string; readingTime: string; children: ReactNode }) {
  return (
    <article className="border-b border-line">
      <div className="relative overflow-hidden border-b border-line">
        <div className="bg-grid bg-grid-fade pointer-events-none absolute inset-0" aria-hidden="true" />
        <Container size="narrow" className="relative py-16 sm:py-20">
          <Link href="/resources" className="font-mono text-[11px] uppercase tracking-[0.18em] text-subtle hover:text-ink">
            ← Insights
          </Link>
          <Eyebrow className="mt-8">{eyebrow}</Eyebrow>
          <h1 className="mt-4 text-balance text-[36px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[48px]">{title}</h1>
          <p className="mt-5 text-pretty text-[19px] leading-relaxed text-muted">{dek}</p>
          <p className="mt-6 font-mono text-[11.5px] uppercase tracking-[0.16em] text-subtle">
            {date} · {readingTime}
          </p>
        </Container>
      </div>
      <Container size="narrow" className="py-14 sm:py-16">
        <div className="prose-tl">{children}</div>
      </Container>
    </article>
  );
}
