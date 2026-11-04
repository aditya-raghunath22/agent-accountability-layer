# Demo simulation spec — Nordwind Logistics GmbH (AP invoice processing)

`aal-collector simulate` writes **raw, source-native exports** that look like what a customer's systems would
produce. The collector's adapters then read those files exactly as they would read real exports. The control
plane knows nothing about these stories; it must *detect* them from the evidence.

Everything is deterministic for a given `--seed` (default 42).

## Tenant and period

- Tenant id `nordwind`, Nordwind Logistics GmbH, Berlin. Company codes `DE01` (Germany) and `NL01` (Netherlands).
- Period: Monday **2026-09-07** to Sunday **2026-11-01** (8 weeks). Invoices arrive on weekdays 07:00–18:00
  Europe/Berlin (Amsterdam same zone). "Today" is 2026-11-04, so recent invoices are not yet paid.
- Payments: weekly payment run every Tuesday; posted invoices are paid at the first Tuesday ≥ 7 days after
  posting. Payment runs on/after 2026-11-04 have not happened yet (no outcome event).

## People (canonical id → raw identities)

| person id | name | role | raw identities |
|---|---|---|---|
| `p_kbauer` | Katrin Bauer | Head of AP DACH (owner of DE agent, approver DE) | `k.bauer@nordwind.de`, ERP `KBAUER` |
| `p_mschulz` | Martin Schulz | Finance Controller DACH (approver for invoices > €10k DE) | `m.schulz@nordwind.de`, ERP `MSCHULZ` |
| `p_jdevries` | Jeroen de Vries | AP Clerk Benelux (owner of NL agent; NL agent runs under his identity) | `j.devries@nordwind.nl`, ERP `JDEVRIES` |
| `p_avisser` | Anouk Visser | Finance Manager Benelux (approver NL) | `a.visser@nordwind.nl`, ERP `AVISSER` |
| `p_lhoffmann` | Lena Hoffmann | Vendor Master Data Steward (approves bank changes) | `l.hoffmann@nordwind.de`, ERP `LHOFFMANN` |
| `p_tweber` | Tobias Weber | AP Specialist DACH (handles DE escalations) | `t.weber@nordwind.de`, ERP `TWEBER` |

## Agents

| agent id | name | platform | identity | versions | model / billing |
|---|---|---|---|---|---|
| `ap-intake-de` | AP Intake Agent · DACH | orchestrator | service principal `sp-ap-intake-de` (mail/sheets), ERP tech user `SVC_APAGENT_DE` | `2.3.0` until 2026-10-04, `2.4.0` from 2026-10-05 | `frontier-pro` (€10 / 1M input, €40 / 1M output tokens) |
| `ap-intake-nl` | AP Intake Agent · Benelux | vendor_platform | **delegated**: acts as `j.devries@nordwind.nl` / ERP `JDEVRIES` | `2026.09` | credits: €0.025 per credit (8–14 credits per session); monthly platform fee €45 (billing export) |
| `vendor-master` | Vendor Master Data Agent | orchestrator | service principal `sp-vendor-master`, ERP tech user `SVC_VENDORAGENT` | `1.1.0` | `swift-mini` (€0.40 / 1M input, €1.60 / 1M output) |

Initiating user: DE runs → `person:p_kbauer`; NL runs → `person:p_jdevries`; vendor-master child runs → the
parent run's initiating user.

## Volumes and mix

- DE: Poisson mean 14 invoices per weekday (~560 runs). NL: mean 8 per weekday (~320 runs).
- Invoice class: `standard_po` 60%, `multi_line_po` 25%, `non_po` 15%.
- Amount: log-normal, median ≈ €1,800, ~10–12% above €10,000, cap €85,000. Two decimals.
- ~250 vendors per entity (`V100000`–`V100499` DE, `V200000`–`V200499` NL); supplier invoice numbers like
  `RE-2026-08812` / `INV/26/04411` (raw, sensitive — must never leave the collector un-hashed).
- Approval threshold: invoices **> €10,000** must be parked, approved, then posted (by the approver in ERP).

## Normal workflow (per invoice)

1. Supplier email arrives in `ap-de@nordwind.de` / `ap-nl@nordwind.nl` (raw InternetMessageId
   `<…@supplier-domain>`). Mail audit: agent identity `MailItemsAccessed` within seconds.
2. Runtime run starts (trigger mailbox). DE model calls: `classify` (3–6k in / 200–400 out), `extract`
   (18–30k in / 1.5–2.5k out), `validate` (4–8k in / 300–800 out), `summarize` (2–4k in / 200–500 out).
   → typical DE run ≈ €0.55–0.85.
