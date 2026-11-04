import type { Accent } from "@/components/ui";

/**
 * Copy for /solutions/[slug]. One template renders every entry, so all page text lives here.
 * Claims rules (CONTENT_BRIEF.md): numbers appear only where the brief provides them, and only in the
 * finance-operations demo examples. Every other finding is framed as what ThetaLayer is built to detect.
 */

export type SolutionSlug = "finance-operations" | "revenue-operations" | "people-operations" | "software-engineering" | "financial-services";

export type SolutionIcon = "receipt" | "headset" | "users" | "code" | "landmark";

/** Who performs a workflow step. */
export type Actor = "agent" | "person" | "system";

export type WorkflowStep = {
  title: string;
  actor: Actor;
  /** e.g. "AP intake agent", "Approver" */
  actorLabel: string;
  /** The system of record whose log vouches for this step. */
  recordedIn: string;
  /** What that record shows, in one sentence. */
  evidence: string;
};

/** How a claimed action compares with the system of record. */
export type EvidenceStatus = "confirmed" | "contradicted" | "unconfirmed" | "breach" | "flagged";

export type RunRow = {
  action: string;
  actor: Actor;
  /** What the agent (or person) reported. */
  claim: string;
  /** Label of the system of record, e.g. "CRM field history". */
  source: string;
  /** What that system recorded. */
  record: string;
  status: EvidenceStatus;
  /** Link method and confidence, e.g. "direct reference · 95%". */
  link: string;
};

export type PanelGroup = { heading: string; accent: Accent; items: { label: string; value?: string }[] };

/** A coded product visual: one of the shared mocks, a generic run evidence chain, or a grouped panel. */
export type Visual =
  | { kind: "mock"; mock: "evidence-chain" | "scorecard" | "mandate" | "ledger" | "lifecycle" }
  | { kind: "run"; title: string; meta: string; rows: RunRow[]; alert: { title: string; detail: string } }
  | { kind: "panel"; title: string; meta: string; groups: PanelGroup[]; footer?: string; note?: string };

export type Pillar = "mandate" | "ledger" | "scorecard";

export type Finding = {
  /** Which pillar surfaces it; sets the color. */
  pillar: Pillar;
  /** Short category, e.g. "Duplicate posting". */
  label: string;
  title: string;
  body: string;
  /** Which records prove it, in compact form. */
  evidence: string;
};

export type Spotlight = {
  eyebrow: string;
  accent: Accent;
  title: string;
  body: string;
  points: string[];
  visual: Visual;
};

export type MandateRule = { rule: string; value: string; detail: string };

export type Metric = { name: string; definition: string };

export type Role = { role: string; question: string; gets: string };

export type Framework = { name: string; context: string; support: string };

export type FaqEntry = { q: string; a: string };

export type Solution = {
  slug: SolutionSlug;
  category: "function" | "industry";
  accent: Accent;
  icon: SolutionIcon;
  flagship?: boolean;
  /** Used on /solutions, /pilot and other listings. */
  card: { title: string; body: string };
  seo: { title: string; description: string };
  hero: {
    eyebrow: string;
    title: string;
    lead: string;
    /** Systems of record ThetaLayer reads for this work (categories first, vendors only as examples). */
    systems: string[];
    visual: Visual;
  };
  workflow: { title: string; lead: string; steps: WorkflowStep[]; note?: string };
  findings: { title: string; lead: string; items: Finding[]; note: string; spotlights?: Spotlight[] };
  /** Optional regulatory context (industry pages). */
  frameworks?: { title: string; lead: string; items: Framework[]; note: string; sources?: string };
  mandates: { title: string; lead: string; agent: string; autonomy: string; rules: MandateRule[] };
  metrics: { title: string; lead: string; items: Metric[] };
  audience: { title: string; roles: Role[] };
  pilot: {
    title: string;
    summary: string;
    workflow: string;
    runtime: string;
    systems: string;
    criteria: string;
  };
  faq: FaqEntry[];
  cta: { title: string; body: string };
};

const EXAMPLE_NOTE = "Illustrative examples of what ThetaLayer is built to detect — not results from customer deployments.";

