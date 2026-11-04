import { ArrowUpRight, CodeXml, Headset, Landmark, Receipt, Users } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ACCENT_TEXT, IconTile } from "@/components/ui";
import type { Solution, SolutionIcon } from "@/content/solutions";

const ICONS: Record<SolutionIcon, ReactNode> = {
  receipt: <Receipt className="h-5 w-5" />,
  headset: <Headset className="h-5 w-5" />,
  users: <Users className="h-5 w-5" />,
  code: <CodeXml className="h-5 w-5" />,
  landmark: <Landmark className="h-5 w-5" />,
};

export function SolutionIconTile({ solution }: { solution: Solution }) {
  return <IconTile accent={solution.accent}>{ICONS[solution.icon]}</IconTile>;
}

/**
 * Linked card for a solution. `detail="metrics"` lists the first scorecard metrics (used on /solutions);
 * `detail="pilot"` shows the pilot scope (used on /pilot).
 */
export function SolutionCard({ solution, detail = "metrics" }: { solution: Solution; detail?: "metrics" | "pilot" }) {
  return (
    <Link
      href={`/solutions/${solution.slug}`}
      className="group relative flex h-full flex-col rounded-2xl border border-line bg-white p-6 transition hover:-translate-y-0.5 hover:border-line-2 hover:shadow-[0_18px_40px_-24px_rgba(11,15,26,0.35)]"
    >
      <div className="flex items-center justify-between gap-3">
        <SolutionIconTile solution={solution} />
        {solution.flagship && <span className={`font-mono text-[10px] uppercase tracking-[0.18em] ${ACCENT_TEXT[solution.accent]}`}>Flagship pilot</span>}
      </div>
      <div className="mt-5 text-[18px] font-semibold tracking-[-0.01em] text-ink">{solution.card.title}</div>
      <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{solution.card.body}</p>
      <div className="mt-5 flex-1 border-t border-line pt-4">
        {detail === "metrics" ? (
          <>
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">On the scorecard</div>
            <ul className="mt-2 space-y-1.5 text-[13.5px] text-ink-2">
              {solution.metrics.items.slice(0, 3).map((m) => (
                <li key={m.name} className="flex gap-2">
                  <span className="mt-[8px] h-1 w-1 shrink-0 rounded-full bg-subtle" />
                  {m.name}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <dl className="space-y-2 text-[13.5px]">
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">Workflow</dt>
              <dd className="mt-0.5 font-medium text-ink-2">{solution.pilot.workflow}</dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-subtle">Systems of record</dt>
              <dd className="mt-0.5 text-ink-2">{solution.pilot.systems}</dd>
            </div>
          </dl>
        )}
      </div>
      <div className="mt-5 inline-flex items-center gap-1 text-[14px] font-medium text-ink group-hover:text-theta">
        Explore <ArrowUpRight className="h-4 w-4" />
      </div>
    </Link>
  );
}
