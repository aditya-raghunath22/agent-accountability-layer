import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";

const shared = path.resolve(process.cwd(), "../../contracts/event-envelope.schema.json");
const bundled = path.resolve(process.cwd(), "src/contracts/event-envelope.schema.json");

test("bundled contract matches the shared contract", { skip: !fs.existsSync(shared) && "shared contract not present" }, () => {
  assert.equal(fs.readFileSync(bundled, "utf8"), fs.readFileSync(shared, "utf8"), "run `npm run contract:sync`");
});
