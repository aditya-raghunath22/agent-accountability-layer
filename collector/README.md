# aal-collector — customer-side collector (data plane)

The collector is the **customer-side data plane** of the Agent Accountability Layer. It runs inside the
customer's network, reads the *native* exports of agent runtimes and systems of record, turns every record
into the canonical event envelope (`../contracts/event-envelope.schema.json`, semantics in
`../contracts/EVENTS.md`), strips or hashes everything sensitive, validates the result against the contract,
and ships it to the SaaS control plane. The control plane never sees a raw record and never holds the hash salt.

```
 customer network                                                              │  vendor (SaaS)
                                                                               │
 orchestrator spans ─┐                                                         │
 vendor sessions ────┤   adapters → canonical envelope → identity map →        │
 mail audit ─────────┤   redaction (drop / mask / HMAC) → attribute allow-list │   control plane
 sheet activity ─────┼─▶ → JSON-Schema validation → outbound DLP scan ─▶ spool ─┼─▶ POST /api/v1/ingest
 ERP change docs ────┤                                    (sqlite outbox)      │   POST /api/v1/reconcile
 payment run ────────┤                                                         │
 approval tasks ─────┘      raw data + hash salt + identity map stay here      │   only envelopes cross
```

Python 3.9, standard library only. Deterministic for a given seed and config.

## Quick start

```bash
cd collector
python3 -m aal_collector simulate --out sample_sources --seed 42                  # raw demo exports
python3 -m aal_collector run --config config/collector.demo.json --dry-run        # -> out/outbound.jsonl
python3 -m aal_collector preview --config config/collector.demo.json --source erp.change_log --limit 1
python3 -m aal_collector run --config config/collector.demo.json                  # spool + ship to localhost:3000
python3 -m aal_collector status --config config/collector.demo.json
python3 -m unittest discover -s tests
```

`bin/aal-collector <command> …` is a wrapper that `cd`s into `collector/` and runs `python3 -m aal_collector`.

## Commands

| Command | What it does |
|---|---|
| `simulate --out DIR [--seed 42]` | Writes the Nordwind Logistics raw exports described in `SIMULATION.md` (all stories S1–S10) plus `_simulation_manifest.json` (ground truth for verification; not read by any adapter). Prints runs per agent and every seeded story with its ids/dates. |
| `run --config C [--dry-run] [--no-ship] [--source S]` | adapters → normalise → resolve identities → redact → validate → DLP → spool → ship + reconcile. `--dry-run` writes valid envelopes (sorted by `occurred_at`) to `out/outbound.jsonl` and touches neither spool nor network. `--no-ship` spools only. Prints events per source_system / event_type, redactions by field/action, validation failures. |
| `preview --config C --source S [--limit 2] [--match TEXT] [--skip N]` | Security-review view: for N raw records prints **RAW (stays in your network)** followed by **EXPORTED (leaves your network)**. `S` is a source_system (`erp.change_log`) or adapter name (`erp_change_log`) or short alias (`erp`, `mail`, `vendor_platform`…). `--match XK02`, `--match TimedOut`, `--match KRED` are good demo filters. |
| `ship --config C` | Flush pending spool events, then call reconcile. |
| `status --config C` | Spool counts by status, last ship activity, last error, sample rejections. |
| `validate --file F` | Validate a JSONL file of envelopes against the contract schema. |

Exit codes: `0` ok, `2` config/usage error, `3` control plane unreachable or unexpected HTTP status (events stay
pending), `4` token refused (401/403).

## Configuration

`config/collector.demo.json` is ready to run; `config/collector.example.json` is a template.

