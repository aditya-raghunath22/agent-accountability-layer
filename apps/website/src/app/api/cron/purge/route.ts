import crypto from "node:crypto";
import { getSql } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Daily retention job (Vercel Cron, see vercel.json): hashed IPs are only kept for 30 days,
 * as stated in the privacy policy. Vercel sends `Authorization: Bearer $CRON_SECRET`.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const ok =
    !!secret &&
    given.length === secret.length &&
    crypto.timingSafeEqual(Buffer.from(given), Buffer.from(secret));
  if (!ok) return new Response("Unauthorized", { status: 401 });

  const sql = getSql();
  if (!sql) return Response.json({ ok: true, purged: 0, note: "no database" });
  const rows = await sql`update leads set ip_hash = null where ip_hash is not null and created_at < now() - interval '30 days' returning id`;
  return Response.json({ ok: true, purged: rows.length });
}
