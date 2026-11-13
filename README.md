# Agent Accountability Layer: discovery-call demo

A working demo of the **mandate · ledger · scorecard** idea for AI agents that work across business systems.
It's built around one workflow: **supplier invoice processing**, run by three agents at a fictional company
(Nordwind Logistics GmbH, Berlin) across email, a spreadsheet tracker, an ERP and an approvals tool.

It's a real two-plane system, not a clickable mock:

- A **customer-side collector** (Python, standard library only) reads source-native exports, minimizes and
  hashes sensitive data, and ships canonical events.
- A **control plane** (Next.js 16 + Postgres) rebuilds every workflow run from those events and checks what agents
  *claimed* against what the systems of record *recorded*.

The data is simulated. The detection is not: the control plane doesn't know the seeded stories, and finds them from the evidence.

## Quick start

Needs Node.js 20+ (installed via nvm) and Python 3.9+. No Docker and no Postgres install; an embedded Postgres 18 binary is used.

```bash
./demo.sh            # starts Postgres + control plane, generates sample sources, runs the collector
open http://localhost:3000
```

Other commands:

```bash
./demo.sh collect    # re-ship evidence (idempotent: duplicates are ignored server-side)
./demo.sh reset      # wipe evidence, reviews and mandate edits (control plane must be running)
```

Manual steps, if you prefer two terminals:

```bash
cd apps/control-plane && npm install && npm run stack        # terminal 1
cd collector && python3 -m aal_collector simulate --out sample_sources \
  && python3 -m aal_collector run --config config/collector.demo.json   # terminal 2
```

## Hosted demo (shared with the team)

**https://demo.thetalayer.io** (also reachable at agent-accountability-demo.vercel.app). Run `./hosted.sh info` for the shared username and password.