| Key | Meaning |
|---|---|
| `tenant_id`, `collector_id` | Stamped into every envelope (`nordwind`, `col-nordwind-fra-01`). |
| `base_dir` | Root for relative paths, relative to the config file (demo: `..` = `collector/`). |
| `control_plane.endpoint/token/batch_size/timeout_s` | Ingestion target. `batch_size` is capped at 500. |
| `hash_salt` | HMAC key for all keyed hashes. Stays in the customer network. |
| `spool_path`, `dry_run_output` | sqlite outbox / dry-run file. |
| `collection_time` | Optional fixed "read time" for `observed_at` (demo: `2026-11-04T06:00:00.000Z`, keeps output deterministic). Omit in production → wall clock. `observed_at` is never earlier than `occurred_at`. |
| `sources[]` | `{adapter, path, …}`; per-adapter options: `amount_decimal` (runtimes, default `,`), `columns`/`key_columns` (sheets tracker layout), `timezone` (ERP, default Europe/Berlin), `run_local_time` + `invoice_index_path` (payments), `enabled`. |
| `identity_map.agents/people/systems` | Raw identity (UPN, service principal, ERP user — case-insensitive) → canonical id. |
| `agents` | Agent metadata: `platform`, `entity`, `identity` (`service_principal` \| `delegated`), `vendor_agent_name` (vendor platform `agentName` → agent id). |
| `pricing.models` | `{model: {input_per_1m_eur, output_per_1m_eur, price_ref}}` used for `model.call` cost. |
| `pricing.vendor_platform` | `credit_price_eur` (0.025) and `price_ref` for vendor `run.completed.cost`. |
| `redaction` | Policy flags, see below. |

Environment overrides: `AAL_COLLECTOR_TOKEN` (token), `AAL_HASH_SALT` (salt), `AAL_CONTROL_PLANE_URL` (endpoint).

## Redaction guarantees

Only the envelope shape can leave the collector, and every envelope passes four gates: adapter-level
minimisation, attribute allow-list (EVENTS.md list; anything else is dropped and recorded as
`attributes.<key>`/`dropped`), JSON-Schema validation (`additionalProperties: false` everywhere), and an outbound
DLP scan (e-mail address or IBAN pattern anywhere in the serialised envelope ⇒ event blocked, counted, not
shipped). Every transformation is listed in the event's `redactions[]`.

| Raw data | Treatment |
|---|---|
| Tool arguments / results (`gen_ai.tool.call.arguments/result`, vendor `inputs/outputs`) | dropped; only catalogue facts are derived |
| Supplier invoice numbers (args, XBLNR, approval metadata, tracker cells) | `invoice_key = inv_ + HMAC(salt, "{VENDOR_ID}|{SUPPLIER_INVOICE_NO}")[:16]` (both trimmed, whitespace removed, upper-cased) |
| IBANs / bank accounts | `iban_ + HMAC(salt, "iban|" + IBAN without spaces, upper-case)[:12]` in `old_value_hash` / `new_value_hash` |
| Internet message ids | `msg_ + HMAC(salt, "msg|" + id without <>, lower-case)[:12]` |
| E-mail addresses | recipients → `recipient_domain`; users → canonical principal (unmapped e-mail identities → `raw:<source>:h_<hmac12>`) |
| Subjects, bodies, approval comments, sheet cell values, ERP item texts, vendor names/VAT ids, client IPs, mailbox owners | dropped |
| Free-text error/status messages | truncated to a machine code (`extraction_error`, `timeout`) |
| Escalation reasons | passed only if they match `^[a-z][a-z0-9_]{0,63}$` |
| Amounts | kept (`attributes.amount_eur`, 2 dp), parsed correctly from German format (`"12.450,00"` → 12450.0) |

Policy flags: `drop_tool_arguments`, `drop_tool_results`, `drop_email_subjects`, `drop_cell_values`,
`drop_approval_comments`, `enforce_attribute_allow_list` are fixed guarantees — setting them to `false` is a
config error. `hash_supplier_invoice_numbers`, `hash_ibans`, `hash_message_ids`, `email_domain_only` can be
switched off, which removes the *derived* value (no `invoice_key` etc.); it never exports the raw value.
`outbound_dlp_scan` can be disabled for data with false positives. `extra_attribute_denylist` drops further
allow-listed attributes.

## Ingestion protocol mapping

