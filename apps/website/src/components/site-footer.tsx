import Link from "next/link";
import { FOOTER, LEGAL_LINKS, SITE } from "@/lib/site";
import { Logo } from "./logo";
import { ButtonLink } from "./ui";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-5 text-[15px] leading-relaxed text-muted">{SITE.tagline}. Mandate, ledger and scorecard for every AI agent, across every vendor and system of record.</p>
            <div className="mt-6">
              <ButtonLink href="/book-a-demo" size="sm">
                Book a Demo
              </ButtonLink>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {FOOTER.map((col) => (
              <div key={col.heading}>
                <div className="font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-subtle">{col.heading}</div>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="text-[14px] text-ink-2 transition hover:text-theta">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-14 flex flex-col gap-4 border-t border-line pt-6 text-[13px] text-subtle sm:flex-row sm:items-center sm:justify-between">
          <div>
            © {new Date().getFullYear()} ThetaLayer · {SITE.location} · Serving enterprises across Europe, the UK and North America
          </div>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-2">
            {LEGAL_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="transition hover:text-ink">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