| Piece | Where |
|---|---|
| Code | GitHub [`aditya-raghunath22/agent-accountability-layer`](https://github.com/aditya-raghunath22/agent-accountability-layer) (private) |
| Control plane | Vercel project `theta-layer/agent-accountability-demo` (Root Directory `apps/control-plane`), region Frankfurt (`fra1`). Every push to `main` deploys to production, and other branches get preview deployments behind Vercel login plus the shared password |
| Database | Neon Postgres (free plan, Frankfurt) via the Vercel marketplace; `DATABASE_URL` is injected by Vercel |
| Access | Shared password (HTTP basic auth) on every page and server action. The collector API uses its own bearer token, and generated per-deployment URLs additionally require Vercel login |
| Secrets | `apps/control-plane/.vercel/aal-secrets.env` on this laptop only (git-ignored, never uploaded) and in Vercel env vars |
| Evidence | Shipped from this laptop by the collector, so the hosted app holds only minimized canonical events, exactly as in a customer pilot |

```bash
./hosted.sh info              # URL + shared login
./hosted.sh deploy            # migrate Neon, push main, wait until the commit is live
./hosted.sh load              # (re)ship the demo evidence to the hosted app (idempotent)
./hosted.sh rotate-password   # new shared password + redeploy
```

The hosted app behaves like local with three differences, all set by environment variables:

- **Password required:** `AAL_BASIC_AUTH_PASSWORD` is set.
- **No destructive reset:** `AAL_ALLOW_RESET=false`. Visitors use **Evidence sources → Restore demo state** instead, which reactivates the v1 mandates and clears reviews while keeping all evidence.
- **Reconciliation:** runs once when the collector finishes shipping, rather than after every batch (`AAL_RECONCILE_ON_INGEST=false`).

Local development is unchanged: without those variables there's no password and everything is enabled.

**Database migrations aren't run by the Vercel build.** If a change adds a migration (`npm run db:generate`), deploy with
`./hosted.sh deploy` (migrate, then push) rather than a plain `git push`. Code-only changes can simply be pushed.

## Company website: thetalayer.io

The public marketing site lives in `apps/website` (Next.js 16, statically rendered). It's a separate Vercel project
(`theta-layer/thetalayer-website`) built from the same repo, with its own Neon database for leads and Resend for email.

| Piece | Where |
|---|---|
| Pages | Home, Platform (overview, how it works, integrations, security), Solutions ×5, Pilot, Resources + 3 articles, Company, Contact, Book a Demo, legal (privacy, terms, cookies, imprint) |
| Book a Demo | Form → Postgres (`leads` table, Neon Frankfurt) → instant email alert via Resend (EU) to `LEAD_NOTIFY_EMAIL` (aditya@thetalayer.io) |
| Lead list | `https://thetalayer.io/leads` (basic auth: credentials in `apps/website/.vercel/website-secrets.env`), with CSV export |
| Brand | `src/components/logo.tsx` (θ mark), tokens in `src/app/globals.css`, messaging rules in `apps/website/CONTENT_BRIEF.md` |
| Company details | **Fill in `apps/website/src/lib/company.ts`** before announcing. The legal pages show a draft banner until every placeholder is replaced |

Both Vercel projects skip builds when their folder didn't change (`ignoreCommand` in each `vercel.json`), so a website
edit only redeploys the website. Requesters get a confirmation from `team@thetalayer.io`; replies go to `LEAD_REPLY_TO`
(aditya@thetalayer.io). Turn confirmations off with `LEAD_CONFIRMATION_EMAIL=false` and redeploy.

## 10-minute talk track for discovery calls

Numbers below are from the seed-42 demo: 879 invoices, 3 agents, €936 agent spend over 8 weeks.

1. **Overview (1 min).** "You have three agents in AP, on two platforms. Here's what they cost (**€1.22 per completed invoice**), how much finished without a person touching it (**79%**), and how much of what they *claim* we could confirm in your ERP (**99.7%**)." Then ask: *Could you produce these four numbers today?*
2. **Spend decision (2 min).** Click the regression insight. DACH v2.4.0 shipped on 5 Oct, and cost per completed invoice went from **€0.70 to €2.40**. Open the most expensive run (`/runs/run_08c1e60818ea73dfcc272e433c6c6f3e`) to show the retry loop step by step, then show the monthly cap burn-down on Scorecard. *Who would have noticed this, and when?*
3. **Routing decision (1 min).** On Scorecard, by invoice type: the Benelux vendor agent completes standard PO invoices for **€0.57 vs €1.85**, but completes only 64% of multi-line invoices without a takeover. Routing is per invoice type, not per agent. Point out that the saving is labeled *modeled*.
4. **Trust (2 min).** Open a run with a duplicate posting (`/runs/vps_6b24834f-d054-46c7-991b-5e9b12a54b69`). The agent said "timeout", the ERP says "posted", then the agent retried and posted again, and **both documents were paid**. Expand "Show evidence envelopes" to show exactly what left the customer network.
5. **Control (2 min).** Exceptions, high severity: 4 invoices over €10k posted without approval, 3 bank-account changes without approval (two to the *same* new IBAN), and 2 ERP postings made with the agent's credentials at 02:13 on a Sunday with no agent run. Confirm one and show the audit trail.
6. **Mandate (1 min).** On Mandates, raise the DACH monthly cap and save. History is re-checked and the exception disappears. "This is how you draft a mandate before anyone enforces it."
7. **Security review (1 min).** On Evidence sources, walk through the trust boundary, the redactions applied (IBANs, message IDs and invoice numbers hashed; bodies, subjects and cell values dropped) and per-source gaps. Run `python3 -m aal_collector preview --config config/collector.demo.json --source erp.change_log --limit 1` to show raw vs. exported side by side.

Close by asking: *Which of these would you act on first, and who would own it?* Between calls, use **Restore demo state** (hosted) or `./demo.sh reset && ./demo.sh collect` (local).

## What's in the box

```
contracts/                 canonical event envelope (JSON Schema) + semantics: the only data that leaves the customer
collector/                 customer-side data plane: adapters, identity resolution, redaction, outbox, shipping, simulator
apps/control-plane/        Next.js app: ingestion API, reconciliation engine, UI, Postgres schema + migrations
docs/ADR-001-…md           architecture decision record (two-plane evidence architecture)
demo.sh                    one-command demo
```

| Screen | What it shows | Buyer decision it supports |
|---|---|---|
| **Overview** | Spend, cost per completed invoice, straight-through rate, evidence coverage, compliance; computed insights | Where to look first |
| **Runs → run detail** | The evidence chain: trigger email → agent steps → ERP/workbook/approvals records → approver → payment, with link method and confidence for every step and the raw envelope behind it | "Can we trust what the agent says it did?" |
| **Scorecard** | Agent and version comparison, cost and straight-through rate by invoice type, monthly cap burn-down, mandate compliance by rule, metric definitions | Routing, renewal, build vs. buy |
| **Exceptions** | Review queue with playbooks; decisions are written to an audit log and kept when evidence is reprocessed | Who owns each finding |
| **Mandates** | Versioned rules per agent (tools, approval threshold, sensitive fields, spend caps, identity); editing one re-checks all history | Drafting mandates before enforcing them |
| **Evidence sources** | Trust boundary, per-source gaps, linking methods, redactions, ingestion batches, reconciliation runs | Security review, data-protection sign-off |

## Architecture in one paragraph

Agent runtimes (an in-house orchestrator emitting OpenTelemetry GenAI-style spans, and a vendor agent platform
that only exports sessions and credits) and systems of record (mailbox audit, workbook log, ERP change documents,
payment runs, approvals) are read by the **collector** inside the customer network. It normalizes everything to
`contracts/event-envelope.schema.json`, resolves identities, hashes IBANs, message IDs and supplier invoice numbers
(the last into a cross-system `invoice_key`), and drops bodies, subjects, comments, cell values and raw tool payloads. It ships
idempotent batches to `POST /api/v1/ingest`. The **control plane** validates each event against the same schema,
enforces tenant and collector identity, stores evidence append-only, and rebuilds derived state on every pass:
workflow runs, timeline steps, mandate checks and exceptions. Human review decisions and mandate versions are
durable and audited. See `docs/ADR-001-two-plane-evidence-architecture.md`.

## Seeded stories the demo detects

| Story | Where it shows up |
|---|---|
| DE agent v2.4.0 adds an extraction retry loop on multi-line invoices; cost per completed invoice jumps | Overview insight and chart marker; Scorecard version rows; run cost caps; monthly cap |
| v2.4.0 misparses "12.450,00" and posts 4 invoices over €10k without approval | Mandate breach (high), with the run's evidence chain |
| Vendor-master sub-agent changes bank accounts with no approval, two of them to the **same** new IBAN | Mandate breach plus bank account reuse (fraud signal) |
| Vendor platform agent times out, retries, and the ERP ends up with two postings, both paid | Duplicate posting; contradicted write (agent said "timeout", ERP says posted) |
| Runtime says "posted DE01-…", but the ERP has no such document | Unconfirmed write ("ghost success") |
| Someone uses the DE agent's technical ERP user in a dialog transaction at 02:13 on a Sunday | Unattributed write (credential misuse) |
| Benelux agent runs on a clerk's delegated credentials | Delegated identity finding; lower link confidence |
| Benelux agent is far cheaper on standard PO invoices at a similar straight-through rate, but weak on multi-line | Routing insight (modeled saving) and quality warning |

## Tests

```bash
cd apps/control-plane && npm test          # reconciliation engine unit tests
cd collector && python3 -m unittest discover -s tests
```

## What's real vs. simulated

- **Real:** the contract, the collector pipeline (adapters, identity, redaction, outbox, retrying shipper), authenticated
  idempotent ingestion, Postgres schema and migrations, the reconciliation engine, versioned mandates with
  re-evaluation, the review workflow and the audit log.
- **Simulated:** the source exports (`collector/sample_sources/`), generated deterministically from `collector/SIMULATION.md`.
  Real connectors would replace the file adapters with API readers (Graph audit API, ERP change-document extracts,
  vendor platform admin exports, OTel collector export).
- **Not built (deliberately):** agent registry and lifecycle, evidence export packs, SSO/RBAC (the hosted demo uses one shared password),
  enforcement at tool boundaries, incremental reconciliation and a durable job queue.