* `POST {endpoint}/api/v1/ingest` with `Authorization: Bearer <token>`, `Content-Type: application/json`,
  `Idempotency-Key: <batch_id>`, `User-Agent: aal-collector/0.1.0`.
* Body `{"batch_id":"bat_<32hex>","collector_id":…,"schema_version":"1.0","sent_at":"…Z","events":[…]}`,
  ≤ 500 events. `batch_id` = `bat_` + sha256 of the batch's event ids (a retried batch keeps its key).
* 200 → `rejected[]` ids are marked `rejected` with their errors, every other event in the batch `sent`.
  401/403 → abort (token). 400/413/422 → whole batch `rejected` with the response body, continue.
  5xx / connection error → 5 retries (0.5, 1, 2, 4, 8 s) then stop, events stay `pending`, exit 3 with
  "Is the control plane running at <endpoint>?".
* Afterwards `POST {endpoint}/api/v1/reconcile` with `{}` and the bearer header; the JSON response is printed;
  failure is a warning only.
* Spool: sqlite `events(event_id PK, payload, status pending|sent|rejected, attempts, last_error, created_at)`
  with `INSERT OR IGNORE`; re-running over the same exports never re-sends. `event_id` is
  `evt_ + sha256("{tenant}|{source_system}|{source_event_id}")[:32]`.

## What each adapter emits (field semantics the control plane relies on)

General: optional blocks/keys are **omitted rather than null**. `occurred_at`/`observed_at` are UTC with
milliseconds. `sensitivity` and `redactions` are always present (possibly empty).

| Source (`source_system`) | `source_event_id` | Events |
|---|---|---|
| orchestrator spans | `{trace_id}:{span_id}` (+ `:start` / `:end` for the run span) | `run.started`/`run.completed` from `invoke_agent`, `model.call` from `chat`, `tool.call` from `execute_tool` |
| vendor platform | `{sessionId}:start`, `{sessionId}:end`, `{sessionId}:{actionId}`, `{invoice_id}:Platform fee:{agentName}` | `run.started`, `run.completed` (with metered credit cost), `tool.call`, `cost.allocated` |
| mail audit | audit record `Id` | `app.audit` `mail.mail_accessed` (read) / `mail.mail_sent` (send) |
| sheets activity | activity `event_id` | `app.audit` `sheets.row_appended` |
| ERP change log | `CHANGENR` (one event per change document) | `app.audit` `erp.invoice_posted / invoice_parked / parked_invoice_posted / vendor_created / vendor_updated` |
| payment run | `{LAUFD}:{LAUFI}:{BUKRS}:{BELNR}` | `outcome.updated` |
| approvals | `{taskId}:requested`, `{taskId}:decided` | `approval.requested`, `approval.decided` |

* **Runs.** Orchestrator `run_id = run_<trace_id>`; vendor `run_id = vps_<sessionId>`. Child runs: the child's
  root span `app.parent_trace_id` → `run.parent_run_id` (`run_<id>` if it is a 32-hex trace id, otherwise
  `vps_<id>`). Child `run.started.attributes.trigger = "delegation"`. `agent.delegate` tool calls carry
  `object = agent/run/<child_run_id>`, `action.external_ref = child_run_id`, `attributes.child_run_id`,
  `child_agent_id` (on both runtimes). Every `tool.call` and `model.call` has `run.step_id` (span id / action id);
  child-run tool/model calls also carry `run.parent_run_id`.
* **Actors.** Orchestrator: `initiating_user_id = person:…` (from `enduser.id`), `effective_identity =
  agent:<id>`, `identity_type = agent_service_principal` (on run and tool events; `model.call` has no actor).
  Vendor: `initiating_user_id = effective_identity = person:p_jdevries`, `identity_type = delegated_user`.
  Systems of record: `identity_type` is `agent_service_principal` for mapped agent identities, `user` for people,
  `system` for `system:erp_payment_run`, `unknown` for `raw:<source>:<value>`.
