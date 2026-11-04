/**
 * Copies the shared contract (repo/contracts) into the app so it is bundled into deployments that only
 * upload this directory. No-op when the repo copy isn't present (e.g. on the hosting provider's builder).
 */
import fs from "node:fs";
import path from "node:path";

const SOURCE = path.resolve(process.cwd(), "../../contracts/event-envelope.schema.json");
const TARGET = path.resolve(process.cwd(), "src/contracts/event-envelope.schema.json");

if (!fs.existsSync(SOURCE)) {
  console.log("[contract] shared contract not found; using bundled copy");
} else {
  const next = fs.readFileSync(SOURCE, "utf8");
  const cur = fs.existsSync(TARGET) ? fs.readFileSync(TARGET, "utf8") : null;
  if (cur !== next) {
    fs.mkdirSync(path.dirname(TARGET), { recursive: true });
    fs.writeFileSync(TARGET, next);
    console.log("[contract] bundled copy updated from contracts/event-envelope.schema.json");
  }
}
