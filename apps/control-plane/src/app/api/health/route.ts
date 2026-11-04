import { sql } from "@/db/client";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await sql`select 1`;
    return Response.json({ status: "ok", db: "ok" });
  } catch (e) {
    return Response.json({ status: "degraded", db: String(e) }, { status: 503 });
  }
}
