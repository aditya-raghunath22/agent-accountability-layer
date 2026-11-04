/**
 * Local: embedded Postgres on :54329. Hosted: DATABASE_URL (e.g. Neon's pooled connection string).
 * postgres.js doesn't understand `channel_binding`, so it's removed; TLS still follows `sslmode`.
 */
export function databaseUrl(): { url: string; external: boolean } {
  const raw = process.env.DATABASE_URL;
  if (!raw) return { url: "postgres://aal:aal@127.0.0.1:54329/aal", external: false };
  try {
    const u = new URL(raw);
    u.searchParams.delete("channel_binding");
    return { url: u.toString(), external: true };
  } catch {
    return { url: raw, external: true };
  }
}
