import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";
import { databaseUrl } from "./url";

const { url, external } = databaseUrl();
export const DATABASE_URL = url;

type Globals = { __aalSql?: postgres.Sql };
const g = globalThis as unknown as Globals;

// One pool per process; survives dev hot reloads. Serverless instances keep the pool small, and
// prepared statements are off because transaction-mode poolers (PgBouncer) don't support them.
export const sql: postgres.Sql =
  g.__aalSql ??
  postgres(url, {
    max: process.env.VERCEL ? 3 : 10,
    idle_timeout: 20,
    connect_timeout: 15,
    prepare: !external,
    onnotice: () => {},
  });
if (process.env.NODE_ENV !== "production") g.__aalSql = sql;

export const db = drizzle(sql, { schema });
export { schema };
