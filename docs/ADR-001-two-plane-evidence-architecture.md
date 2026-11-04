# ADR-001: Customer-side collection and event-based accountability

- **Status:** Accepted for the demo / pilot build
- **Scope:** Enterprises with deployed agents that act across email, spreadsheets, CRM and systems of record (ERP, HRIS)
- **First workflow:** Supplier invoice processing (accounts payable)

## Context

One agent workflow can read an email, update a spreadsheet, check a vendor in the ERP, post an invoice and
request an approval. Each system records activity differently, with different identifiers, timestamps and
identities. Systems of record usually don't know that an agent was involved, or which run caused a change.

To be accountable, the product has to answer, for every run:

- Which agent ran, for whom, and under whose credentials?
- What did it claim to do, and what did the system of record actually record?
- Did a person approve the consequential steps?
- What did it cost, including sub-agents and allocated platform fees?
- Did it achieve the business outcome (invoice posted and paid)?
- How complete and trustworthy is that evidence?

## Decision

A **two-plane architecture**, read-only first:

1. **Customer-side data plane** (`collector/`, Python, standard library only). It reads source-native exports
   with local credentials, normalizes them to one canonical event envelope, resolves identities against the
   customer directory, hashes or drops sensitive fields, validates against the shared contract, buffers in a
   durable outbox and ships authenticated, idempotent batches.
2. **SaaS control plane** (`apps/control-plane/`, Next.js + Postgres). It provides authenticated, tenant-scoped
   and idempotent ingestion; workflow reconstruction; evidence linking with explicit method and confidence;
   versioned mandates checked after the fact; scorecards; an exception review queue; and a product audit log.

**One contract** (`contracts/event-envelope.schema.json`) is the only data shape allowed to cross the trust boundary.
The collector and the ingestion API both validate against the same file.

**No universal proxy.** Agents use native connectors, vendor platforms and direct APIs. The product reconciles
what agent runtimes report against independent system-of-record evidence. Enforcement is deferred to specific,
supported tool boundaries once a customer picks one high-value control.

```mermaid
flowchart LR
  subgraph Customer network
    RT[Agent runtimes<br/>orchestrator spans · vendor platform export]
    SOR[Systems of record<br/>mailbox audit · workbook log · ERP change docs · payments · approvals]
    COL[Collector<br/>adapters → normalize → identity → redact → validate → outbox]
    RT --> COL
    SOR --> COL
  end
  COL -- "canonical events v1.0<br/>bearer token · idempotent batches" --> ING
  subgraph Control plane
    ING[Ingestion API<br/>contract + tenant + collector checks] --> EV[(events<br/>append-only)]
    EV --> REC[Reconciliation engine<br/>runs · links · mandate checks · exceptions]
    MAN[(Versioned mandates)] --> REC
    REC --> DER[(Derived tables<br/>rebuilt on every pass)]
    DER --> UI[Overview · Runs · Scorecard · Exceptions · Mandates · Sources]
    UI -- review decisions --> REV[(exception_reviews<br/>audit_log — durable)]
  end
```

## Key design choices in the implementation

| Concern | Choice | Why |
|---|---|---|
| Evidence model | Append-only `events` keyed by deterministic `event_id` | Re-shipping is idempotent, and derived state can always be rebuilt |
| Derived state | `runs`, `run_steps`, `mandate_checks` and `exceptions` are rebuilt on every reconciliation pass | Late evidence (approvals, payments) and mandate edits re-evaluate history without migrations |
| Human decisions | `exception_reviews` keyed by a **stable exception key**, plus `audit_log` | Reviews survive reprocessing; every decision is attributable |
| Linking | Direct reference (95%) → business key (85%) → time window (70%); −25 if identities disagree, −10 for delegated identities, capped at 50% when ambiguous | Every link is explainable, and the product shows uncertainty instead of hiding it |
| Cross-system key | `invoice_key = HMAC(salt, vendor + supplier invoice no)`, computed by the collector | Correlates ERP, approvals and runtime events without exporting the invoice number |
| Two-sided evidence | Runtime claims vs. system-of-record records, giving *confirmed*, *unconfirmed* and *contradicted* | This is how "ghost successes", duplicate postings and shadow writes are caught |
| Cost | Metered (tokens, credits) + allocated (platform fee by run count) + sub-agent roll-up | Allocation is labeled; cost per outcome includes failures |
| Mandates | Versioned JSON rules; the active version is applied to **all** history | "Draft mandate" impact analysis before any enforcement |
| Identity | Track initiating user, effective identity and identity type separately | A delegated human token is never treated as an agent identity |
| Database | Postgres (embedded binary locally; set `DATABASE_URL` for a managed instance) | Same engine as production; zero setup for demos |

## Consequences

- Connector and schema maintenance is a core capability. Adapters are small and versioned (`provenance.adapter_version`).
- Correlation is imperfect where sources lack IDs (for example, the vendor platform). That shows up as lower
  confidence and coverage, not as false certainty.
- The single-process reconciliation scheduler is fine for a pilot. Production needs a durable job queue and
  incremental reconciliation per workflow.
- Read-only means breaches are found after the fact. The demo states this explicitly.
