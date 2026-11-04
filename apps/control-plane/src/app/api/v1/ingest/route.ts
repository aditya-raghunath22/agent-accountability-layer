import crypto from "node:crypto";
import { after } from "next/server";
import { sql } from "@/db/client";
import { flags } from "@/lib/access";
import { authenticateCollector, jsonError } from "@/lib/collector-auth";
import { validateEnvelope } from "@/lib/contract";
import type { Envelope } from "@/lib/envelope";
import { requestReconcile } from "@/lib/reconcile/persist";

const MAX_EVENTS = 1000;
export const maxDuration = 60;

type Batch = { batch_id?: unknown; collector_id?: unknown; schema_version?: unknown; events?: unknown };

/**
 * Authenticated, tenant-scoped, idempotent ingestion of canonical events from a customer-side collector.
 * Each event is validated against the shared contract; events for another tenant or collector are rejected.
 */
export async function POST(req: Request) {
  const principal = await authenticateCollector(req);
  if (!principal) return jsonError(401, "invalid_collector_token");

  const raw = await req.text();
  let body: Batch;
  try {
    body = JSON.parse(raw);
  } catch {
    return jsonError(400, "invalid_json");
  }
  if (typeof body.batch_id !== "string" || !Array.isArray(body.events)) {
    return jsonError(400, "invalid_batch", "batch_id (string) and events (array) are required");
  }
  if (body.schema_version !== "1.0") return jsonError(422, "unsupported_schema_version", { supported: ["1.0"] });
  if (body.events.length > MAX_EVENTS) return jsonError(413, "batch_too_large", { max_events: MAX_EVENTS });

  const rejected: { event_id: string | null; errors: string[] }[] = [];
  const valid: Envelope[] = [];
  for (const ev of body.events as Record<string, unknown>[]) {
    const id = typeof ev?.event_id === "string" ? ev.event_id : null;
    const v = validateEnvelope(ev);
    if (!v.ok) {
      rejected.push({ event_id: id, errors: v.errors });
      continue;
    }
    const e = ev as unknown as Envelope;
    if (e.tenant_id !== principal.tenantId) {
      rejected.push({ event_id: id, errors: ["tenant_id does not match the collector's tenant"] });
      continue;
    }
    if (e.provenance.collector_id !== principal.collectorId) {
      rejected.push({ event_id: id, errors: ["provenance.collector_id does not match the authenticated collector"] });
      continue;
    }
    valid.push(e);
  }

  let accepted = 0;
  if (valid.length) {
    const rows = valid.map((e) => ({
      tenant_id: principal.tenantId,
      event_id: e.event_id,
      source_system: e.source_system,
      event_type: e.event_type,
      occurred_at: e.occurred_at,
      observed_at: e.observed_at,
      batch_id: body.batch_id as string,
      agent_id: e.agent?.agent_id ?? null,
      run_id: e.run?.run_id ?? null,
      payload: JSON.stringify(e),
    }));
    const inserted = await sql`
      insert into events ${sql(rows)}
      on conflict (tenant_id, event_id) do nothing
      returning event_id`;
    accepted = inserted.length;
  }
  const duplicates = valid.length - accepted;
  const digest = crypto.createHash("sha256").update(raw).digest("hex");

  await sql`
    insert into ingest_batches (id, tenant_id, collector_id, event_count, accepted, duplicates, rejected, payload_digest, collector_version)
    values (${body.batch_id}, ${principal.tenantId}, ${principal.collectorId}, ${body.events.length}, ${accepted}, ${duplicates},
            ${rejected.length}, ${digest}, ${req.headers.get("user-agent")})
    on conflict (id) do update set accepted = ingest_batches.accepted + excluded.accepted,
      duplicates = excluded.duplicates, rejected = excluded.rejected, received_at = now()`;
  await sql`update collectors set last_seen_at = now(), last_version = ${req.headers.get("user-agent")} where id = ${principal.collectorId}`;

  if (accepted > 0 && flags.reconcileOnIngest) after(() => requestReconcile(principal.tenantId).catch((e) => console.error("[reconcile]", e)));

  return Response.json({ batch_id: body.batch_id, accepted, duplicates, rejected });
}
