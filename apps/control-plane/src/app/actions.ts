"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { sql } from "@/db/client";
import { flags, isAuthorized } from "@/lib/access";
import { AUTONOMY_LABELS, type AutonomyLevel, type MandateRules } from "@/lib/mandate-types";
import { requestReconcile } from "@/lib/reconcile/persist";
import { resetTenant } from "@/lib/seed";
import { DEMO_TENANT } from "@/lib/seed-data";

const TENANT = DEMO_TENANT.id;
const REVIEWER = "demo.reviewer@nordwind.de";
const STATUSES = new Set(["open", "confirmed", "dismissed", "escalated"]);

/** Defence in depth: the proxy gates pages, but every server action re-checks access itself. */
async function requireAccess() {
  if (!isAuthorized((await headers()).get("authorization"))) throw new Error("Not authorized");
}

export async function reviewException(formData: FormData) {
  await requireAccess();
  const key = String(formData.get("key") ?? "");
  const status = String(formData.get("status") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 2000) || null;
  if (!key || !STATUSES.has(status)) throw new Error("Invalid review");

  const [exists] = await sql`select 1 from exceptions where tenant_id = ${TENANT} and exception_key = ${key}`;
  if (!exists) throw new Error("Unknown exception");

  await sql.begin(async (tx) => {
    const [prev] = await tx<{ status: string }[]>`select status from exception_reviews where tenant_id = ${TENANT} and exception_key = ${key}`;
    await tx`insert into exception_reviews (tenant_id, exception_key, status, note, reviewer, reviewed_at)
             values (${TENANT}, ${key}, ${status}, ${note}, ${REVIEWER}, now())
             on conflict (tenant_id, exception_key) do update set status = excluded.status, note = excluded.note,
               reviewer = excluded.reviewer, reviewed_at = excluded.reviewed_at`;
    await tx`insert into audit_log (tenant_id, actor, action, object_type, object_id, detail)
             values (${TENANT}, ${REVIEWER}, 'exception.reviewed', 'exception', ${key},
                     ${JSON.stringify({ from: prev?.status ?? "open", to: status, note })}::text::jsonb)`;
  });
  revalidatePath("/", "layout");
}

const numOrNull = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

export async function saveMandate(formData: FormData) {
  await requireAccess();
  const agentId = String(formData.get("agentId") ?? "");
  const [current] = await sql<{ version: number; rules: MandateRules; autonomy_level: string }[]>`
    select version, rules, autonomy_level from mandates where tenant_id = ${TENANT} and agent_id = ${agentId} and is_active`;
  if (!current) throw new Error("No active mandate");

  const autonomy = String(formData.get("autonomy") ?? current.autonomy_level) as AutonomyLevel;
  if (!(autonomy in AUTONOMY_LABELS)) throw new Error("Invalid autonomy level");
  const tools = formData.getAll("allowedTools").map(String).filter(Boolean);
  const sensitive = String(formData.get("sensitiveFields") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const rules: MandateRules = {
    allowedTools: tools.length ? tools : current.rules.allowedTools,
    approvalThresholdEur: numOrNull(formData.get("approvalThresholdEur")),
    sensitiveFieldsRequireApproval: sensitive,
    spendCapRunEur: numOrNull(formData.get("spendCapRunEur")),
    spendCapMonthEur: numOrNull(formData.get("spendCapMonthEur")),
    identityMode: formData.get("identityMode") === "delegated_allowed" ? "delegated_allowed" : "agent_identity",
  };
  const note = String(formData.get("note") ?? "").trim().slice(0, 500) || null;
  const version = current.version + 1;

  await sql.begin(async (tx) => {
    await tx`update mandates set is_active = false where tenant_id = ${TENANT} and agent_id = ${agentId}`;
    await tx`insert into mandates (tenant_id, agent_id, version, autonomy_level, rules, note, created_by, is_active)
             values (${TENANT}, ${agentId}, ${version}, ${autonomy}, ${JSON.stringify(rules)}::text::jsonb, ${note}, ${REVIEWER}, true)`;
    await tx`insert into audit_log (tenant_id, actor, action, object_type, object_id, detail)
             values (${TENANT}, ${REVIEWER}, 'mandate.versioned', 'mandate', ${`${agentId}@v${version}`},
                     ${JSON.stringify({ from: current.rules, to: rules, autonomy, note })}::text::jsonb)`;
  });
  await requestReconcile(TENANT);
  revalidatePath("/", "layout");
  redirect(`/mandates?saved=${agentId}#${agentId}`);
}

export async function activateMandateVersion(formData: FormData) {
  await requireAccess();
  const agentId = String(formData.get("agentId") ?? "");
  const version = Number(formData.get("version"));
  await sql.begin(async (tx) => {
    const [row] = await tx`select 1 from mandates where tenant_id = ${TENANT} and agent_id = ${agentId} and version = ${version}`;
    if (!row) throw new Error("Unknown version");
    await tx`update mandates set is_active = (version = ${version}) where tenant_id = ${TENANT} and agent_id = ${agentId}`;
    await tx`insert into audit_log (tenant_id, actor, action, object_type, object_id, detail)
             values (${TENANT}, ${REVIEWER}, 'mandate.activated', 'mandate', ${`${agentId}@v${version}`}, '{}'::jsonb)`;
  });
  await requestReconcile(TENANT);
  revalidatePath("/", "layout");
  redirect(`/mandates?saved=${agentId}#${agentId}`);
}

export async function reconcileNow() {
  await requireAccess();
  const summary = await requestReconcile(TENANT);
  await sql`insert into audit_log (tenant_id, actor, action, object_type, object_id, detail)
            values (${TENANT}, ${REVIEWER}, 'reconcile.requested', 'tenant', ${TENANT}, ${JSON.stringify(summary)}::text::jsonb)`;
  revalidatePath("/", "layout");
}

/** Non-destructive: back to mandate v1 and no reviews, keeping all evidence. Safe for the shared app. */
export async function restoreDemoState() {
  await requireAccess();
  await sql.begin(async (tx) => {
    await tx`update mandates set is_active = (version = 1) where tenant_id = ${TENANT}`;
    await tx`delete from exception_reviews where tenant_id = ${TENANT}`;
    await tx`insert into audit_log (tenant_id, actor, action, object_type, object_id, detail)
             values (${TENANT}, ${REVIEWER}, 'demo.restored', 'tenant', ${TENANT}, '{}'::jsonb)`;
  });
  await requestReconcile(TENANT);
  revalidatePath("/", "layout");
  redirect("/sources?restored=1");
}

export async function resetDemo() {
  await requireAccess();
  if (!flags.allowReset) throw new Error("Reset is disabled in this deployment");
  await resetTenant(sql, TENANT);
  revalidatePath("/", "layout");
  redirect("/sources?reset=1");
}
