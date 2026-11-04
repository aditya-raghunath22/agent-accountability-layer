import "server-only";
import postgres from "postgres";

/**
 * Leads database (Neon via Vercel). Optional locally: without DATABASE_URL, leads are logged instead.
 * postgres.js doesn't understand `channel_binding`; prepared statements are off for pooled connections.
 */
function url(): string | null {
  const raw = process.env.DATABASE_URL;
  if (!raw) return null;
  try {
    const u = new URL(raw);
    u.searchParams.delete("channel_binding");
    return u.toString();
  } catch {
    return raw;
  }
}

const g = globalThis as unknown as { __tlSql?: postgres.Sql | null };

export function getSql(): postgres.Sql | null {
  if (g.__tlSql !== undefined) return g.__tlSql;
  const u = url();
  g.__tlSql = u ? postgres(u, { max: 3, idle_timeout: 20, connect_timeout: 15, prepare: false, onnotice: () => {} }) : null;
  return g.__tlSql;
}
