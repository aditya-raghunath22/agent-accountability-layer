import { sql } from "@/db/client";
import { sha256 } from "./seed";

export type CollectorPrincipal = { collectorId: string; tenantId: string };

/** Collector credentials are bearer tokens; only their SHA-256 hash is stored. */
export async function authenticateCollector(req: Request): Promise<CollectorPrincipal | null> {
  const header = req.headers.get("authorization") ?? "";
  const m = /^Bearer\s+(\S+)$/i.exec(header);
  if (!m) return null;
  const rows = await sql<{ id: string; tenant_id: string }[]>`
    select id, tenant_id from collectors where token_hash = ${sha256(m[1])} limit 1`;
  if (!rows.length) return null;
  return { collectorId: rows[0].id, tenantId: rows[0].tenant_id };
}

export const jsonError = (status: number, error: string, detail?: unknown) =>
  Response.json({ error, ...(detail !== undefined ? { detail } : {}) }, { status });
