"use client";

import clsx from "clsx";
import { ChevronDown, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { NAV, type NavGroup } from "@/lib/site";
import { Logo } from "./logo";
import { ButtonLink } from "./ui";

function MegaPanel({ group, onNavigate }: { group: NavGroup; onNavigate: () => void }) {
  return (
    <div className="grid gap-8 p-7 md:grid-cols-[1fr_auto]">
      <div className={clsx("grid gap-8", (group.columns?.length ?? 0) > 1 ? "md:grid-cols-2" : "")}>
        {group.columns?.map((col) => (
          <div key={col.heading}>
            <div className="mb-3 font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-subtle">{col.heading}</div>
            <ul className="space-y-1">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} onClick={onNavigate} className="group block rounded-lg px-3 py-2.5 -mx-3 transition hover:bg-paper">
                    <div className="text-[14.5px] font-medium text-ink group-hover:text-theta">{l.label}</div>
                    {l.description && <div className="mt-0.5 text-[13px] leading-snug text-muted">{l.description}</div>}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {group.feature && (
        <Link
          href={group.feature.href}
          onClick={onNavigate}
          className="group relative hidden w-[280px] overflow-hidden rounded-xl bg-ink p-5 text-white md:block"
        >
          <div className="bg-grid-dark pointer-events-none absolute inset-0 opacity-70" />
          <div className="relative">
            <div className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#a99ffb]">{group.feature.eyebrow}</div>
            <div className="mt-3 text-[16px] font-semibold leading-snug">{group.feature.title}</div>
            <p className="mt-2 text-[13px] leading-relaxed text-white/65">{group.feature.body}</p>
            <div className="mt-5 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-white group-hover:text-[#c9c2ff]">
              {group.feature.cta} →
            </div>
          </div>
        </Link>
      )}
    </div>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close menus on navigation (state adjusted during render when the route changes)
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(null);
    setMobile(false);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(null);
        setMobile(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const enter = (label: string) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(label);
  };
  const leave = () => {
    closeTimer.current = setTimeout(() => setOpen(null), 140);
  };
  const active = NAV.find((g) => g.label === open);
  const isActive = (g: NavGroup) =>
    g.href ? pathname === g.href : g.columns?.some((c) => c.links.some((l) => pathname === l.href || (l.href !== "/" && pathname.startsWith(l.href + "/")))) ?? false;

  return (
    <header className={clsx("sticky top-0 z-50 transition-colors", scrolled || open || mobile ? "border-b border-line bg-paper/90 backdrop-blur-md" : "border-b border-transparent bg-paper/0")}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded focus:bg-ink focus:px-3 focus:py-2 focus:text-white">
        Skip to content
      </a>
      <div className="mx-auto flex h-[68px] max-w-[1200px] items-center justify-between gap-6 px-5 sm:px-8">
        <Link href="/" aria-label="ThetaLayer home" className="shrink-0">
          <Logo />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex" onMouseLeave={leave}>
          {NAV.map((g) =>
            g.href ? (
              <Link
                key={g.label}
                href={g.href}
                onMouseEnter={() => setOpen(null)}
                className={clsx("rounded-md px-3.5 py-2 text-[14.5px] font-medium transition hover:text-ink", isActive(g) ? "text-ink" : "text-ink-2/80")}
              >
                {g.label}
              </Link>
            ) : (
              <button
                key={g.label}
                type="button"
                aria-expanded={open === g.label}
                aria-haspopup="true"
                onMouseEnter={() => enter(g.label)}
                onFocus={() => enter(g.label)}
                onClick={() => setOpen(open === g.label ? null : g.label)}
                className={clsx(
                  "inline-flex items-center gap-1 rounded-md px-3.5 py-2 text-[14.5px] font-medium transition hover:text-ink",
                  open === g.label || isActive(g) ? "text-ink" : "text-ink-2/80",
                )}
              >
                {g.label}
                <ChevronDown className={clsx("h-3.5 w-3.5 transition", open === g.label && "rotate-180")} />
              </button>
            ),
          )}
        </nav>

        <div className="hidden lg:block">
          <ButtonLink href="/book-a-demo" size="sm">
            Book a Demo
          </ButtonLink>
        </div>

        <button type="button" className="grid h-10 w-10 place-items-center rounded-md lg:hidden" aria-label={mobile ? "Close menu" : "Open menu"} aria-expanded={mobile} onClick={() => setMobile(!mobile)}>
          {mobile ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Desktop mega menu */}
      {active?.columns && (
        <div className="absolute inset-x-0 top-full hidden lg:block" onMouseEnter={() => enter(active.label)} onMouseLeave={leave}>
          <div className="mx-auto max-w-[1200px] px-8">
            <div className="mt-2 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_60px_-20px_rgba(11,15,26,0.25)]">
              <MegaPanel group={active} onNavigate={() => setOpen(null)} />
            </div>
          </div>
        </div>
      )}

      {/* Mobile menu */}
      {mobile && (
        <div className="max-h-[calc(100vh-68px)] overflow-y-auto border-t border-line bg-paper lg:hidden">
          <div className="space-y-6 px-5 py-6">
            {NAV.map((g) =>
              g.href ? (
                <Link key={g.label} href={g.href} className="block text-[17px] font-semibold text-ink">
                  {g.label}
                </Link>
              ) : (
                <div key={g.label}>
                  <div className="mb-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-subtle">{g.label}</div>
                  <ul className="space-y-0.5">
                    {g.columns?.flatMap((c) => c.links).map((l) => (
                      <li key={l.href}>
                        <Link href={l.href} className="block py-1.5 text-[16px] font-medium text-ink">
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ),
            )}
            <ButtonLink href="/book-a-demo" className="w-full justify-between">
              Book a Demo
            </ButtonLink>
          </div>
        </div>
      )}
    </header>
  );
}
