import EmbeddedPostgres from "embedded-postgres";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import postgres from "postgres";

export const PG_PORT = Number(process.env.AAL_PG_PORT ?? 54329);
const DATA_DIR = path.resolve(process.cwd(), ".data/pg");

async function isUp(): Promise<boolean> {
  const probe = postgres({ host: "127.0.0.1", port: PG_PORT, user: "aal", password: "aal", database: "postgres", connect_timeout: 2, max: 1, onnotice: () => {} });
  try {
    await probe`select 1`;
    return true;
  } catch {
    return false;
  } finally {
    await probe.end({ timeout: 1 });
  }
}

/** Start the local embedded Postgres (a real Postgres 18 binary) unless DATABASE_URL points elsewhere. */
export async function startPostgres(): Promise<() => Promise<void>> {
  if (process.env.DATABASE_URL) {
    console.log("[pg] DATABASE_URL set; using external Postgres");
    return async () => {};
  }
  if (await isUp()) {
    console.log(`[pg] already running on :${PG_PORT}`);
    return async () => {};
  }
  const fresh = !fs.existsSync(path.join(DATA_DIR, "PG_VERSION"));
  const pg = new EmbeddedPostgres({
    databaseDir: DATA_DIR,
    user: "aal",
    password: "aal",
    port: PG_PORT,
    persistent: true,
    autoRehydrateSymlinks: true,
    onLog: () => {},
    onError: (m) => {
      const s = String(m);
      if (/error|fatal/i.test(s)) console.error("[pg]", s.trim());
    },
  });
  if (fresh) {
    fs.mkdirSync(path.dirname(DATA_DIR), { recursive: true });
    console.log("[pg] initialising cluster in .data/pg");
    await pg.initialise();
  }
  await pg.start();
  if (fresh) await pg.createDatabase("aal");
  console.log(`[pg] Postgres ready on 127.0.0.1:${PG_PORT}`);
  return async () => {
    await pg.stop();
    console.log("[pg] stopped");
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  startPostgres().then((stop) => {
    console.log("[pg] Ctrl-C to stop");
    const shutdown = () => stop().then(() => process.exit(0));
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  });
}
