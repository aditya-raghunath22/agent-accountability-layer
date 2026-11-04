import { Download } from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Container, Eyebrow } from "@/components/ui";
import { adminAuthorized } from "@/lib/admin-auth";
import { getSql } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Leads", robots: { index: false, follow: false } };

type Lead = {
  id: number;
  created_at: Date;
  kind: string;
  first_name: string;
  last_name: string;
  email: string;
  company: string;
  job_title: string | null;
  role: string | null;
  company_size: string | null;
  region: string | null;
  workflows: string[];
  inquiry_type: string | null;
  message: string | null;
  notified: boolean;
  utm: Record<string, string>;
};

const fmt = (d: Date) =>
  new Date(d).toLocaleString("en-GB", { timeZone: "Europe/Berlin", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export default async function LeadsPage() {
  if (!adminAuthorized((await headers()).get("authorization"))) notFound();
  const sql = getSql();
  const leads = sql ? await sql<Lead[]>`select * from leads order by created_at desc limit 500` : [];
  const demos = leads.filter((l) => l.kind === "demo").length;

  return (
    <Container size="wide" className="py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow accent="muted">Internal</Eyebrow>
          <h1 className="mt-3 text-[32px] font-semibold tracking-[-0.03em]">Leads</h1>
          <p className="mt-1 text-[14px] text-muted">
            {leads.length} total · {demos} demo requests · {leads.length - demos} contact messages{!sql && " · no database configured"}
          </p>
        </div>
        <a href="/leads/export" className="inline-flex items-center gap-2 border-[1.5px] border-ink px-4 py-2 font-mono text-[12px] uppercase tracking-[0.14em] hover:bg-ink hover:text-white">
          <Download className="h-4 w-4" /> Export CSV
        </a>
      </div>

      {leads.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-line-2 bg-white px-6 py-16 text-center text-muted">No leads yet.</div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full text-left text-[13.5px]">
            <thead className="border-b border-line bg-paper text-[11px] uppercase tracking-[0.12em] text-subtle">
              <tr>
                {["Received", "Type", "Name", "Company", "Role · size · region", "Agents / topic", "Message", "Alert"].map((h) => (
                  <th key={h} className="whitespace-nowrap px-4 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {leads.map((l) => (
                <tr key={l.id} className="align-top">
                  <td className="whitespace-nowrap px-4 py-3 text-muted">{fmt(l.created_at)}</td>
                  <td className="px-4 py-3">
                    <span className={l.kind === "demo" ? "rounded bg-theta-soft px-1.5 py-0.5 text-[11px] font-semibold text-theta" : "rounded bg-paper-2 px-1.5 py-0.5 text-[11px] font-semibold text-muted"}>
                      {l.kind}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-ink">
                      {l.first_name} {l.last_name}
                    </div>
                    <a href={`mailto:${l.email}`} className="text-theta hover:underline">
                      {l.email}
                    </a>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-ink">{l.company}</div>
                    <div className="text-muted">{l.job_title}</div>
                  </td>
                  <td className="px-4 py-3 text-ink-2">{[l.role, l.company_size, l.region].filter(Boolean).join(" · ") || "–"}</td>
                  <td className="max-w-[220px] px-4 py-3 text-ink-2">{l.kind === "demo" ? l.workflows.join(", ") || "–" : l.inquiry_type}</td>
                  <td className="max-w-[360px] whitespace-pre-wrap px-4 py-3 text-ink-2">{l.message || "–"}</td>
                  <td className="px-4 py-3">{l.notified ? "✓" : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Container>
  );
}
