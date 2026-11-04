/**
 * One command for the local demo control plane:
 * embedded Postgres → migrations + seed → `next dev` (or `next start` with --prod).
 */
import { spawn } from "node:child_process";
import { startPostgres } from "./pg";
import { migrateAndSeed } from "./migrate";

async function main() {
  await import("./sync-contract");
  const stopPg = await startPostgres();
  await migrateAndSeed();

  const prod = process.argv.includes("--prod");
  const port = process.env.PORT ?? "3000";
  const child = spawn("npx", ["next", prod ? "start" : "dev", "-p", port], { stdio: "inherit", env: process.env });

  let stopping = false;
  const shutdown = async () => {
    if (stopping) return;
    stopping = true;
    child.kill("SIGINT");
    await stopPg();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
  child.on("exit", () => void shutdown());
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
