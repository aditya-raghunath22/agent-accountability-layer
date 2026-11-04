"use client";

import clsx from "clsx";
import { Database, FileCheck2, Gauge, LayoutDashboard, ShieldAlert, Workflow } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/runs", label: "Runs", icon: Workflow },
  { href: "/scorecard", label: "Scorecard", icon: Gauge },
  { href: "/exceptions", label: "Exceptions", icon: ShieldAlert, badge: "exceptions" as const },
  { href: "/mandates", label: "Mandates", icon: FileCheck2 },
  { href: "/sources", label: "Evidence sources", icon: Database },
];

export function Sidebar({ openExceptions, highExceptions, tenantName, freshness }: { openExceptions: number; highExceptions: number; tenantName: string; freshness: string }) {
  const pathname = usePathname();
  return (
    <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-slate-800 bg-slate-950 text-slate-300">
      <div className="px-5 pb-4 pt-5">
        <div className="flex items-center gap-2.5">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-indigo-400 to-violet-500 text-[13px] font-bold text-white shadow-inner">
            A
          </div>
          <div className="leading-tight">
            <div className="text-[13px] font-semibold text-white">Agent Accountability</div>
            <div className="text-[11px] text-slate-500">Mandate · Ledger · Scorecard</div>
          </div>
        </div>
      </div>

      <div className="mx-3 mb-3 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2">
        <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">Tenant</div>
        <div className="truncate text-[13px] font-medium text-slate-100">{tenantName}</div>
        <div className="mt-0.5 text-[11px] text-slate-500">Supplier invoice processing</div>
      </div>

      <nav className="flex-1 space-y-0.5 px-3">
        {NAV.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                "group flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition",
                active ? "bg-slate-800 text-white" : "text-slate-400 hover:bg-slate-900 hover:text-slate-100",
              )}
            >
              <Icon className={clsx("h-4 w-4", active ? "text-indigo-300" : "text-slate-500 group-hover:text-slate-300")} strokeWidth={1.75} />
              <span className="flex-1">{item.label}</span>
              {item.badge === "exceptions" && openExceptions > 0 && (
                <span
                  className={clsx(
                    "rounded-full px-1.5 py-px text-[10px] font-semibold tabular-nums",
                    highExceptions > 0 ? "bg-rose-500/20 text-rose-300" : "bg-slate-700 text-slate-300",
                  )}
                  title={`${openExceptions} open, ${highExceptions} high severity`}
                >
                  {openExceptions}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-2 px-4 pb-5 text-[11px]">
        <div className="flex items-center gap-2 rounded-md border border-emerald-900/60 bg-emerald-950/40 px-2.5 py-1.5 text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          Read-only · detection mode
        </div>
        <div className="px-0.5 leading-relaxed text-slate-500">{freshness}</div>
      </div>
    </aside>
  );
}