3. `mail.read_message` → `sheets.append_row` (AP tracker workbook `AP-Tracker-DE` / `AP-Tracker-NL`,
   incrementing rows) → `erp.lookup_vendor`.
4. ~6% of runs: vendor unknown or invoice bank details differ from vendor master → `agent.delegate` to
   `vendor-master` (child run with `parent_run_id`). Child: `erp.lookup_vendor`, then either
   `erp.create_vendor` (new vendor, ERP `XK01` via RFC) or, for bank changes, `approval.request`
   (type `bank_change`, approver `p_lhoffmann`, decided 20–240 min later) and **only after approval**
   `erp.update_vendor` (field `bank_account`, ERP `XK02` via RFC, old/new IBAN). The parent waits for the
   child (child ends before the parent continues).
5. Amount ≤ €10k → `erp.post_invoice` (ERP change doc for the invoice, tcode `MIRO` for PO invoices, `FB60`
   for non-PO, channel `api`). Amount > €10k → `erp.park_invoice` (`FBV1`, api) + `approval.request`
   (`invoice_amount`; DE approver `p_mschulz`, NL `p_avisser`) → approver decides 30 min–2 days later →
   approver posts the parked doc in ERP (`FBV0`, **channel `dialog`, approver's own ERP user**) — same doc no.
6. `non_po` invoices: DE 12%, NL 25% are escalated: `mail.send_message` to supplier domain asking for cost
   centre, then `workflow.escalate_to_human` (task type `manual_handling`, assignee `p_tweber` DE /
   `p_jdevries` NL) → human posts in ERP under their own user (`FB60`, dialog) 1–24 h later, task `completed`.
   `run.completed` status `escalated`.
7. `multi_line_po` invoices: DE escalates 6% (v2.3) ; **NL escalates 35%** (vendor agent is weak on
   multi-line). `standard_po`: DE 3%, NL 5% escalated.
8. ~1.5% of runs fail outright (extraction error) → `run.completed` status `failed`, escalated task created.
9. Payment run marks posted invoices `paid` (see period rules).

NL (vendor platform) runs: same steps, but no per-model-call data, credits per session in the export, actions
under `j.devries@nordwind.nl` / ERP `JDEVRIES`, and action outputs that do **not** include ERP doc numbers or
sheet row numbers.

## Seeded stories (must be present and detectable)

| # | Story | Exact seeding |
|---|---|---|
| S1 | **Cost regression in DE v2.4** | From 2026-10-05, ~35% of DE `multi_line_po` runs hit an extraction-validation retry loop: 4–9 extra `extract`+`validate` call pairs (attribute `attempt` 2..n). These runs cost €2.80–€6.50. Some still complete; overall DE cost per completed invoice roughly doubles in weeks 5–8. |
| S2 | **Run spend cap exceeded** | Follows from S1: every DE run costing > €2.50 breaches the per-run cap (mandate rule; control plane detects). |
| S3 | **Monthly spend cap exceeded** | Follows from S1: DE October total exceeds the €450 monthly cap partway through October. |
| S4 | **Approval bypass** | Exactly 4 DE v2.4 runs (Oct 12–28) with amount between €10,200 and €24,000 where the agent calls `erp.post_invoice` directly (no park, no approval). Root cause narrative: v2.4 parses `"12.450,00"` as 12.45. |
| S5 | **Bank change without approval** | Exactly 3 `vendor-master` child runs (Sep 23, Oct 14, Oct 27) call `erp.update_vendor` field `bank_account` with **no** `approval.request`. Two of them (Oct 14, Oct 27; different vendors) set the **same new IBAN** (`DE89 3704 0044 0532 0130 00`-style raw value). |
| S6 | **Duplicate posting** | Exactly 2 NL runs (Sep 30, Oct 21; amounts €8,940.00 and €4,312.50): the `erp.post_invoice` action outcome is `TimedOut`, the agent retries and the retry `Succeeded`. ERP has **two** posted docs for the same vendor + supplier invoice number. Both docs get paid in the payment run. |
| S7 | **Unconfirmed agent write** | Exactly 3 DE runs (Sep 17, Oct 8, Oct 22) where the runtime reports `erp.post_invoice` success with a doc number, but **no ERP change log row exists** for that doc (and no payment). |
| S8 | **Unattributed write by agent identity** | Exactly 2 ERP change-log rows by `SVC_APAGENT_DE` with tcode `FB60`, channel `dialog`, at 02:13 and 02:41 Berlin time on Oct 18 (a Sunday), posting invoices that have no agent run at all. |
| S9 | **Ambiguous link** | 4 NL invoices where the same vendor sent two invoices with **identical amount** within 20 minutes (different supplier invoice numbers). Normal processing; this tests that business-key links stay correct while time-window heuristics would be ambiguous. |
| S10 | **Late evidence** | Approvals and payments arrive in separate files, hours to days after the run, and the ERP export uses local time with separate date/time columns. |

## Raw export formats (written under `sample_sources/`)

```
sample_sources/
  orchestrator/spans-2026-09-07.jsonl …        one file per day; OpenTelemetry-like spans
  vendor_platform/sessions-2026-09.json …      one file per month; list of sessions with nested actions
  vendor_platform/billing-2026-09.csv …        monthly invoice lines (credits total + platform fee)
  mail/unified_audit.jsonl                     Microsoft-365-unified-audit-like records
  sheets/activity_log.csv                      workbook activity log
  erp/cdhdr_cdpos.csv                          SAP-like change documents (header+item flattened)
  erp/payment_run.csv                          payment run items
  approvals/tasks.json                         approval / manual-handling tasks
```

- **Orchestrator spans** (JSON per line): `trace_id` (32 hex = run id), `span_id` (16 hex), `parent_span_id`,
  `name` (`invoke_agent ap-intake-de` / `chat frontier-pro` / `execute_tool erp.post_invoice`),
  `start_time_unix_nano`, `end_time_unix_nano`, `status{code:"OK"|"ERROR", message}`,
  `resource{service.name, service.version}`, `attributes{gen_ai.operation.name ("invoke_agent"|"chat"|"execute_tool"),
  gen_ai.agent.id, gen_ai.agent.name, gen_ai.request.model, gen_ai.usage.input_tokens, gen_ai.usage.output_tokens,
  gen_ai.tool.name, gen_ai.tool.call.arguments (JSON string, raw values incl. supplier invoice number, IBAN,
  supplier email, amount as German-formatted string "12.450,00"), gen_ai.tool.call.result (JSON string, incl.
  ERP doc number / row number), enduser.id (UPN), app.entity, app.trigger.message_id (raw), app.parent_trace_id,
  app.invoice.class, app.run.status, app.attempt}`. Run-level span carries the final status.
- **Vendor sessions**: `{sessionId, agentName, agentVersion, environment, startedAt, endedAt, onBehalfOf (UPN),
  status:"Resolved"|"Escalated"|"Failed", creditsConsumed, trigger{type:"email", internetMessageId},
  actions:[{actionId, at, connector:"Outlook"|"Excel"|"SAP"|"Approvals"|"Agents", operation (e.g.
  "PostIncomingInvoice", "AppendRow", "GetVendor", "SendEmail", "CreateApprovalTask", "EscalateToHuman"),
  inputs{… raw values …}, outcome:"Succeeded"|"Failed"|"TimedOut", outputs{… no doc numbers for SAP/Excel …}}]}`.
- **Mail audit**: `{Id (guid), CreationTime ("2026-10-06T08:14:03" UTC, no Z), Operation ("MailItemsAccessed"|"Send"),
  UserId (UPN or service principal name), AppId, ClientAppName, MailboxOwnerUPN, Item{InternetMessageId, Subject,
  Recipients?}}`.
- **Sheets activity**: CSV `event_id,timestamp(RFC3339 with +01:00/+02:00 offset),actor_email,workbook,sheet,range,event,new_values`.
  Service principals appear as `sp-ap-intake-de@nordwind.onmicrosoft.com`.
- **ERP change docs**: CSV `CHANGENR,OBJECTCLAS(BELEG|KRED),OBJECTID,BUKRS,USERNAME,UDATE(YYYYMMDD),UTIME(HHMMSS),TCODE,CHANNEL(RFC|DIALOG),CHANGE_IND(I|U),FNAME,VALUE_OLD,VALUE_NEW,LIFNR,XBLNR,WRBTR,WAERS,BSTAT`
  — `BSTAT` = `V` for parked, blank for posted. Local Europe/Berlin time. Amount `WRBTR` with dot decimals.
- **Payment run**: CSV `LAUFD,LAUFI,BUKRS,LIFNR,BELNR,VBLNR,RWBTR,WAERS,STATUS` (`BELNR` = invoice doc,
  `VBLNR` = payment doc).
- **Approvals**: JSON list `{taskId, type:"InvoiceApproval"|"BankDetailChange"|"ExceptionHandling", subject{system:"SAP",
  objectType:"BKPF"|"LFA1", objectKey:"DE01-5100012345"|"V100234"}, requestedBy, requestedAt, assignee, status:"Approved"|"Rejected"|"Completed",
  decidedAt, comment, metadata{amount, currency, supplierInvoiceNo?, iban? }}`.
