/**
 * Creates the leads table (idempotent). Run against the website's Neon database:
 *   DATABASE_URL=<unpooled url> npx tsx scripts/migrate.ts
 */
import postgres from "postgres";

const raw = process.env.DATABASE_URL;
if (!raw) {
  console.error("DATABASE_URL is required");
  process.exit(1);
}
const u = new URL(raw);
u.searchParams.delete("channel_binding");
const sql = postgres(u.toString(), { max: 1, prepare: false, onnotice: () => {} });

async function main() {
  await sql`
    create table if not exists leads (
      id            bigserial primary key,
      created_at    timestamptz not null default now(),
      kind          text not null check (kind in ('demo', 'contact')),
      first_name    text not null,
      last_name     text not null,
      email         text not null,
      company       text not null,
      job_title     text,
      role          text,
      company_size  text,
      region        text,
      workflows     text[] not null default '{}',
      inquiry_type  text,
      message       text,
      consent       boolean not null,
      source_path   text,
      referrer      text,
      utm           jsonb not null default '{}'::jsonb,
      ip_hash       text,
      status        text not null default 'new',
      notified      boolean not null default false
    )`;
  await sql`create index if not exists leads_created_at on leads (created_at desc)`;
  await sql`create index if not exists leads_ip_recent on leads (ip_hash, created_at)`;
  console.log("[db] leads table ready");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => sql.end());