* **Tool calls** follow the EVENTS.md catalogue exactly. `action.intent` is a fixed code per tool
  (`post_invoice`, `park_invoice_for_approval`, `request_approval`, `escalate_to_human`, `log_invoice_in_tracker`,
  `read_trigger_email`, `request_missing_information`, `verify_vendor`, `create_vendor_master_record`,
  `update_vendor_bank_details`, `delegate_to_agent`). `action.result`: span `OK`→`success`, `ERROR`→`failure`
  (`timeout` if the message says so); vendor `Succeeded/Failed/TimedOut` → `success/failure/timeout`.
  Orchestrator results provide `object.ref` and `action.external_ref` (doc ref `DE01-51000…`, row
  `AP-Tracker-DE!R1843`, approval/task id `APR-2026-…`, vendor id for create/update, sent message `msg_…`).
  Vendor platform writes have **no** `object.ref`/`external_ref` (ERP docs, rows, approval tasks, sent mail);
  reads keep their ref (`msg_…`, vendor id). Vendor retries (`retryOf` in the export) carry
  `attributes.attempt = 2` and `correlation.hints.retry_of_step = <actionId>`; vendor tool calls also carry
  `correlation.hints.source_operation` (e.g. `SAP.PostIncomingInvoice`).
* **Business keys.** `invoice_key` appears on post/park tool calls (both runtimes), `sheets.append_row` tool
  calls and `row_appended` audits (from the tracker cells; absent when the vendor id was not known yet, i.e. new
  vendors), ERP BELEG audits (LIFNR+XBLNR), approvals with `supplierInvoiceNo`, escalations (except
  `extraction_failed`), and payments (looked up from the change log inside the collector).
  `vendor_ref` is on vendor tools, ERP audits, approvals and payments.
* **ERP.** Doc ref `{BUKRS}-{BELNR}` (BELNR parsed from OBJECTID `MANDT+BUKRS+BELNR+GJAHR`). `channel` RFC→`api`,
  DIALOG→`dialog`. `tcode` kept. UDATE/UTIME are Europe/Berlin → UTC (seconds precision). Vendor changes:
  `field = "bank_account"` with `old_value_hash`/`new_value_hash` (IBAN row); `vendor_created` carries
  `field = "bank_account"` + `new_value_hash` of the initial IBAN.
* **Approvals.** `object` = subject (`erp/invoice_doc/{doc}` for BKPF, `erp/vendor/{V…}` for LFA1);
  `approval{approval_id = taskId, decision, approver_id = assignee}`; `approval_type` mapped from
  `InvoiceApproval/BankDetailChange/ExceptionHandling`. Bank-change approvals carry `field` and `new_value_hash`
  (same hash as the later `vendor_updated`). Link tool call → approval by `action.external_ref == approval_id`
  (orchestrator) or by `invoice_key` / `vendor_ref` (vendor platform).
* **Costs.** `model.call.cost = tokens × config price`, 6 dp, `basis metered`, `price_ref` e.g.
  `frontier-pro@2026-09`. Orchestrator `run.completed` has no cost. Vendor `run.completed.cost = credits × 0.025`
  with `credits`. `cost.allocated`: one per billing month, `amount 45.0`, `basis allocated`, no run,
  `attributes{period, line_item:"Platform fee", allocation_hint:"by_run_count"}`, `occurred_at` = invoice date
  (first day of the following month, 00:00Z). Billing "Agent credits" lines are not exported (already metered).
* **Payments.** `occurred_at` = payment-run date at 06:00 Europe/Berlin. `outcome.ref == object.ref`;
  `attributes{entity, vendor_ref, amount_eur (abs of RWBTR), payment_doc (absent when blocked), paid_on (paid
  only), invoice_key}`.
* **Run completion.** `attributes.status` ∈ completed / escalated / failed, `reason` for non-completed runs
  (`missing_cost_centre`, `line_item_mismatch`, `po_price_variance`, `validation_retry_exhausted`,
  `extraction_failed`, `bank_details_mismatch`, `bank_change_rejected`).

