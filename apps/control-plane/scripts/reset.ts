import postgres from "postgres";
import { databaseUrl } from "../src/db/url";
import { resetTenant } from "../src/lib/seed";
import { DEMO_TENANT } from "../src/lib/seed-data";

const { url, external } = databaseUrl();

const sql = postgres(url, { max: 1, prepare: !external, onnotice: () => {} });
resetTenant(sql, DEMO_TENANT.id)
  .then(() => console.log(`[db] tenant '${DEMO_TENANT.id}' reset: evidence, derived data, reviews and mandate edits removed`))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => sql.end());
