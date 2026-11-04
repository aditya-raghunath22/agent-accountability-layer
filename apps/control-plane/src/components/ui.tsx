import clsx from "clsx";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Tone } from "@/lib/labels";

export const TONES: Record<Tone, string> = {
  green: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  amber: "bg-amber-50 text-amber-800 ring-amber-600/25",
  red: "bg-rose-50 text-rose-700 ring-rose-600/20",
  blue: "bg-sky-50 text-sky-700 ring-sky-600/20",
  slate: "bg-slate-100 text-slate-600 ring-slate-500/15",
  violet: "bg-violet-50 text-violet-700 ring-violet-600/20",
};

export const DOT: Record<Tone, string> = {
  green: "bg-emerald-500",
  amber: "bg-amber-500",
  red: "bg-rose-500",
  blue: "bg-sky-500",
  slate: "bg-slate-400",
  violet: "bg-violet-500",
};

export function Badge({ tone = "slate", children, title, dot, className }: { tone?: Tone; children: ReactNode; title?: string; dot?: boolean; className?: string }) {
  return (
    <span
      title={title}
      className={clsx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset", TONES[tone], className)}
    >
      {dot && <span className={clsx("h-1.5 w-1.5 rounded-full", DOT[tone])} />}
      {children}
    </span>
  );
}

export function Card({ children, className, title, subtitle, actions, pad = true }: { children: ReactNode; className?: string; title?: ReactNode; subtitle?: ReactNode; actions?: ReactNode; pad?: boolean }) {
  return (
    <section className={clsx("min-w-0 rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]", className)}>
      {(title || actions) && (
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-3.5">
          <div>
            {title && <h2 className="text-[13px] font-semibold text-slate-900">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          {actions}
        </header>
      )}
      <div className={pad ? "p-5" : undefined}>{children}</div>
    </section>
  );
}

export function PageHeader({ title, description, actions, eyebrow }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-xs font-medium text-slate-500">{eyebrow}</div>}
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {description && <p className="mt-1 max-w-3xl text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Stat({ label, value, sub, tone, help, href }: { label: string; value: ReactNode; sub?: ReactNode; tone?: Tone; help?: string; href?: string }) {
  const body = (
    <div className={clsx("h-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]", href && "transition hover:border-slate-300 hover:shadow-sm")}>
      <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500" title={help}>
        {tone && <span className={clsx("h-1.5 w-1.5 rounded-full", DOT[tone])} />}
        {label}
      </div>
      <div className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">{value}</div>
      {sub && <div className="mt-1 text-xs text-slate-500">{sub}</div>}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export function Th({ children, className, align = "left" }: { children?: ReactNode; className?: string; align?: "left" | "right" | "center" }) {
  return (
    <th className={clsx("whitespace-nowrap px-3 py-2 text-[11px] font-medium uppercase tracking-wide text-slate-500", align === "right" ? "text-right" : align === "center" ? "text-center" : "text-left", className)}>
      {children}
    </th>
  );
}

export function Td({ children, className, align = "left", mono }: { children?: ReactNode; className?: string; align?: "left" | "right" | "center"; mono?: boolean }) {
  return (
    <td className={clsx("px-3 py-2.5 align-middle", align === "right" ? "text-right tabular-nums" : align === "center" ? "text-center" : "", mono && "font-mono text-xs", className)}>
      {children}
    </td>
  );
}

export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={clsx("overflow-x-auto", className)}>
      <table className="w-full border-collapse text-sm text-slate-700 [&_tbody_tr]:border-t [&_tbody_tr]:border-slate-100 [&_tbody_tr:hover]:bg-slate-50/70">{children}</table>
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <div className="text-sm font-medium text-slate-900">{title}</div>
      {children && <div className="mx-auto mt-2 max-w-lg text-sm text-slate-500">{children}</div>}
    </div>
  );
}

export function Mono({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={clsx("font-mono text-[12px] text-slate-600", className)}>{children}</span>;
}

export function FilterLink({ href, active, children, count }: { href: string; active: boolean; children: ReactNode; count?: number }) {
  return (
    <Link
      href={href}
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition",
        active ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
      )}
    >
      {children}
      {count != null && <span className={clsx("tabular-nums", active ? "text-slate-300" : "text-slate-400")}>{count}</span>}
    </Link>
  );
}

export function Bar({ value, tone = "green", className }: { value: number | null; tone?: Tone; className?: string }) {
  const v = Math.max(0, Math.min(1, value ?? 0));
  return (
    <div className={clsx("h-1.5 w-full overflow-hidden rounded-full bg-slate-100", className)}>
      <div className={clsx("h-full rounded-full", DOT[tone])} style={{ width: `${v * 100}%` }} />
    </div>
  );
}

export function KV({ items, className }: { items: [ReactNode, ReactNode][]; className?: string }) {
  return (
    <dl className={clsx("grid grid-cols-[minmax(0,40%)_1fr] gap-x-3 gap-y-2 text-[13px]", className)}>
      {items.map(([k, v], i) => (
        <div key={i} className="contents">
          <dt className="text-slate-500">{k}</dt>
          <dd className="min-w-0 text-slate-900 [overflow-wrap:anywhere]">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Callout({ tone = "blue", title, children, icon }: { tone?: Tone; title: ReactNode; children?: ReactNode; icon?: ReactNode }) {
  const border: Record<Tone, string> = {
    green: "border-emerald-200 bg-emerald-50/60",
    amber: "border-amber-200 bg-amber-50/60",
    red: "border-rose-200 bg-rose-50/60",
    blue: "border-sky-200 bg-sky-50/60",
    slate: "border-slate-200 bg-slate-50",
    violet: "border-violet-200 bg-violet-50/60",
  };
  return (
    <div className={clsx("rounded-xl border px-4 py-3", border[tone])}>
      <div className="flex gap-3">
        {icon && <div className="mt-0.5 shrink-0 text-slate-600">{icon}</div>}
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <div className="text-[13px] font-semibold text-slate-900">{title}</div>
          {children && <div className="mt-1 text-[13px] leading-relaxed text-slate-600">{children}</div>}
        </div>
      </div>
    </div>
  );
}
