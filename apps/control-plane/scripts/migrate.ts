import path from "node:path";
import { pathToFileURL } from "node:url";
import postgres from "postgres";
import { databaseUrl } from "../src/db/url";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { seedTenant } from "../src/lib/seed";

const { url, external } = databaseUrl();

export async function migrateAndSeed() {
  const sql = postgres(url, { max: 1, prepare: !external, onnotice: () => {} });
  try {
    await migrate(drizzle(sql), { migrationsFolder: path.resolve(process.cwd(), "drizzle") });
    await seedTenant(sql);
    console.log("[db] migrations applied, demo tenant seeded");
  } finally {
    await sql.end();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  migrateAndSeed().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