export const SOLUTIONS: Solution[] = [
  // ───────────────────────────── Finance operations (flagship) ─────────────────────────────
  {
    slug: "finance-operations",
    category: "function",
    accent: "ledger",
    icon: "receipt",
    flagship: true,
    card: {
      title: "Finance operations",
      body: "Invoice intake, vendor master and payment agents across email, spreadsheets and ERP.",
    },
    seo: {
      title: "Finance operations — AP, vendor master and payment agents",
      description:
        "See what your accounts-payable, vendor-master and payment agents posted, changed and paid, what each completed invoice cost, and whether every approval and bank change stayed within mandate — reconciled against your ERP.",
    },
    hero: {
      eyebrow: "Solutions · Finance operations",
      title: "Know what your AP agents posted, changed and paid",
      lead: "Invoice, vendor-master and payment agents work across a shared mailbox, an AP tracker and the ERP. ThetaLayer reconstructs every run across all of them, checks each posting, bank change and payment against its mandate, and tells you what each completed invoice cost.",
      systems: ["AP mailbox audit", "AP tracker workbook", "ERP change documents", "Approvals", "Payment runs"],
      visual: { kind: "mock", mock: "evidence-chain" },
    },
    workflow: {
      title: "One invoice, six steps, four systems",
      lead: "An AP agent's work is spread across systems that each see only their own part. ThetaLayer stitches the pieces into one run — and records which system vouches for each step.",
      steps: [
        {
          title: "Supplier email read",
          actor: "agent",
          actorLabel: "AP intake agent",
          recordedIn: "Mailbox audit log",
          evidence: "Message opened by the agent's identity. Message ID hashed; body and subject dropped.",
        },
        {
          title: "Logged in AP tracker",
          actor: "agent",
          actorLabel: "AP intake agent",
          recordedIn: "Workbook activity log",
          evidence: "Row appended by the agent's service principal. Cell values never leave your network.",
        },
        {
          title: "Vendor checked",
          actor: "agent",
          actorLabel: "AP intake agent",
          recordedIn: "ERP vendor master",
          evidence: "Lookup against the vendor record. New vendors or changed bank details go to the vendor-master agent.",
        },
        {
          title: "Posted or parked",
          actor: "agent",
          actorLabel: "AP intake agent",
          recordedIn: "ERP change documents",
          evidence: "Up to €10k posted; above it, parked for approval. Linked on hashed vendor + invoice number.",
        },
        {
          title: "Approved",
          actor: "person",
          actorLabel: "Finance controller",
          recordedIn: "Approvals system",
          evidence: "Decision, approver identity and time — often hours or days after the agent's run ended.",
        },
        {
          title: "Paid",
          actor: "system",
          actorLabel: "Weekly payment run",
          recordedIn: "ERP payment run",
          evidence: "Invoice cleared for payment. Late evidence is linked back to the original run automatically.",
        },
      ],
    },
    findings: {
      title: "The failures that cost money, found in the evidence",
      lead: "What ThetaLayer surfaced in an AP demo environment: three agents, two agent platforms, one ERP. Every finding comes with the run, the records and the link behind it.",
      note: "Examples from our demo environment with simulated data. The control plane isn't told where the problems are; it finds them in the evidence.",
      items: [
        {
          pillar: "ledger",
          label: "Duplicate posting",
          title: "The same invoice, posted twice and paid twice",
          body: "The agent reported a timeout and retried. The ERP shows the first attempt posted after all — and so did the retry. Both documents went out in the payment run.",
          evidence: "Agent: timeout → ERP: posted · Payment run: two payments, one invoice",
        },
        {
          pillar: "mandate",
          label: "Approval bypass",
          title: "Invoices over €10k posted without approval",
          body: "A new agent version misread “12.450,00” as 12.45 and posted four invoices above the threshold directly, skipping park-and-approve.",
          evidence: "ERP: posted, never parked · Approvals: no request on record",
        },
        {
          pillar: "mandate",
          label: "Vendor bank change",
          title: "Bank details changed without approval — two to the same IBAN",
          body: "Three vendor bank-account changes had no approval request. Two different vendors were moved to the same new IBAN: the pattern behind invoice-redirection fraud.",
          evidence: "ERP vendor master: bank field changed · Hashed IBAN matched across vendors",
        },
        {
          pillar: "ledger",
          label: "Unattributed write",
          title: "Agent credentials used at 02:13 on a Sunday",
          body: "ERP postings were made interactively with the AP agent's technical user — with no agent run behind them. Someone else used the agent's identity.",
          evidence: "ERP: dialog posting by agent user · Runtime: no matching run",
        },
        {
          pillar: "scorecard",
          label: "Cost regression",
          title: "€0.70 → €2.40 per completed invoice after a version change",
          body: "A new agent version added a retry loop on multi-line invoices. Cost per completed invoice more than tripled, and the scorecard showed it in the first week, not at quarter end.",
          evidence: "Runtime spans: repeated extract and validate calls · Tokens priced per model",
        },
        {
          pillar: "scorecard",
          label: "Routing",
          title: "Send standard PO invoices to the cheaper agent",
          body: "A vendor agent completes standard PO invoices for €0.57 against €1.85 at a similar completion rate — but completes only 64% of multi-line invoices without a takeover. Route by invoice type, not by vendor.",
          evidence: "Scorecard by invoice type · Saving labeled as modeled",
        },
      ],
      spotlights: [
        {
          eyebrow: "Scorecard",
          accent: "scorecard",
          title: "Catch a cost regression in its first week",
          body: "Cost per completed invoice is tracked by agent, version and invoice type. When a release changes the economics, the scorecard shows when, by how much and which runs caused it — down to the retried model calls.",
          points: ["Version-by-version cost per completed invoice", "Per-run and monthly spend caps with burn-down", "Modeled savings always labeled as modeled"],
          visual: { kind: "mock", mock: "scorecard" },
        },
        {
          eyebrow: "Mandate",
          accent: "mandate",
          title: "Test a control against history before anyone enforces it",
          body: "Write down the rules your AP policy already contains — approval thresholds, bank-detail approvals, spend caps, identity — and ThetaLayer checks every historical run against them. Change a rule and the whole history is re-checked.",
          points: ["See how many runs a rule would have stopped", "Separate agent, person and credential in every check", "Draft first, enforce later at the tool boundaries you choose"],
          visual: { kind: "mock", mock: "mandate" },
        },
      ],
    },
    mandates: {
      title: "Your AP policy, written as rules an agent can be checked against",
      lead: "Most of these rules already exist in your finance policy. ThetaLayer turns them into versioned mandates and checks every run, past and future, against them.",
      agent: "AP Intake Agent",
      autonomy: "L3 · act within limits",
      rules: [
        { rule: "Approval above threshold", value: "amount > €10,000 → park + approve", detail: "Invoices above the threshold must be parked and approved before they're posted." },
        { rule: "Bank details need approval", value: "vendor.bank_account", detail: "No bank-account change without an approved request from the vendor master data steward." },
        { rule: "One posting per invoice", value: "unique(vendor, invoice no.)", detail: "Checked on the hashed business key, so duplicates surface before the payment run." },
        { rule: "Allowed tools", value: "mail · sheets · erp · approvals", detail: "Only the tools the workflow needs. Anything else is an exception for the owner." },
        { rule: "Spend caps", value: "per run · per month", detail: "Runaway runs and monthly overruns are flagged, with a burn-down the owner can see." },
        { rule: "Acts under its own identity", value: "service principal required", detail: "No delegated clerk credentials, so the ERP can tell agent from human." },
      ],
    },
    metrics: {
      title: "The numbers behind every AP agent decision",
      lead: "Defined once, versioned, and traceable to the runs and records behind them — comparable across agents, vendors and versions.",
      items: [
        { name: "Cost per completed invoice", definition: "All agent spend — model tokens, platform credits and allocated platform fees, labeled as allocated — divided by invoices the agent completed." },
        { name: "Straight-through rate", definition: "Share of invoices completed with no human takeover, escalation or failed run." },
        { name: "Takeover rate", definition: "Share of runs a person had to finish, by agent, version and invoice type." },
        { name: "Approval compliance", definition: "Share of invoices above the approval threshold that were parked and approved before posting." },
        { name: "Duplicate-payment exposure", definition: "Value of invoices posted more than once for the same vendor and supplier invoice number, and whether they were paid." },
        { name: "Evidence coverage", definition: "Share of agent-claimed actions confirmed by an independent record in the ERP, workbook, mailbox or approvals log." },
      ],
    },
    audience: {
      title: "Built for the people who own AP outcomes and controls",
      roles: [
        { role: "CFO", question: "Is our agent spend producing finished invoices — and are payment controls holding?", gets: "Cost per completed invoice next to approval compliance and duplicate-payment exposure." },
        { role: "Head of Shared Services / AP", question: "Which agent should handle which invoices, and where does my team step in?", gets: "Straight-through and takeover rates by agent, version and invoice type, with exceptions routed to owners." },
        { role: "Internal Audit", question: "Can we evidence what agents posted, changed and paid, and who approved it?", gets: "Run-level evidence chains with link method and confidence, plus an audit trail of every review decision." },
        { role: "Chief AI Officer", question: "Which finance agents earn their cost, across vendors?", gets: "One scorecard for in-house and vendor agents, with routing and renewal decisions backed by cost per outcome." },
      ],
    },
    pilot: {
      title: "Our flagship pilot",
      summary: "Accounts-payable invoice processing is the workflow we know best. In six weeks we connect read-only to one agent runtime plus your ERP, AP mailbox and approvals, baseline cost per completed invoice, and draft the mandates your AP policy already implies.",
      workflow: "AP invoice processing",
      runtime: "One agent runtime or vendor agent platform",
      systems: "ERP · AP mailbox · approvals",
      criteria: "e.g. a target reduction in cost per completed invoice at equal output, or a defined set of payment-control findings",
    },
    faq: [
      {
        q: "Which ERPs and agent platforms can ThetaLayer read from?",
        a: "ThetaLayer is built to read ERP change documents and payment runs (for example from SAP or Oracle), mailbox and workbook audit logs from Microsoft 365 or Google Workspace, approvals, and agent traces from in-house runtimes or vendor platforms such as Microsoft Copilot Studio. Connector availability for your stack is confirmed during pilot scoping.",
      },
      {
        q: "Do invoice numbers, IBANs or email contents leave our network?",
        a: "No. The collector runs inside your network. Supplier invoice numbers, IBANs and message IDs are hashed before export, and email bodies, subjects and cell values are dropped. The control plane can still link records — and spot the same IBAN on two vendors — by comparing hashes.",
      },
      {
        q: "Does ThetaLayer block postings or payments?",
        a: "Not at the start. ThetaLayer begins read-only: it detects and flags rather than enforces. When you're ready, enforcement can be added at tool boundaries you choose — for example, blocking agent postings above the approval threshold.",
      },
      {
        q: "How is cost per completed invoice calculated?",
        a: "Agent spend for the period — model tokens priced per model, vendor platform credits, and platform fees allocated and labeled as allocated — divided by the invoices the agent completed. Every figure links back to the runs and records behind it.",
      },
    ],
    cta: {
      title: "See an AP workflow reconstructed end to end.",
      body: "Book a 30-minute walkthrough of the invoice demo — duplicate postings, approval bypasses and cost per completed invoice — and scope a six-week pilot on your own AP agents.",
    },
  },

  // ───────────────────────────── Revenue & customer operations ─────────────────────────────
  {
    slug: "revenue-operations",
    category: "function",
    accent: "mandate",
    icon: "headset",
    card: {
      title: "Revenue & customer ops",
      body: "Lead qualification, CRM updates and service agents, measured per resolved case.",
    },
    seo: {
      title: "Revenue & customer operations — CRM, quote and service agents",
      description:
        "Check every update your CRM, quoting and service agents claim against what the CRM recorded, measure cost per qualified lead and per resolved case, and hold agents to discount and data-protection mandates.",
    },
    hero: {
      eyebrow: "Solutions · Revenue & customer operations",
      title: "Every CRM update your agents claim, checked against the record",
      lead: "Lead qualification, opportunity, quoting and service agents write to your CRM all day — some supplied by your CRM vendor, some built in house. ThetaLayer checks every claimed update against the CRM's own audit trail and puts cost per qualified lead and per resolved case on one scorecard.",
      systems: ["CRM field history", "Quotes & CPQ", "Service cases", "Mailbox audit", "Agent runtimes"],
      visual: {
        kind: "run",
        title: "Evidence chain",
        meta: "Lead qualification · CRM agent",
        rows: [
          { action: "Updated lead status", actor: "agent", claim: "qualified", source: "CRM field history", record: "status → Qualified", status: "confirmed", link: "direct reference · 95%" },
          { action: "Logged discovery call", actor: "agent", claim: "success", source: "CRM activity log", record: "no activity created", status: "unconfirmed", link: "time window · 70%" },
          { action: "Created quote", actor: "agent", claim: "discount applied", source: "CPQ audit", record: "discount above threshold · no approval", status: "breach", link: "business key · 85%" },
        ],
        alert: { title: "Quote sent above the discount threshold without approval", detail: "Mandate breach · routed to the deal desk owner for review" },
      },
    },
    workflow: {
      title: "One lead, from first email to quote",
      lead: "Lead and opportunity agents write to the CRM in small, frequent updates. Each one is a claim until the CRM's field history confirms it.",
      steps: [
        { title: "Inbound lead read", actor: "agent", actorLabel: "Qualification agent", recordedIn: "Mailbox or form audit", evidence: "Source and arrival time. Message contents are dropped before export." },
        { title: "Lead enriched", actor: "agent", actorLabel: "Qualification agent", recordedIn: "CRM field history", evidence: "Which fields changed, under which identity. Personal values hashed or dropped." },
        { title: "Qualified and routed", actor: "agent", actorLabel: "Qualification agent", recordedIn: "CRM status & ownership history", evidence: "Status change and new owner, linked to the run by record ID." },
        { title: "Opportunity updated", actor: "agent", actorLabel: "Opportunity agent", recordedIn: "CRM opportunity history", evidence: "Stage, amount and close-date changes — claimed versus recorded." },
        { title: "Discount approved", actor: "person", actorLabel: "Deal desk", recordedIn: "CPQ approvals", evidence: "Discount level against your threshold, and who approved it." },
        { title: "Quote sent", actor: "person", actorLabel: "Account executive", recordedIn: "CPQ quote history", evidence: "Quote issued to the customer — the outcome the run is measured on." },
      ],
      note: "Service agents follow the same pattern: case opened, agent reply, resolution or escalation — each step linked to the case history.",
    },
    findings: {
      title: "Where CRM agents drift from the record",
      lead: "What ThetaLayer is built to detect in lead, quote and service workflows — the gaps between what an agent says it did and what your CRM shows.",
      note: EXAMPLE_NOTE,
      items: [
        {
          pillar: "ledger",
          label: "Claimed vs. recorded",
          title: "Updates the agent reported that never reached the CRM",
          body: "e.g. an agent reports it logged a call and moved an opportunity stage, but the CRM's field history shows no change — so the pipeline and the agent's own success rate both overstate what happened.",
          evidence: "Runtime: success → CRM field history: no matching change",
        },
        {
          pillar: "mandate",
          label: "Discount threshold",
          title: "Quotes above the discount threshold with no approval",
          body: "e.g. a quoting agent applies a discount above the level that needs deal-desk sign-off, and the quote goes out anyway.",
          evidence: "CPQ: discount level · Approvals: no matching request",
        },
        {
          pillar: "mandate",
          label: "Personal data",
          title: "Agents writing to fields they shouldn't touch",
          body: "e.g. a qualification agent edits consent or contact-preference fields, or copies personal data into free-text notes, outside its mandate.",
          evidence: "CRM audit: field-level change by the agent's identity",
        },
        {
          pillar: "scorecard",
          label: "Resolution quality",
          title: "Service agents closing cases a customer reopens",
          body: "e.g. cases marked resolved by an agent and reopened by the customer days later — counted against the agent's resolution rate, not hidden in it.",
          evidence: "Case history: resolved by agent → reopened",
        },
        {
          pillar: "scorecard",
          label: "Vendor comparison",
          title: "Vendor agent and in-house agent on the same work",
          body: "e.g. a CRM vendor's agent and your in-house agent compared on cost per qualified lead and write accuracy, task type by task type — so routing follows the evidence.",
          evidence: "Platform credits + token spend · CRM outcomes",
        },
        {
          pillar: "ledger",
          label: "Identity",
          title: "Agent actions recorded as a sales rep's",
          body: "e.g. an agent running under a rep's delegated login, so the CRM credits the rep — and the agent's errors — to a person.",
          evidence: "CRM audit user vs. agent run identity",
        },
      ],
    },
    mandates: {
      title: "Field, data and discount rules for agents that write to your CRM",
      lead: "Revenue agents touch customer personal data and commercial terms. Mandates make the boundaries explicit — and checkable on every run.",
      agent: "Lead Qualification Agent",
      autonomy: "L3 · act within limits",
      rules: [
        { rule: "Writable fields", value: "lead.status · lead.score · owner", detail: "The agent may update qualification fields only. Any other write is flagged." },
        { rule: "Protected personal data", value: "consent · contact preferences · notes", detail: "No writes to consent or contact-preference fields, and no personal data in free text." },
        { rule: "Discount approval", value: "discount > threshold → deal desk", detail: "Quotes above your discount threshold need an approved request before they're sent." },
        { rule: "Hand-offs to a person", value: "refunds · complaints · cancellations", detail: "These cases are escalated, not closed by the agent." },
        { rule: "Spend caps", value: "per lead · per month", detail: "Caps per lead and per month, with a burn-down the owner can see." },
        { rule: "Acts under its own identity", value: "no delegated rep logins", detail: "So the CRM can tell agent from human in every record." },
      ],
    },
    metrics: {
      title: "Cost per outcome, not cost per conversation",
      lead: "Metrics anchored in what the CRM recorded — qualified leads, resolved cases, approved quotes — so vendor and in-house agents compare on the same terms.",
      items: [
        { name: "Cost per qualified lead", definition: "Agent spend — tokens, platform credits and allocated fees — divided by leads that reached qualified status and were accepted by sales." },
        { name: "Cost per resolved case", definition: "Agent spend divided by cases resolved and not reopened within a window you choose." },
        { name: "CRM write accuracy", definition: "Share of updates an agent claimed that the CRM's field history confirms, by field and update type." },
        { name: "Escalation rate", definition: "Share of leads or cases handed to a person, and why — by agent, version and case type." },
        { name: "Discount approval compliance", definition: "Share of quotes above your threshold that had an approved request before they were sent." },
        { name: "Protected-field changes", definition: "Agent writes to personal-data, consent or contact-preference fields outside mandate." },
      ],
    },
    audience: {
      title: "For the teams who own pipeline, service and customer data",
      roles: [
        { role: "Chief AI Officer / Head of AI", question: "Is the CRM vendor's agent worth its cost next to the one we built?", gets: "Cost per outcome for vendor and in-house agents on one scorecard." },
        { role: "VP Revenue Operations", question: "Can we trust the pipeline data agents write?", gets: "Write accuracy by field, with every unconfirmed update listed and linked." },
        { role: "Head of Customer Service", question: "Are agents resolving cases — or just closing them?", gets: "Resolution, reopen and escalation rates by agent and case type." },
        { role: "Data Protection Officer", question: "Which personal data do agents touch, and under which rules?", gets: "Field-level mandates and a record of every protected-field change." },
      ],
    },
    pilot: {
      title: "Start with one lead or case workflow",
      summary: "Pick lead qualification or case handling, and one agent runtime. We connect read-only to the CRM's audit trail and the agent's traces, baseline cost per qualified lead or per resolved case, and draft field and discount mandates with your owners.",
      workflow: "Lead qualification or case handling",
      runtime: "One CRM vendor agent or in-house runtime",
      systems: "CRM · CPQ or service desk · mailbox",
      criteria: "e.g. a target reduction in cost per qualified lead at equal volume, or a defined write-accuracy threshold",
    },
    faq: [
      {
        q: "Does this work with agents built into our CRM?",
        a: "Where the platform exposes session or activity exports and the CRM keeps field history, yes. ThetaLayer is built to read from vendor agent platforms such as Salesforce Agentforce and Microsoft Copilot Studio as well as in-house runtimes. Connector availability is confirmed during pilot scoping.",
      },
      {
        q: "How do you handle customer personal data?",
        a: "The collector runs in your network and minimizes events before export: personal values are hashed or dropped, and message bodies never leave. The control plane sees which field changed, by whom and under which mandate — not the customer's details.",
      },
      {
        q: "What counts as a qualified lead or a resolved case?",
        a: "You define it, and we version the definition. For example, a lead counts once sales accepts it, and a case counts as resolved if it isn't reopened within a window you choose. Every metric links back to the records behind it.",
      },
      {
        q: "Can ThetaLayer stop an agent from sending an over-discounted quote?",
        a: "Not at the start. ThetaLayer begins read-only and flags breaches for review. Enforcement can be added later at a tool boundary you choose, such as quote submission.",
      },
    ],
    cta: {
      title: "See a CRM agent's claims checked against the record.",
      body: "Book a 30-minute walkthrough. We'll show how claimed updates are reconciled with CRM field history, and scope a six-week, read-only pilot on one of your lead or service workflows.",
    },
  },

  // ───────────────────────────── People operations ─────────────────────────────
  {
    slug: "people-operations",
    category: "function",
    accent: "lifecycle",
    icon: "users",
    card: {
      title: "People operations",
      body: "Onboarding and HRIS agents handling personal data under strict mandates.",
    },
    seo: {
      title: "People operations — onboarding, HR helpdesk and payroll agents",
      description:
        "Reconstruct every onboarding run from signed offer to day one, hold HR agents to field-level mandates on bank details and salary, and give data-protection teams a factual record of what agents did.",
    },
    hero: {
      eyebrow: "Solutions · People operations",
      title: "Onboarding and HR agents, held to strict mandates",
      lead: "Onboarding, HR helpdesk and payroll-change agents work with the most sensitive data you hold. ThetaLayer records what each one did across the HRIS, the identity provider and the service desk, checks every field it touched against its mandate, and shows what each completed onboarding cost.",
      systems: ["HRIS audit trail", "Identity provider", "IT service desk", "Approvals", "Applicant tracking"],
      visual: {
        kind: "run",
        title: "Evidence chain",
        meta: "New-joiner onboarding · onboarding agent",
        rows: [
          { action: "Created worker record", actor: "agent", claim: "success", source: "HRIS audit trail", record: "worker record created", status: "confirmed", link: "direct reference · 95%" },
          { action: "Provisioned accounts", actor: "agent", claim: "role template applied", source: "Identity provider", record: "privileged group added — not in template", status: "breach", link: "business key · 85%" },
          { action: "Ordered laptop", actor: "agent", claim: "success", source: "IT service desk", record: "request created", status: "confirmed", link: "time window · 70%" },
        ],
        alert: { title: "Access granted beyond the role template", detail: "Mandate breach · routed to the access owner before the start date" },
      },
    },
    workflow: {
      title: "From signed offer to day-one ready",
      lead: "Onboarding crosses four or five systems, each with its own audit trail and none with the full picture. ThetaLayer links them into one run per new joiner.",
      steps: [
        { title: "Offer accepted", actor: "system", actorLabel: "Applicant tracking", recordedIn: "Applicant tracking system", evidence: "Offer status and start date — the trigger for the run." },
        { title: "Worker record created", actor: "agent", actorLabel: "Onboarding agent", recordedIn: "HRIS audit trail", evidence: "Which fields were written, under which identity. Values hashed or dropped." },
        { title: "Accounts provisioned", actor: "agent", actorLabel: "Onboarding agent", recordedIn: "Identity provider", evidence: "Accounts and group memberships, compared with the role template." },
        { title: "Equipment ordered", actor: "agent", actorLabel: "Onboarding agent", recordedIn: "IT service desk", evidence: "Request created and fulfilled, linked on a hashed employee ID." },
        { title: "Pay details set", actor: "person", actorLabel: "Payroll approver", recordedIn: "HRIS · approvals", evidence: "Bank details and salary entered by a person, with approval — not by the agent." },
        { title: "Day-one ready", actor: "system", actorLabel: "Systems of record", recordedIn: "HRIS · identity provider · service desk", evidence: "Every step confirmed before the start date — the outcome the run is measured on." },
      ],
      note: "HR helpdesk and payroll-change agents follow the same model: request, action, approval, record — each step tied to its audit trail.",
    },
    findings: {
      title: "What HR teams need to know about their agents",
      lead: "What ThetaLayer is built to detect in onboarding, helpdesk and payroll-change workflows — with field names and actors, never the personal values themselves.",
      note: EXAMPLE_NOTE,
      items: [
        {
          pillar: "mandate",
          label: "Protected fields",
          title: "Bank details or salary changed by an agent",
          body: "e.g. an HR helpdesk agent updates an employee's bank account or a pay element directly, where the mandate says those fields need a person and an approval.",
          evidence: "HRIS audit: protected field changed by the agent · Approvals: none",
        },
        {
          pillar: "mandate",
          label: "Access",
          title: "Access granted beyond the role template",
          body: "e.g. an onboarding agent adds a new joiner to a privileged group the role doesn't include — caught before the start date.",
          evidence: "Identity provider: group membership vs. role template",
        },
        {
          pillar: "ledger",
          label: "Delegated identity",
          title: "Agent work recorded as an HR partner's",
          body: "e.g. an agent acting with an HR partner's delegated credentials, so the HRIS can't tell agent from human — a gap for audit and for transparency towards employees.",
          evidence: "HRIS user vs. agent run identity",
        },
        {
          pillar: "ledger",
          label: "Claimed vs. recorded",
          title: "Onboarding steps reported done that weren't",
          body: "e.g. the agent reports equipment ordered, but there's no matching request in the service desk — found before day one, not on it.",
          evidence: "Runtime: success → service desk: no request",
        },
        {
          pillar: "scorecard",
          label: "Time-to-ready",
          title: "Onboardings that stall between systems",
          body: "e.g. runs waiting days for an approval or an account, measured from offer accepted to day-one ready, by agent and team.",
          evidence: "Timestamps across applicant tracking, HRIS, identity provider and service desk",
        },
        {
          pillar: "mandate",
          label: "Read scope",
          title: "Agents opening records outside their case",
          body: "e.g. a helpdesk agent answering one employee's question opens other employees' records — where the HRIS logs read access.",
          evidence: "HRIS read log vs. the case the agent was assigned",
        },
      ],
      spotlights: [
        {
          eyebrow: "Data protection",
          accent: "lifecycle",
          title: "A factual record for your DPO and employee representatives",
          body: "Agents that act on employee data raise fair questions: what can they change, who approves, and what is recorded about it. ThetaLayer answers with the agent's written mandate and a record of its actions, while personal values stay inside your network.",
          points: [
            "Field names and actors recorded; values hashed or dropped before export",
            "Agent identity kept separate from the people it works for",
            "Introducing ThetaLayer may fall under your data-protection and works-council processes — we document exactly what is collected, and why, to support that review",
          ],
          visual: {
            kind: "panel",
            title: "Evidence envelope · HRIS change",
            meta: "What leaves your network",
            groups: [
              {
                heading: "Exported, minimized",
                accent: "scorecard",
                items: [
                  { label: "actor", value: "agent · onboarding-agent" },
                  { label: "field", value: "bank_account" },
                  { label: "employee_id", value: "hashed" },
                  { label: "approval", value: "linked · approver identity" },
                ],
              },
              {
                heading: "Dropped before export",
                accent: "lifecycle",
                items: [{ label: "old and new value" }, { label: "employee name and address" }, { label: "free-text comments" }, { label: "attachments" }],
              },
            ],
            footer: "The control plane sees that a protected field changed, who changed it and whether it was approved — not the value.",
            note: "Illustrative · example event",
          },
        },
      ],
    },
    mandates: {
      title: "Field-level rules for the most sensitive data you hold",
      lead: "HR agents should do the routine work and nothing more. Mandates set out, field by field, what they may change and what needs a person.",
      agent: "Onboarding Agent",
      autonomy: "L2 · act with approval",
      rules: [
        { rule: "Writable HRIS fields", value: "job · org unit · start date · manager", detail: "The agent may set core employment fields from the signed offer." },
        { rule: "Protected fields", value: "bank_account · salary · tax ID", detail: "No agent writes. A person sets these, with approval." },
        { rule: "Access within role template", value: "groups ⊆ role template", detail: "Any group outside the role's template is an exception for the access owner." },
        { rule: "Human approval", value: "privileged access · contract terms", detail: "Privileged access and changes to contract terms need a named approver." },
        { rule: "Read scope", value: "assigned case only", detail: "Helpdesk agents open records only for the employee they're helping, where reads are logged." },
        { rule: "Acts under its own identity", value: "no delegated HR logins", detail: "So the HRIS audit trail shows agent and person separately." },
      ],
    },
    metrics: {
      title: "Faster onboarding, with every protected field accounted for",
      lead: "Cost and speed sit next to control metrics, so no one optimizes one at the expense of the other.",
      items: [
        { name: "Cost per completed onboarding", definition: "Agent spend divided by new joiners who reached day-one ready with every step confirmed in its system." },
        { name: "Time-to-ready", definition: "Elapsed time from offer accepted to day-one ready, and where each run waited." },
        { name: "Unauthorised field changes", definition: "Agent writes to protected fields — bank details, salary, tax data — outside mandate or without approval." },
        { name: "Access exceptions", definition: "Group memberships granted outside the role template, with the run and approver behind each." },
        { name: "Takeover rate", definition: "Share of onboardings or helpdesk cases a person had to finish." },
        { name: "Evidence coverage", definition: "Share of steps the agent claimed that the HRIS, identity provider or service desk confirms." },
      ],
    },
    audience: {
      title: "For HR operations and the teams who safeguard employee data",
      roles: [
        { role: "Head of HR Operations", question: "Are onboarding agents getting people ready faster — and at what cost?", gets: "Cost per completed onboarding and time-to-ready, by agent and team." },
        { role: "Data Protection Officer", question: "What personal data do HR agents touch, and is it minimized?", gets: "Field-level mandates, a record of protected-field changes and documentation of what leaves the network." },
        { role: "CISO / access owner", question: "Are agents granting access beyond the role?", gets: "Access exceptions with the run and approver behind each, before the start date." },
        { role: "Employee relations", question: "Can we explain to employees and their representatives what agents do?", gets: "Written mandates and a factual record of agent actions — an account of agents, not a tool for monitoring staff." },
      ],
    },
    pilot: {
      title: "Start with onboarding",
      summary: "One agent, the HRIS, the identity provider and the service desk. We baseline cost per completed onboarding and time-to-ready, and draft field-level mandates with your HR, access and data-protection owners.",
      workflow: "Employee onboarding",
      runtime: "One agent runtime or HR vendor agent",
      systems: "HRIS · identity provider · IT service desk",
      criteria: "e.g. a target time-to-ready at equal cost, or a defined set of protected-field and access findings",
    },
    faq: [
      {
        q: "Does employee personal data leave our network?",
        a: "Personal values don't. The collector runs in your network, hashes identifiers such as employee IDs and drops field values — including bank details and salary — before export. The control plane sees that a protected field changed, who changed it and whether it was approved, not the value.",
      },
      {
        q: "Is ThetaLayer an employee-monitoring tool?",
        a: "No. ThetaLayer accounts for what AI agents do. It reads audit logs that also contain people's actions — an approver's decision, for example — so we document exactly what is collected and why, to support your data-protection and works-council processes.",
      },
      {
        q: "Which HR systems can it read from?",
        a: "ThetaLayer is built to read HRIS audit trails (for example Workday), identity provider logs, IT service management (for example ServiceNow) and approvals. Connector availability is confirmed during pilot scoping.",
      },
      {
        q: "Can it stop an agent from changing bank details?",
        a: "At the start it detects and flags; it doesn't block. Once mandates are agreed, enforcement can be added at a tool boundary you choose — for example, rejecting agent writes to bank-detail fields.",
      },
    ],
    cta: {
      title: "See an onboarding run reconstructed, field by field.",
      body: "Book a 30-minute walkthrough. We'll show how agent actions are recorded without personal values, and scope a six-week, read-only pilot on your onboarding workflow.",
    },
  },

  // ───────────────────────────── Software engineering ─────────────────────────────
  {
    slug: "software-engineering",
    category: "function",
    accent: "scorecard",
    icon: "code",
    card: {
      title: "Software engineering",
      body: "Coding agents measured by cost per merged change and revert rate.",
    },
    seo: {
      title: "Software engineering — cost per merged change for coding agents",
      description:
        "Put coding agents such as Claude Code, Cursor and GitHub Copilot on one scorecard: spend by team, tool and model, cost per merged change, revert rate and cycle time — with spend caps, chargeback and routing between premium and cheaper agents.",
    },
    hero: {
      eyebrow: "Solutions · Software engineering",
      title: "What your coding agents cost per merged change",
      lead: "Engineering teams run several coding agents on several models, billed in seats, tokens and credits. ThetaLayer joins agent spend to what reached the main branch — and what stayed there — so you can set caps, charge back, and route work between premium and cheaper agents on evidence.",
      systems: ["Agent usage & billing exports", "Git host", "Pull requests & reviews", "CI pipelines", "Revert history"],
      visual: {
        kind: "run",
        title: "Change ledger",
        meta: "One change · coding agent",
        rows: [
          { action: "Opened pull request", actor: "agent", claim: "tests passing", source: "CI pipeline", record: "checks passed on head commit", status: "confirmed", link: "direct reference · 95%" },
          { action: "Review and merge", actor: "person", claim: "approved", source: "Git host", record: "approved by reviewer · merged", status: "confirmed", link: "direct reference · 95%" },
          { action: "Change complete", actor: "agent", claim: "done", source: "Git history", record: "reverted after merge", status: "flagged", link: "direct reference · 95%" },
        ],
        alert: { title: "Merged change reverted inside the revert window", detail: "Counted in the agent's revert rate · cost attributed to team and model" },
      },
    },
    workflow: {
      title: "From agent session to a change that stays merged",
      lead: "Coding-agent spend lives in usage exports; output lives in your Git host. ThetaLayer joins the two, change by change.",
      steps: [
        { title: "Session started", actor: "agent", actorLabel: "Coding agent", recordedIn: "Usage export · OpenTelemetry traces", evidence: "Session, model, tokens or credits, developer and team." },
        { title: "Change written", actor: "agent", actorLabel: "Coding agent", recordedIn: "Git host", evidence: "Commits and branch, attributed to the agent session." },
        { title: "Pull request reviewed", actor: "person", actorLabel: "Reviewer", recordedIn: "Pull requests & reviews", evidence: "Review comments, approvals and requested changes." },
        { title: "Checks run", actor: "system", actorLabel: "CI", recordedIn: "CI pipeline", evidence: "Build and test results on the commit that was merged." },
        { title: "Merged", actor: "person", actorLabel: "Maintainer", recordedIn: "Git host", evidence: "A merged change — the denominator for cost per merged change." },
        { title: "Held or reverted", actor: "system", actorLabel: "Git history", recordedIn: "Git history", evidence: "Reverts within the window you set, linked back to the original session." },
      ],
      note: "Sessions link to commits by direct reference where the tool records one, otherwise by developer identity and time window — and the method is always shown.",
    },
    findings: {
      title: "Where coding-agent spend goes, and what it buys",
      lead: "What ThetaLayer is built to surface across coding agents, teams and models — spend joined to merged output, not reported next to it.",
      note: EXAMPLE_NOTE,
      items: [
        {
          pillar: "scorecard",
          label: "Spend",
          title: "Spend by team, tool and model in one place",
          body: "e.g. one team's spend concentrated on a premium model for routine refactors — visible next to its merged output instead of spread across three vendor invoices.",
          evidence: "Usage exports + seat licenses, allocated to teams",
        },
        {
          pillar: "scorecard",
          label: "Quality",
          title: "Changes that don't stick",
          body: "e.g. agent-assisted changes reverted within your chosen window, by repository, tool and model — so a cheap change that's rolled back isn't counted as cheap.",
          evidence: "Git history: revert of a merged commit",
        },
        {
          pillar: "scorecard",
          label: "Routing",
          title: "Where the cheaper agent does as well",
          body: "e.g. test generation and dependency updates completed by a cheaper agent at a similar merge and revert rate — candidates to route away from the premium tier.",
          evidence: "Cost per merged change and revert rate by task type",
        },
        {
          pillar: "mandate",
          label: "Spend caps",
          title: "Sessions that run through a cap",
          body: "e.g. an agent stuck in a loop consuming tokens overnight, flagged against the per-session and monthly caps the team agreed.",
          evidence: "Usage export: spend over time vs. cap",
        },
        {
          pillar: "ledger",
          label: "Unlinked spend",
          title: "Spend that never became a pull request",
          body: "e.g. long agent sessions with no resulting commit or pull request — real cost with no output to show for it.",
          evidence: "Agent session with no linked commit",
        },
        {
          pillar: "mandate",
          label: "Repository scope",
          title: "Agents writing where they shouldn't",
          body: "e.g. an agent pushing directly to a protected branch, or into a repository outside its team's scope.",
          evidence: "Git host audit log vs. the agent's mandate",
        },
      ],
      spotlights: [
        {
          eyebrow: "Measurement",
          accent: "scorecard",
          title: "Descriptive first. Causal only when the design supports it.",
          body: "Cost per merged change tells you what each tool and team spends per unit of output. On its own, it doesn't tell you that switching tools would change that number — teams, repositories and task mix differ. When you need a causal answer, we help you set up a comparison that can support one.",
          points: ["Every comparison labeled descriptive or comparative", "Task mix shown next to every tool comparison", "Projected routing savings labeled as modeled"],
          visual: {
            kind: "panel",
            title: "Reading the scorecard",
            meta: "Two kinds of answer",
            groups: [
              {
                heading: "Descriptive · what happened",
                accent: "scorecard",
                items: [
                  { label: "Cost per merged change", value: "team · tool · model" },
                  { label: "Revert rate", value: "within N days" },
                  { label: "Cycle time", value: "like for like by task type" },
                ],
              },
              {
                heading: "Comparative · what would change",
                accent: "mandate",
                items: [
                  { label: "Matched task types across tools" },
                  { label: "Staggered rollout by team" },
                  { label: "Randomised routing on eligible tasks" },
                ],
              },
            ],
            footer: "Routing savings stay labeled as modeled until a comparison confirms them.",
            note: "Illustrative",
          },
        },
      ],
    },
    mandates: {
      title: "Caps, tiers and boundaries for coding agents",
      lead: "Rules engineering leaders already talk about — budgets, model tiers, protected branches — written down and checked against every session.",
      agent: "Coding agents · Payments team",
      autonomy: "L3 · act within limits",
      rules: [
        { rule: "Monthly spend cap", value: "per team · per developer", detail: "Caps with burn-down; overruns flagged to the team lead." },
        { rule: "Per-session cap", value: "tokens or credits per session", detail: "Catches runaway loops early, not at month end." },
        { rule: "Model tier by task", value: "premium: complex · standard: routine", detail: "Tests, dependency updates and docs default to the cheaper tier." },
        { rule: "Protected branches", value: "no direct pushes to main", detail: "Every change goes through a pull request and human review." },
        { rule: "Repository scope", value: "team repositories only", detail: "Writes outside the team's repositories are exceptions." },
        { rule: "Attributable sessions", value: "session ↔ developer ↔ commit", detail: "Every agent change traceable to the developer who ran it." },
      ],
    },
    metrics: {
      title: "Metrics engineering and finance can both read",
      lead: "Defined per team, tool and model — with the task mix shown next to every comparison.",
      items: [
        { name: "Cost per merged change", definition: "Agent spend — tokens, credits and allocated seats — divided by merged pull requests the agent contributed to. Descriptive unless a comparison design supports causal claims." },
        { name: "Revert rate", definition: "Share of merged agent-assisted changes reverted within N days, with N set by you." },
        { name: "Cycle time", definition: "Time from first commit to merge for agent-assisted changes, compared like for like by task type." },
        { name: "Spend by team, tool and model", definition: "Every euro of agent spend allocated to a team and cost center, ready for chargeback." },
        { name: "Cap utilization", definition: "Spend against per-session and monthly caps, with burn-down." },
        { name: "Unlinked spend", definition: "Spend on sessions that produced no commit or pull request." },
      ],
    },
    audience: {
      title: "For engineering leaders and the people who pay for the tools",
      roles: [
        { role: "VP Engineering", question: "Which tools earn their cost, team by team?", gets: "Cost per merged change, revert rate and cycle time by tool, model and team." },
        { role: "Head of AI Platform", question: "How do we route work between premium and cheaper agents?", gets: "Task-type comparisons, with routing savings labeled as modeled." },
        { role: "CFO / FinOps", question: "Can we cap and charge back agent spend?", gets: "Spend by team and cost center, caps with burn-down, allocated fees labeled as allocated." },
        { role: "Chief AI Officer", question: "Is coding-agent spend producing output we can see?", gets: "One scorecard across every coding tool and vendor." },
      ],
    },
    pilot: {
      title: "One of the quickest pilots to start",
      summary: "Usage exports and your Git host often cover most of what's needed. In six weeks we baseline cost per merged change, revert rate and cycle time by team and tool, then propose caps, chargeback and routing rules.",
      workflow: "Agent-assisted changes for one to three teams",
      runtime: "One coding-agent tool or runtime",
      systems: "Git host · CI · usage and billing exports",
      criteria: "e.g. a target reduction in spend per merged change at an equal revert rate, or caps and chargeback in place",
    },
    faq: [
      {
        q: "Is cost per merged change a fair measure of productivity?",
        a: "It's a useful descriptive measure of spend per unit of output, not a full productivity measure. Teams, repositories and task mix differ, so we show task mix next to every comparison and label metrics as descriptive unless a comparison design — matched tasks, a staggered rollout or randomised routing — supports a causal claim.",
      },
      {
        q: "Which coding tools can it read from?",
        a: "ThetaLayer is built to read usage and billing exports and traces from coding agents such as Claude Code, Cursor and GitHub Copilot, alongside your Git host and CI. Connector availability is confirmed during pilot scoping.",
      },
      {
        q: "Does source code leave our network?",
        a: "No. The collector reads metadata — sessions, token counts, commits, pull-request and CI events — and drops code, diffs and prompts before anything is exported.",
      },
      {
        q: "Will this be used to rank individual developers?",
        a: "It's designed to compare tools, models and teams, not to score individuals. We recommend reporting by team and tool, and scope the pilot that way.",
      },
    ],
    cta: {
      title: "See cost per merged change for your teams.",
      body: "Book a 30-minute walkthrough. We'll show how agent spend is joined to merged output, and scope a six-week, read-only pilot across one to three of your teams.",
    },
  },

  // ───────────────────────────── Financial services (industry) ─────────────────────────────
  {
    slug: "financial-services",
    category: "industry",
    accent: "theta",
    icon: "landmark",
    card: {
      title: "Financial services",
      body: "Audit-ready agent evidence for DORA, the EU AI Act and internal audit.",
    },
    seo: {
      title: "Financial services — agent evidence for DORA, the EU AI Act and audit",
      description:
        "Banks, insurers and asset managers use AI agents in operations, finance and service. ThetaLayer helps evidence what each agent did, under which mandate and with whose approval — supporting DORA, EU AI Act and internal-audit work.",
    },
    hero: {
      eyebrow: "Industries · Financial services",
      title: "Evidence of what every AI agent did, ready for audit",
      lead: "Banks, insurers and asset managers are putting agents into operations, finance and customer service — under DORA, model-risk expectations and, from December 2027, the EU AI Act's high-risk duties. ThetaLayer gives each agent a mandate and a two-sided record of its actions, so you can show auditors and supervisors what happened, not just what the agent logged.",
      systems: ["Core and ledger systems", "Payments and approvals", "Case management", "Identity and access logs", "Agent runtimes"],
      visual: {
        kind: "run",
        title: "Evidence chain",
        meta: "Payment exception · operations agent",
        rows: [
          { action: "Prepared payment release", actor: "agent", claim: "ready for approval", source: "Payments system", record: "release request created", status: "confirmed", link: "direct reference · 95%" },
          { action: "Four-eyes approval", actor: "person", claim: "approved", source: "Approvals log", record: "approver = identity the agent acts under", status: "breach", link: "business key · 85%" },
          { action: "Released payment", actor: "agent", claim: "success", source: "Payments system", record: "payment released", status: "confirmed", link: "direct reference · 95%" },
        ],
        alert: { title: "Four-eyes approval given by the agent's own delegated identity", detail: "Segregation-of-duties breach · routed to operational risk for review" },
      },
    },
    workflow: {
      title: "A payment exception, end to end",
      lead: "In regulated operations the question isn't only whether the agent finished. It's who approved what, under which identity, and whether the record proves it.",
      steps: [
        { title: "Exception raised", actor: "system", actorLabel: "Payments queue", recordedIn: "Payments system", evidence: "Exception type and reference. Account numbers hashed before export." },
        { title: "Investigated", actor: "agent", actorLabel: "Operations agent", recordedIn: "Agent runtime traces", evidence: "Tools called, data accessed, model used and cost." },
        { title: "Customer record checked", actor: "agent", actorLabel: "Operations agent", recordedIn: "Core system audit", evidence: "Reads and writes, and the identity each was made under." },
        { title: "Repair proposed", actor: "agent", actorLabel: "Operations agent", recordedIn: "Case management", evidence: "Proposed fix recorded on the case — the agent's claim." },
        { title: "Four-eyes approval", actor: "person", actorLabel: "Approver", recordedIn: "Approvals log", evidence: "Approver identity checked against the requester and the agent's identity." },
        { title: "Released and reviewed", actor: "system", actorLabel: "Payments system", recordedIn: "Payments system", evidence: "Outcome confirmed; any exception queued for review with an audit trail." },
      ],
      note: "The same model applies to KYC refreshes, claims intake, reconciliations and client servicing.",
    },
    findings: {
      title: "Control findings your second and third lines will ask about",
      lead: "What ThetaLayer is built to detect in banking, insurance and asset-management operations — each finding tied to the records that prove it.",
      note: EXAMPLE_NOTE,
      items: [
        {
          pillar: "mandate",
          label: "Segregation of duties",
          title: "Four-eyes approvals that aren't four eyes",
          body: "e.g. an agent prepares a payment release under a clerk's delegated credentials, and the same clerk identity approves it.",
          evidence: "Approvals log: approver = the agent's acting identity",
        },
        {
          pillar: "ledger",
          label: "Unattributed activity",
          title: "Agent credentials used outside any agent run",
          body: "e.g. a technical user assigned to an agent makes changes interactively, overnight, with no run behind them.",
          evidence: "System audit: agent user · Runtime: no matching run",
        },
        {
          pillar: "ledger",
          label: "Claimed vs. recorded",
          title: "What the agent reported isn't what the system recorded",
          body: "e.g. the agent reports a timeout, but the core system shows the change applied — then applied again on retry.",
          evidence: "Agent: timeout → system of record: applied twice",
        },
        {
          pillar: "mandate",
          label: "Approved tools",
          title: "Calls to tools or models outside the approved list",
          body: "e.g. an agent calling a model endpoint or connector that isn't on its mandate — relevant to both data handling and third-party oversight.",
          evidence: "Runtime traces: tool and model vs. mandate",
        },
        {
          pillar: "scorecard",
          label: "Third-party view",
          title: "Agent vendors side by side",
          body: "e.g. cost per completed case, takeover rate and exceptions for each vendor's agents — input for third-party reviews and renewals.",
          evidence: "Platform exports + system-of-record outcomes",
        },
        {
          pillar: "scorecard",
          label: "Change monitoring",
          title: "Version changes that shift behavior",
          body: "e.g. a new agent version raising takeover rates or exceptions — evidence for change-management and model-monitoring reviews.",
          evidence: "Scorecard by agent version",
        },
      ],
    },
    frameworks: {
      title: "Where ThetaLayer supports your obligations",
      lead: "ThetaLayer doesn't make you compliant. It helps evidence what AI agents did — the part of most frameworks that agent runtimes alone can't answer.",
      items: [
        {
          name: "DORA",
          context: "Has applied to EU financial entities since 17 January 2025: ICT risk management, ICT-related incident management and reporting, resilience testing and ICT third-party risk.",
          support: "A reconstructed, two-sided record of what each agent did supports incident analysis and reporting. An inventory of agents and the vendors behind them can inform your ICT third-party work.",
        },
        {
          name: "EU AI Act",
          context: "Human-oversight and logging duties for high-risk uses apply from 2 December 2027. Creditworthiness assessment and life and health insurance pricing are among the uses listed as high-risk.",
          support: "Run-level logs linked to system-of-record evidence, versioned mandates and a record of human approvals and reviews help evidence logging and oversight for agents in scope.",
        },
        {
          name: "Model risk management",
          context: "Where your model risk policy covers AI agents — for example under SR 11-7 in the US or the PRA's SS1/23 in the UK — it will expect inventory, ongoing monitoring and clear ownership.",
          support: "ThetaLayer doesn't validate models. It supplies operational evidence: which agent and version ran, under which mandate, with what outcomes and exceptions over time.",
        },
        {
          name: "Segregation of duties",
          context: "Four-eyes controls assume the requester and the approver are different people. That assumption breaks when an agent acts under a person's credentials.",
          support: "Agent, person and credential are resolved separately, and approvals given by the identity an agent acts under are flagged.",
        },
        {
          name: "Internal audit",
          context: "Auditors need to test what happened, not what a log says happened.",
          support: "Every claimed action is linked to independent evidence with an explicit method and confidence, and exception reviews are kept in an audit trail.",
        },
        {
          name: "Data residency",
          context: "Supervisors, outsourcing rules and your own policies may restrict where operational data is processed.",
          support: "The collector runs in your network and minimizes events before export. EU-hosted control plane (Frankfurt) by default; other regions on request.",
        },
      ],
      note: "Which obligations apply depends on your entity type, jurisdiction and use cases. ThetaLayer supports your compliance work; confirm scope with your compliance and legal teams.",
      sources: "DORA: Regulation (EU) 2022/2554. EU AI Act: Regulation (EU) 2024/1689. SR 11-7: US Federal Reserve and OCC supervisory guidance on model risk management. SS1/23: Prudential Regulation Authority supervisory statement on model risk management principles for banks.",
    },
    mandates: {
      title: "Mandates that mirror your control framework",
      lead: "Four-eyes, limits, approved tools and identity rules — controls you already test — applied to agents and checked against every run.",
      agent: "Payments Operations Agent",
      autonomy: "L2 · act with approval",
      rules: [
        { rule: "Four-eyes on releases", value: "requester ≠ approver ≠ agent identity", detail: "No release without approval from an identity other than the one the agent acts under." },
        { rule: "Amount limit", value: "release > limit → senior approval", detail: "Above your limit the agent prepares; a person releases." },
        { rule: "Approved tools and models", value: "allow-list", detail: "Only approved tools and model endpoints. Anything else is an exception." },
        { rule: "Customer data", value: "read-only: account, address, ID", detail: "The agent reads the customer data it needs but cannot change it." },
        { rule: "Credential use only inside runs", value: "agent user ⇒ linked run", detail: "Any change made with the agent's credentials and no run behind it is flagged." },
        { rule: "Acts under its own identity", value: "no delegated user credentials", detail: "So every system of record can tell agent from human." },
      ],
    },
    metrics: {
      title: "Control metrics next to cost per outcome",
      lead: "The first and second lines see the same numbers: what agents cost, what they completed, and how often they stayed within mandate.",
      items: [
        { name: "Mandate compliance", definition: "Share of agent actions within mandate, by rule — approvals, limits, tools and identity." },
        { name: "Evidence coverage", definition: "Share of agent-claimed actions confirmed by an independent system-of-record entry." },
        { name: "Four-eyes integrity", definition: "Share of approvals where requester, approver and agent identity are all distinct." },
        { name: "Exception review time", definition: "Time from a finding being raised to an owner's documented decision." },
        { name: "Cost per completed case", definition: "Agent spend divided by cases completed — comparable across vendors for third-party reviews." },
        { name: "Takeover rate", definition: "Share of cases a person had to finish — a direct view of human oversight in practice." },
      ],
    },
    audience: {
      title: "For the first, second and third lines",
      roles: [
        { role: "Chief AI Officer / Head of AI", question: "Which agents can we scale without adding risk?", gets: "Cost per outcome next to mandate compliance, by agent and vendor." },
        { role: "Chief Risk Officer / model risk", question: "Do agents stay within our control framework?", gets: "Segregation-of-duties, limit and identity findings with owners and documented decisions." },
        { role: "Internal Audit", question: "Can we test what agents actually did?", gets: "Two-sided evidence with link method and confidence, plus an audit trail of reviews." },
        { role: "CISO / Data Protection Officer", question: "Where does agent data go, and who can see it?", gets: "Read-only collection, minimized events and an EU-hosted control plane by default." },
      ],
    },
    pilot: {
      title: "One workflow, under your security review",
      summary: "Pick one operational workflow where agents already act — payment exceptions, KYC refresh or claims intake — and one agent runtime. Read-only for six weeks, with your security review, DPA and data-residency requirements settled before any access.",
      workflow: "One operational workflow, e.g. payment exceptions",
      runtime: "One agent runtime or vendor platform",
      systems: "Core system · approvals · case management",
      criteria: "e.g. an evidence coverage threshold and a defined set of control findings reviewed with owners",
    },
    faq: [
      {
        q: "Does ThetaLayer make us DORA or EU AI Act compliant?",
        a: "No tool does that on its own. ThetaLayer supports your compliance work by providing evidence of what AI agents did: reconstructed runs, mandate checks, human approvals and exception reviews. Which obligations apply depends on your entity and use cases.",
      },
      {
        q: "Where is our data processed?",
        a: "The collector runs inside your network with read-only access and minimizes events before export — identifiers hashed, contents dropped. The control plane is EU-hosted in Frankfurt by default; other regions are available on request.",
      },
      {
        q: "Does this replace our model validation process?",
        a: "No. ThetaLayer doesn't validate models. It provides operational evidence — which agent and version ran, under which mandate, with what outcomes — that model risk, operational risk and audit teams can use in their own processes.",
      },
      {
        q: "Can we review security documentation before the pilot?",
        a: "Yes. Security documentation and a data processing agreement are available on request, and the DPA is signed before any access is granted.",
      },
    ],
    cta: {
      title: "Show auditors what your agents did — with evidence.",
      body: "Book a 30-minute walkthrough. We'll reconstruct an agent workflow end to end, including approvals and identities, and scope a six-week, read-only pilot that fits your security review.",
    },
  },
];

export const SOLUTION_SLUGS = SOLUTIONS.map((s) => s.slug);

export function getSolution(slug: string): Solution | undefined {
  return SOLUTIONS.find((s) => s.slug === slug);
}