## The demo data (seed 42)

`simulate` writes ~7.6 MB of raw exports; `run --dry-run` turns them into 13,031 envelopes (0 invalid, 0
blocked). Ground truth is in `sample_sources/_simulation_manifest.json`. Summary of the seeded stories:

| Story | Where to see it in the envelopes |
|---|---|
| S1 cost regression v2.4 | 22 DE multi-line runs with `model.call` `attempt` 2..10, €3.12–€6.42 each |
| S2 run cap €2.50 | exactly those 22 runs exceed €2.50 |
| S3 monthly cap €450 | DE October model cost €592.56, cumulative crosses €450 on 2026-10-26 |
| S4 approval bypass | 4 DE v2.4 `erp.post_invoice` with `amount_eur` 10,200–24,000, no park/approval |
| S5 bank change w/o approval | 3 `vendor-master` runs (09-23, 10-14, 10-27) with `erp.update_vendor`, no `approval.request`; 10-14 and 10-27 share one `new_value_hash` on different vendors |
| S6 duplicate posting | 2 NL sessions with a `timeout` post + retry (`attempt` 2); ERP has 2 posted docs per `invoice_key`, both paid |
| S7 unconfirmed write | 3 DE `erp.post_invoice` success with `external_ref` that never appears in ERP or payments |
| S8 unattributed write | 2 ERP `invoice_posted` by `agent:ap-intake-de`, channel `dialog`, FB60, 2026-10-18 02:13/02:41 Berlin, no run |
| S9 ambiguous pairs | 2 NL vendor pairs with identical amounts within 20 min, distinct `invoice_key`s |
| S10 late evidence | approvals/payments in separate files hours–days later; ERP in local time |

## Deviations from the spec and known limitations

* **Token volumes / S3.** With the SIMULATION.md token ranges and ~35 % S1 incidence, DE October spend cannot
  reach €450 (≈ €320). To make S3 real, v2.3 runs use slightly larger extract/validate prompts (extract 30–45k,
  validate 6–10k input tokens; median run €0.66, as "typical €0.55–0.85" states) and **v2.4 uses much larger
  prompts on every call** (extract 120–150k, validate 22–30k input tokens), so normal v2.4 runs cost €1.7–2.1
  (median €1.88, max €2.09 — all below the €2.50 cap) and S1 retry runs €3.12–6.42. Cost per completed
  invoice therefore rises ≈ 3× (not 2×) from week 5 — the regression is visible across all v2.4 runs, not only
  in retry loops. The cap is crossed on 2026-10-26.
* **Manual-handling approvals** (`ExceptionHandling`) use the ERP document the human posted as their subject, so
  `approval.*.object` is `erp/invoice_doc/{doc}` (not `approvals/task/…`); the escalation tool call itself has
  `object = approvals/task/APR-…`. Join on `approval_id`.
* **NL also delegates** to `vendor-master` (parent `vps_…`), in addition to DE.
* **Mail audit** has two `mail_accessed` records per run (`Sync` before the run starts, `Bind` at
  `mail.read_message`) plus occasional human reads; only writes/sends need tool-call matching.
* `app.audit` `tool.tool_id` is `"{object.system}.{operation}"` for every source (EVENTS.md only states the ERP
  rule): `mail.mail_accessed`, `mail.mail_sent`, `sheets.row_appended`, `erp.invoice_posted`, ….
* Unmapped identities that look like e-mail addresses are exported as `raw:<source>:h_<hmac12>` instead of
  `raw:<source>:<address>` (no address may leave). Non-e-mail values (e.g. ERP users) stay readable. The demo
  data has no unmapped identities.
* `observed_at` is the fixed `collection_time` in the demo config.
* Vendor `run.completed.reason` is taken from the session's last `EscalateToHuman` action.
* Seed 42 happens to reject 9 of 65 invoice-amount approvals (the generator uses 3 %); rejected parked
  documents stay parked and are never paid.
