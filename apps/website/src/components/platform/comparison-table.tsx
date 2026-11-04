import clsx from "clsx";
import { Check, Minus } from "lucide-react";

type Level = "yes" | "partial" | "no";
type Cell = [Level, string?];

const COLUMNS = ["ThetaLayer", "Vendor control planes", "AI security tools", "Observability & APM", "Spreadsheets & BI"];

const ROWS: { label: string; cells: Cell[] }[] = [
  {
    label: "Works across agent vendors and runtimes",
    cells: [["yes"], ["partial", "Inside their ecosystem"], ["yes"], ["partial", "Instrumented apps"], ["partial", "Manual"]],
  },
  {
    label: "Reconciles agent claims with systems of record",
    cells: [["yes", "Confidence per link"], ["partial", "Their own records"], ["no"], ["no"], ["partial", "Manual sampling"]],
  },
  {
    label: "Cost per completed business outcome",
    cells: [["yes", "Incl. failures, sub-agents"], ["partial", "Own consumption"], ["no"], ["partial", "Tokens per trace"], ["partial", "Monthly, manual"]],
  },
  {
    label: "Mandate checks, re-run across history",
    cells: [["yes"], ["partial", "Policies in-platform"], ["partial", "Runtime guardrails"], ["no"], ["no"]],
  },
  {
    label: "Two-sided evidence for audit",
    cells: [["yes"], ["partial", "In-platform logs"], ["partial", "Security findings"], ["partial", "Technical traces"], ["no"]],
  },
  {
    label: "Runtime protection (prompt injection, data leakage)",
    cells: [["no"], ["partial"], ["yes"], ["no"], ["no"]],
  },
  {
    label: "Real-time enforcement inside the agent platform",
    cells: [["partial", "Later, at chosen tool boundaries"], ["yes"], ["partial", "Guardrails"], ["no"], ["no"]],
  },
  {
    label: "Latency and error debugging",
    cells: [["no"], ["partial"], ["no"], ["yes"], ["no"]],
  },
];

const SR: Record<Level, string> = { yes: "Yes", partial: "Partial", no: "No" };

function Mark({ level }: { level: Level }) {
  if (level === "yes")
    return (
      <span className="grid h-5 w-5 place-items-center rounded-full bg-scorecard-soft text-scorecard">
        <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
      </span>
    );
  if (level === "partial")
    return (
      <span className="grid h-5 w-5 place-items-center" aria-hidden="true">
        <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]">
          <circle cx="10" cy="10" r="8" fill="none" stroke="#c76a12" strokeWidth="1.6" />
          <path d="M10 2 A8 8 0 0 0 10 18 Z" fill="#c76a12" />
        </svg>
      </span>
    );
  return (
    <span className="grid h-5 w-5 place-items-center text-line-2" aria-hidden="true">
      <Minus className="h-4 w-4" strokeWidth={2.5} />
    </span>
  );
}

export function ComparisonTable() {
  return (
    <div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[920px] border-collapse text-left">
          <caption className="sr-only">ThetaLayer compared with vendor control planes, AI security tools, observability and APM, and spreadsheets and BI</caption>
          <thead>
            <tr className="border-b border-line">
              <th scope="col" className="w-[26%] px-5 py-4 align-bottom font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-subtle">
                Capability
              </th>
              {COLUMNS.map((c, i) => (
                <th
                  key={c}
                  scope="col"
                  className={clsx(
                    "px-4 py-4 align-bottom text-[13.5px] font-semibold leading-snug",
                    i === 0 ? "bg-theta-soft/60 text-ink" : "text-ink-2",
                  )}
                >
                  {i === 0 && <span className="mb-1 block font-mono text-[9.5px] font-medium uppercase tracking-[0.18em] text-theta">Accountability plane</span>}
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.label} className="border-b border-line last:border-b-0">
                <th scope="row" className="px-5 py-3.5 align-top text-[14px] font-medium leading-snug text-ink">
                  {r.label}
                </th>
                {r.cells.map(([level, note], i) => (
                  <td key={i} className={clsx("px-4 py-3.5 align-top", i === 0 && "bg-theta-soft/60")}>
                    <div className="flex items-start gap-2">
                      <Mark level={level} />
                      <span className="sr-only">{SR[level]}</span>
                      {note && <span className="pt-px text-[12.5px] leading-snug text-muted">{note}</span>}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12.5px] text-muted">
        <span className="flex items-center gap-2">
          <Mark level="yes" /> Core capability
        </span>
        <span className="flex items-center gap-2">
          <Mark level="partial" /> Partial or limited scope
        </span>
        <span className="flex items-center gap-2">
          <Mark level="no" /> Not the focus
        </span>
      </div>
    </div>
  );
}
