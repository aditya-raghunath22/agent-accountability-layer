import clsx from "clsx";
import { ArrowRight, Check, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export type Accent = "theta" | "mandate" | "ledger" | "scorecard" | "lifecycle" | "muted";

export const ACCENT_TEXT: Record<Accent, string> = {
  theta: "text-theta",
  mandate: "text-mandate",
  ledger: "text-ledger",
  scorecard: "text-scorecard",
  lifecycle: "text-lifecycle",
  muted: "text-subtle",
};
export const ACCENT_BG: Record<Accent, string> = {
  theta: "bg-theta",
  mandate: "bg-mandate",
  ledger: "bg-ledger",
  scorecard: "bg-scorecard",
  lifecycle: "bg-lifecycle",
  muted: "bg-subtle",
};
export const ACCENT_SOFT: Record<Accent, string> = {
  theta: "bg-theta-soft",
  mandate: "bg-mandate-soft",
  ledger: "bg-ledger-soft",
  scorecard: "bg-scorecard-soft",
  lifecycle: "bg-lifecycle-soft",
  muted: "bg-paper-2",
};
export const ACCENT_BORDER: Record<Accent, string> = {
  theta: "border-theta/30",
  mandate: "border-mandate/30",
  ledger: "border-ledger/30",
  scorecard: "border-scorecard/30",
  lifecycle: "border-lifecycle/30",
  muted: "border-line-2",
};

export function Container({ children, className, size = "default" }: { children: ReactNode; className?: string; size?: "default" | "narrow" | "wide" }) {
  return (
    <div className={clsx("mx-auto w-full px-5 sm:px-8", size === "narrow" ? "max-w-3xl" : size === "wide" ? "max-w-[1360px]" : "max-w-[1200px]", className)}>{children}</div>
  );
}

export function Section({ children, className, id, tone = "paper", grid = false }: { children: ReactNode; className?: string; id?: string; tone?: "paper" | "white" | "ink" | "paper-2"; grid?: boolean }) {
  return (
    <section
      id={id}
      className={clsx(
        "relative scroll-mt-24 py-20 sm:py-28",
        tone === "white" && "bg-white",
        tone === "paper-2" && "bg-paper-2",
        tone === "ink" && "bg-ink text-white",
        className,
      )}
    >
      {grid && <div className={clsx("pointer-events-none absolute inset-0", tone === "ink" ? "bg-grid-dark" : "bg-grid", "bg-grid-fade")} aria-hidden="true" />}
      <div className="relative">{children}</div>
    </section>
  );
}

export function Eyebrow({ children, accent = "theta", className }: { children: ReactNode; accent?: Accent; className?: string }) {
  return <p className={clsx("font-mono text-[11.5px] font-medium uppercase tracking-[0.22em]", ACCENT_TEXT[accent], className)}>{children}</p>;
}

export function H1({ children, className }: { children: ReactNode; className?: string }) {
  return <h1 className={clsx("text-balance text-[42px] font-semibold leading-[1.04] tracking-[-0.035em] sm:text-[60px] lg:text-[68px]", className)}>{children}</h1>;
}

export function H2({ children, className }: { children: ReactNode; className?: string }) {
  return <h2 className={clsx("text-balance text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[44px]", className)}>{children}</h2>;
}

export function H3({ children, className }: { children: ReactNode; className?: string }) {
  return <h3 className={clsx("text-[20px] font-semibold leading-snug tracking-[-0.015em]", className)}>{children}</h3>;
}

export function Lead({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={clsx("text-pretty text-[18px] leading-[1.65] text-muted sm:text-[19px]", className)}>{children}</p>;
}

export function SectionHeader({ eyebrow, title, lead, accent = "theta", align = "left", className }: { eyebrow?: ReactNode; title: ReactNode; lead?: ReactNode; accent?: Accent; align?: "left" | "center"; className?: string }) {
  return (
    <div className={clsx("max-w-3xl", align === "center" && "mx-auto text-center", className)}>
      {eyebrow && <Eyebrow accent={accent} className="mb-4">{eyebrow}</Eyebrow>}
      <H2>{title}</H2>
      {lead && <Lead className="mt-5">{lead}</Lead>}
    </div>
  );
}

/** Primary CTA: square ink block with a theta-violet chevron cell (the signature button). */
export function ButtonLink({ href, children, variant = "primary", className, size = "md" }: { href: string; children: ReactNode; variant?: "primary" | "secondary" | "light" | "ghost"; className?: string; size?: "md" | "sm" }) {
  const pad = size === "sm" ? "h-10 text-[12px]" : "h-[52px] text-[13px]";
  if (variant === "primary" || variant === "light") {
    const light = variant === "light";
    return (
      <Link
        href={href}
        className={clsx(
          "group inline-flex items-stretch font-mono font-medium uppercase tracking-[0.14em] transition",
          pad,
          light ? "bg-white text-ink hover:bg-paper" : "bg-ink text-white hover:bg-ink-2",
          className,
        )}
      >
        <span className={clsx("flex items-center", size === "sm" ? "px-4" : "px-6")}>{children}</span>
        <span className={clsx("flex items-center bg-theta text-white transition group-hover:bg-[#4a3be0]", size === "sm" ? "px-2.5" : "px-3.5")}>
          <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" strokeWidth={2.25} />
        </span>
      </Link>
    );
  }
  if (variant === "ghost") {
    return (
      <Link href={href} className={clsx("group inline-flex items-center gap-1.5 text-[15px] font-medium text-ink hover:text-theta", className)}>
        {children}
        <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
      </Link>
    );
  }
  return (
    <Link
      href={href}
      className={clsx(
        "inline-flex items-center border-[1.5px] border-ink font-mono font-medium uppercase tracking-[0.14em] text-ink transition hover:bg-ink hover:text-white",
        pad,
        size === "sm" ? "px-4" : "px-6",
        className,
      )}
    >
      {children}
    </Link>
  );
}

export function Card({ children, className, accent }: { children: ReactNode; className?: string; accent?: Accent }) {
  return (
    <div className={clsx("relative rounded-2xl border bg-white p-6 shadow-[0_1px_0_rgba(11,15,26,0.04)]", accent ? ACCENT_BORDER[accent] : "border-line", className)}>
      {children}
    </div>
  );
}

export function IconTile({ children, accent = "theta", className }: { children: ReactNode; accent?: Accent; className?: string }) {
  return <div className={clsx("grid h-10 w-10 place-items-center rounded-xl", ACCENT_SOFT[accent], ACCENT_TEXT[accent], className)}>{children}</div>;
}

export function CheckList({ items, accent = "theta", className }: { items: ReactNode[]; accent?: Accent; className?: string }) {
  return (
    <ul className={clsx("space-y-3", className)}>
      {items.map((item, i) => (
        <li key={i} className="flex gap-3 text-[15.5px] leading-relaxed text-ink-2">
          <span className={clsx("mt-[3px] grid h-5 w-5 shrink-0 place-items-center rounded-full", ACCENT_SOFT[accent], ACCENT_TEXT[accent])}>
            <Check className="h-3 w-3" strokeWidth={3} />
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function Pill({ children, accent = "muted", className }: { children: ReactNode; accent?: Accent; className?: string }) {
  return (
    <span className={clsx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10.5px] font-medium uppercase tracking-[0.14em]", ACCENT_SOFT[accent], ACCENT_TEXT[accent], className)}>
      {children}
    </span>
  );
}

export function SourceNote({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={clsx("text-[12px] leading-relaxed text-subtle", className)}>{children}</p>;
}

/** A labeled numbered step, used for timelines and processes. */
export function Step({ n, title, children, accent = "theta" }: { n: string; title: ReactNode; children: ReactNode; accent?: Accent }) {
  return (
    <div className="relative">
      <div className={clsx("font-mono text-[12px] font-medium uppercase tracking-[0.2em]", ACCENT_TEXT[accent])}>{n}</div>
      <div className="mt-2 text-[18px] font-semibold tracking-[-0.01em] text-ink">{title}</div>
      <div className="mt-2 text-[15px] leading-relaxed text-muted">{children}</div>
    </div>
  );
}
