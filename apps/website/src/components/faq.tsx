import { Plus } from "lucide-react";
import type { ReactNode } from "react";

export type FaqItem = { q: string; a: ReactNode };

/** Accessible, no-JS FAQ accordion. Also emits FAQPage structured data. */
export function Faq({ items, plainAnswers }: { items: FaqItem[]; plainAnswers?: string[] }) {
  const jsonLd = plainAnswers
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: items.map((it, i) => ({ "@type": "Question", name: it.q, acceptedAnswer: { "@type": "Answer", text: plainAnswers[i] } })),
      }
    : null;
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((it) => (
        <details key={it.q} className="group py-5">
          <summary className="flex cursor-pointer items-start justify-between gap-6 text-left">
            <span className="text-[17px] font-medium leading-snug text-ink">{it.q}</span>
            <Plus className="mt-1 h-4 w-4 shrink-0 text-subtle transition group-open:rotate-45" />
          </summary>
          <div className="mt-3 max-w-3xl text-[15.5px] leading-relaxed text-muted">{it.a}</div>
        </details>
      ))}
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
    </div>
  );
}
