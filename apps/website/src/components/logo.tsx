import clsx from "clsx";

/**
 * The ThetaLayer mark: a θ built from two arcs split by a plane.
 * Top arc = agents (what they claim). Bottom arc = systems of record (what changed).
 * The plane between them = ThetaLayer; the node at its center = reconciled evidence.
 */
export function ThetaMark({ className, tone = "ink" }: { className?: string; tone?: "ink" | "light" }) {
  const stroke = tone === "light" ? "#ffffff" : "#0b0f1a";
  const gap = tone === "light" ? "#0b0f1a" : "#fafaf7";
  return (
    <svg viewBox="0 0 32 32" className={clsx("shrink-0", className)} aria-hidden="true" focusable="false">
      <path d="M6.37 13.3 A10 10 0 0 1 25.63 13.3" fill="none" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M6.37 18.7 A10 10 0 0 0 25.63 18.7" fill="none" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M2.5 16 H29.5" fill="none" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="16" cy="16" r="3.4" fill="#5b4cf0" stroke={gap} strokeWidth="1.6" />
    </svg>
  );
}

export function Logo({ className, tone = "ink" }: { className?: string; tone?: "ink" | "light" }) {
  return (
    <span className={clsx("inline-flex items-center gap-2.5", className)}>
      <ThetaMark className="h-7 w-7" tone={tone} />
      <span className={clsx("text-[19px] leading-none tracking-[-0.03em]", tone === "light" ? "text-white" : "text-ink")}>
        <span className="font-semibold">Theta</span>
        <span className="font-normal">Layer</span>
      </span>
    </span>
  );
}
