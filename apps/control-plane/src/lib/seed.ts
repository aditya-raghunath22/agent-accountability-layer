import crypto from "node:crypto";
import type postgres from "postgres";
import { DEMO_AGENTS, DEMO_COLLECTOR, DEMO_MANDATES, DEMO_PEOPLE, DEMO_TENANT } from "./seed-data";

export const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");

/** Idempotent: creates the demo tenant configuration if missing. Never touches evidence. */
export async function seedTenant(sql: postgres.Sql) {
  // Hosted deployments set their own collector secret; the demo token only works locally.
  const token = process.env.AAL_COLLECTOR_TOKEN || DEMO_COLLECTOR.token;
  if (token.length < 24 || /^\[.*\]$/.test(token)) {
    throw new Error("AAL_COLLECTOR_TOKEN looks like a placeholder (e.g. a value pulled from Vercel as [SENSITIVE]); refusing to seed");
  }
  await sql`insert into tenants (id, name) values (${DEMO_TENANT.id}, ${DEMO_TENANT.name})
            on conflict (id) do update set name = excluded.name`;

  await sql`insert into collectors (id, tenant_id, name, location, token_hash, token_prefix)
            values (${DEMO_COLLECTOR.id}, ${DEMO_TENANT.id}, ${DEMO_COLLECTOR.name}, ${DEMO_COLLECTOR.location},
                    ${sha256(token)}, ${token.slice(0, 12)})
            on conflict (id) do update set token_hash = excluded.token_hash, token_prefix = excluded.token_prefix,
                                           name = excluded.name, location = excluded.location`;

  for (const p of DEMO_PEOPLE) {
    await sql`insert into people (tenant_id, person_id, name, role) values (${DEMO_TENANT.id}, ${p.personId}, ${p.name}, ${p.role})
              on conflict (tenant_id, person_id) do update set name = excluded.name, role = excluded.role`;
  }

  for (const a of DEMO_AGENTS) {
    await sql`insert into agents ${sql({ tenant_id: DEMO_TENANT.id, agent_id: a.agentId, name: a.name, platform: a.platform,
      platform_label: a.platformLabel, owner_person_id: a.ownerPersonId, business_unit: a.businessUnit,
      cost_centre: a.costCentre, workflow: a.workflow, role: a.role, description: a.description })}
      on conflict (tenant_id, agent_id) do update set name = excluded.name, platform_label = excluded.platform_label,
        owner_person_id = excluded.owner_person_id, business_unit = excluded.business_unit, cost_centre = excluded.cost_centre,
        workflow = excluded.workflow, role = excluded.role, description = excluded.description`;
  }

  for (const m of DEMO_MANDATES) {
    const existing = await sql`select 1 from mandates where tenant_id = ${DEMO_TENANT.id} and agent_id = ${m.agentId} limit 1`;
    if (existing.length) continue;
    await sql`insert into mandates (tenant_id, agent_id, version, autonomy_level, rules, note, created_by, is_active)
              values (${DEMO_TENANT.id}, ${m.agentId}, 1, ${m.autonomyLevel}, ${JSON.stringify(m.rules)}::text::jsonb, ${m.note}, 'seed', true)`;
    await sql`insert into audit_log (tenant_id, actor, action, object_type, object_id, detail)
              values (${DEMO_TENANT.id}, 'seed', 'mandate.created', 'mandate', ${`${m.agentId}@v1`}, ${JSON.stringify({ autonomyLevel: m.autonomyLevel })}::text::jsonb)`;
  }
}

/** Removes evidence, derived data, reviews and mandate edits. Keeps tenant config. */
export async function resetTenant(sql: postgres.Sql, tenantId: string) {
  await sql.begin(async (tx) => {
    for (const t of ["events", "ingest_batches", "runs", "run_steps", "mandate_checks", "exceptions", "exception_reviews", "audit_log", "reconcile_runs", "mandates"]) {
      await tx`delete from ${tx(t)} where tenant_id = ${tenantId}`;
    }
    await tx`update collectors set last_seen_at = null, last_version = null where tenant_id = ${tenantId}`;
  });
  await seedTenant(sql);
}
