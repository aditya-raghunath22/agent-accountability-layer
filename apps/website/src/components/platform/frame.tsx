import clsx from "clsx";
import type { ReactNode } from "react";

/** Window frame for coded product figures, matching the home page mocks. */
export function MockFrame({
  title,
  meta,
  children,
  className,
  note = "Illustrative · demo environment, simulated data",
}: {
  title: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
  className?: string;
  note?: string | null;
}) {
  return (
    <div className={clsx("overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_50px_-28px_rgba(11,15,26,0.35)]", className)}>
      <div className="flex items-center justify-between gap-3 border-b border-line bg-paper/60 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex shrink-0 gap-1">
            <span className="h-2 w-2 rounded-full bg-line-2" />
            <span className="h-2 w-2 rounded-full bg-line-2" />
            <span className="h-2 w-2 rounded-full bg-line-2" />
          </span>
          <span className="ml-1 truncate text-[12.5px] font-semibold text-ink">{title}</span>
        </div>
        {meta && <span className="truncate font-mono text-[10.5px] uppercase tracking-[0.1em] text-subtle">{meta}</span>}
      </div>
      <div className="p-4">{children}</div>
      {note && <div className="border-t border-line px-4 py-2 font-mono text-[9.5px] uppercase tracking-[0.14em] text-subtle">{note}</div>}
    </div>
  );
}

export function MockTag({ tone, children }: { tone: "green" | "red" | "amber" | "slate" | "violet"; children: ReactNode }) {
  const t = {
    green: "bg-scorecard-soft text-scorecard",
    red: "bg-lifecycle-soft text-lifecycle",
    amber: "bg-ledger-soft text-ledger",
    slate: "bg-paper-2 text-muted",
    violet: "bg-mandate-soft text-mandate",
  }[tone];
  return <span className={clsx("inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold", t)}>{children}</span>;
}

/** Small mono label used for field names and codes inside figures and cards. */
export function Code({ children, className }: { children: ReactNode; className?: string }) {
  return <code className={clsx("rounded-md bg-paper-2 px-1.5 py-0.5 font-mono text-[0.86em] text-ink-2", className)}>{children}</code>;
}
