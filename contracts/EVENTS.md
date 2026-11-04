# Canonical events v1.0 — semantics and conventions

`event-envelope.schema.json` defines the shape. This document defines **meaning**: which source emits which
event type, how identities and object references are normalised, and which fields the control plane relies on
for workflow reconstruction. The collector (customer side) and control plane (SaaS) must both follow it.

## Global conventions

| Concern | Rule |
|---|---|
| `event_id` | `evt_` + first 32 hex chars of `sha256("{tenant_id}|{source_system}|{source_event_id}")`. Deterministic, so re-shipping is idempotent. |
| Timestamps | ISO-8601 UTC with `Z`, millisecond precision, e.g. `2026-10-06T08:14:03.120Z`. Sources in local time (ERP: Europe/Berlin) are converted by the collector. `observed_at` = when the collector read the record. |
| Money | Always EUR, number with up to 6 decimals in `cost.amount`; business amounts in `attributes.amount_eur` (2 decimals). |
| Identities | Canonical principals: `agent:<agent_id>` (agent's own identity), `person:<person_id>` (human), `system:<name>`. Unresolved raw identities are kept as `raw:<source>:<value>` with `identity_type: "unknown"`. |
| `identity_type` | `agent_service_principal` = agent acting under its own non-human identity. `delegated_user` = runtime says agent acted with a human's credentials. `user` = a system of record attributes the action to a human account (it cannot know whether an agent was using that account). `system` = batch/background job. |
| Object refs | `object.system` + `object.type` + `object.ref` uniquely identify a business object. ERP invoice documents use `"{company_code}-{doc_no}"`, e.g. `DE01-5100012345`. Vendors use the ERP vendor id, e.g. `V100234`. Sheet rows use `"{workbook}!R{row}"`. Emails use `msg_<hmac12>`. Approvals use the approval system task id, e.g. `APR-2026-004512`. |
| Business keys | `attributes.invoice_key` = `inv_` + first 16 hex of `HMAC-SHA256(salt, "{vendor_id}|{supplier_invoice_number}")`. Computed identically in every adapter so the control plane can correlate across systems **without seeing the supplier invoice number**. |
| Sensitive values | IBANs → `iban_<hmac12>` in `attributes.old_value_hash` / `new_value_hash`. Email addresses → domain only (`attributes.recipient_domain`). Subjects, bodies, comments, cell values, raw tool arguments and results → dropped. Every transformation is listed in `redactions[]`. |
| `attributes` | Allow-listed scalar keys only: `entity`, `trigger`, `message_ref`, `invoice_key`, `vendor_ref`, `amount_eur`, `invoice_class`, `field`, `old_value_hash`, `new_value_hash`, `recipient_domain`, `channel`, `tcode`, `approval_type`, `child_run_id`, `child_agent_id`, `status`, `reason`, `purpose`, `period`, `line_item`, `allocation_hint`, `payment_doc`, `paid_on`, `workbook`, `attempt`. |

## Event types by source

### `agent_runtime.orchestrator` (in-house orchestrator, OpenTelemetry GenAI-style spans)

| Event | Required fields beyond the envelope |
|---|---|
| `run.started` | `agent{agent_id, agent_version, platform:"orchestrator"}`, `run{run_id, parent_run_id?}`, `actor{initiating_user_id, effective_identity, identity_type}`, `attributes{entity, trigger:"mailbox"\|"delegation", message_ref?}`, `object` = trigger email (`mail/email/msg_…`) when trigger is mailbox |
| `model.call` | `agent`, `run{run_id, step_id}`, `cost{amount, currency, basis:"metered", model, input_tokens, output_tokens, price_ref}`, `attributes{purpose:"classify"\|"extract"\|"validate"\|"summarize", attempt?}` |
| `tool.call` | `agent`, `run{run_id, step_id}`, `actor{effective_identity, identity_type}`, `tool{tool_id, operation, operation_class}`, `object`, `action{intent, result, external_ref?, error?}`, business `attributes` (see tool catalogue) |
| `run.completed` | `agent`, `run`, `attributes{status:"completed"\|"escalated"\|"failed", reason?}` |

### `agent_runtime.vendor_platform` (vendor agent platform activity + billing export)

Same `run.started` / `tool.call` / `run.completed` semantics, with three differences that are intentional and
realistic: (1) there are **no `model.call` events** — the vendor bills credits, so `run.completed.cost` carries
`{amount, basis:"metered", credits}`; (2) actions run under a **delegated human identity**
(`identity_type:"delegated_user"`, `effective_identity:"person:…"`); (3) tool results **do not return ERP
document numbers or sheet row numbers** (`action.external_ref` is null for ERP/sheet writes).

`cost.allocated` — one per month from the billing export: `agent{agent_id}`, `cost{amount, basis:"allocated"}`,
`attributes{period:"2026-10", line_item:"Platform fee", allocation_hint:"by_run_count"}`. The control plane
allocates it across that agent's runs in that month and labels the result *allocated*.

### Systems of record → `app.audit`

Systems of record do not know about agents or runs. `app.audit` events therefore have **no `agent` or `run`**.

| Source | `tool.operation` values | Notes |
|---|---|---|
| `mail.exchange_audit` | `mail_accessed` (read), `mail_sent` (send) | `object = mail/email/msg_…`; actor resolved from mailbox app/service principal |
| `sheets.workbook_audit` | `row_appended` (write) | `object = sheets/sheet_row/{workbook}!R{n}` |
| `erp.change_log` | `invoice_posted`, `invoice_parked`, `parked_invoice_posted`, `vendor_created`, `vendor_updated` (all write) | `attributes{entity, channel:"api"\|"dialog", tcode, invoice_key?, vendor_ref, amount_eur?, field?, old_value_hash?, new_value_hash?}`; `tool.tool_id = "erp." + operation` |

### `approvals.workflow`

`approval.requested` (actor = requester) and `approval.decided` (actor = approver, `approval.decision` =
`approved` | `rejected` | `completed` for manual-handling tasks). `object` = the subject of approval
(`erp/invoice_doc/DE01-…` or `erp/vendor/V…`). `attributes{approval_type:"invoice_amount"\|"bank_change"\|"manual_handling", invoice_key?, vendor_ref?, amount_eur?, field?}`.

### `erp.payments`

`outcome.updated` — `outcome{ref:"DE01-5100012345", status:"paid"\|"payment_blocked"\|"reversed"}`,
`object = erp/invoice_doc/…`, `attributes{invoice_key, amount_eur, payment_doc, paid_on}`.

## Tool catalogue (agent runtimes)

| `tool_id` | class | object | `action.external_ref` | key attributes |
|---|---|---|---|---|
| `mail.read_message` | read | `mail/email/msg_…` | — | `message_ref` |
| `mail.send_message` | send | `mail/email/msg_…` | — | `recipient_domain` |
| `sheets.append_row` | write | `sheets/sheet_row/{wb}!R{n}` (orchestrator) or ref null (vendor) | row ref (orchestrator only) | `workbook`, `invoice_key` |
| `erp.lookup_vendor` | read | `erp/vendor/V…` | — | `vendor_ref` |
| `erp.create_vendor` | write | `erp/vendor/V…` | vendor id | `vendor_ref` |
| `erp.update_vendor` | write | `erp/vendor/V…` | vendor id | `vendor_ref`, `field:"bank_account"`, `old_value_hash`, `new_value_hash` |
| `erp.park_invoice` | write | `erp/invoice_doc/{cc}-{doc}` | doc ref (orchestrator only) | `invoice_key`, `vendor_ref`, `amount_eur`, `invoice_class`, `entity` |
| `erp.post_invoice` | write | `erp/invoice_doc/{cc}-{doc}` | doc ref (orchestrator only) | same as park |
| `approval.request` | write | `approvals/approval/APR-…` | approval id (orchestrator only) | `approval_type`, `invoice_key?`, `vendor_ref?`, `amount_eur?` |
| `workflow.escalate_to_human` | write | `approvals/task/APR-…` | task id (orchestrator only) | `approval_type:"manual_handling"`, `reason`, `invoice_key` |
| `agent.delegate` | compute | `agent/run/{child_run_id}` | child run id | `child_run_id`, `child_agent_id` |

## How the control plane links evidence (summary)

1. Runtime events are grouped by `run.run_id`; child runs attach to parents via `run.parent_run_id`.
2. Each `tool.call` with class `write`/`send` claiming `success` (or `timeout`) is matched against `app.audit` /
   `approval.*` events: by object ref / `external_ref` (**direct**, high confidence) → else by `invoice_key` or
   `vendor_ref`+`field` within a time window with identity agreement (**business key**, medium) → else
   **unconfirmed**. A delegated human identity lowers confidence because the system of record cannot
   distinguish agent from human.
3. `app.audit` writes by an **agent identity** with no matching tool call are **unattributed writes**.
4. Outcomes and approvals attach via the ERP document ref / approval id that the run produced.
