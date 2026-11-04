import { adminAuthorized, adminChallenge } from "@/lib/admin-auth";
import { getSql } from "@/lib/db";

export const dynamic = "force-dynamic";

const COLS = ["id", "created_at", "kind", "first_name", "last_name", "email", "company", "job_title", "role", "company_size", "region", "workflows", "inquiry_type", "message", "source_path", "referrer", "utm"] as const;

function csvCell(v: unknown): string {
  let s = v == null ? "" : Array.isArray(v) ? v.join("; ") : typeof v === "object" && !(v instanceof Date) ? JSON.stringify(v) : v instanceof Date ? v.toISOString() : String(v);
  // Neutralize spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(req: Request) {
  if (!adminAuthorized(req.headers.get("authorization"))) return adminChallenge();
  const sql = getSql();
  const rows = sql ? await sql<Record<string, unknown>[]>`select ${sql(COLS as unknown as string[])} from leads order by created_at desc` : [];
  const body = [COLS.join(","), ...rows.map((r) => COLS.map((c) => csvCell(r[c])).join(","))].join("\n");
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="thetalayer-leads-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
