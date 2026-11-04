# Control plane

Next.js 16 + Postgres. See the repository README for the demo, and `docs/ADR-001-two-plane-evidence-architecture.md` for the design.

```bash
npm install
npm run stack        # embedded Postgres 18 + migrations + seed + next dev on :3000
npm test             # reconciliation engine tests
npm run db:reset     # wipe the demo tenant's evidence, reviews and mandate edits
```

| Path | Purpose |
|---|---|
| `src/app/api/v1/ingest` | Authenticated, tenant-scoped, idempotent ingestion; validates against `../../contracts/event-envelope.schema.json` |
| `src/app/api/v1/reconcile` | Rebuilds derived state for the collector's tenant |
| `src/lib/reconcile/engine.ts` | Pure workflow reconstruction: runs, evidence links, mandate checks, exceptions |
| `src/lib/reconcile/persist.ts` | Loads evidence, writes derived tables in one transaction, coalesces concurrent requests |
| `src/db/schema.ts`, `drizzle/` | Schema and migrations |
| `src/app/*` | Overview, Runs, Scorecard, Exceptions, Mandates, Evidence sources |

Set `DATABASE_URL` to use an external Postgres instead of the embedded one.
