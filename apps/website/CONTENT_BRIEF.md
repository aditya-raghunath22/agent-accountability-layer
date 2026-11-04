# ThetaLayer website — content & brand brief

Single source of truth for messaging, facts and claims. Every page must follow it.

## Brand

- **Name:** ThetaLayer (one word, capital T and L). Domain: thetalayer.io.
- **Category line:** *The accountability plane for AI agents.*
- **One-sentence pitch:** ThetaLayer gives every AI agent in your enterprise a mandate, a ledger and a scorecard — across every vendor and every system of record — so you can see what each agent did, what it cost, and whether it was worth it.
- **Logo meaning:** a θ made of two arcs split by a horizontal plane. Top arc = agents (what they claim). Bottom arc = systems of record (what actually changed). The plane between them = ThetaLayer, reconciling both. The node at the center = reconciled evidence.
- **Voice:** precise, calm, evidence-first. Short sentences. Concrete nouns (invoices, vendor bank changes, ERP postings) over abstractions. No hype words ("revolutionary", "seamless", "unlock", "supercharge", "game-changing"). US English (organization, minimized, labeled, color). Sentence case for headings.
- **Primary CTA everywhere:** "Book a Demo" → `/book-a-demo`. Secondary CTAs: "How it works" (`/platform/how-it-works`), "See the pilot" (`/pilot`).

## Audience (multi-market enterprises: EU, UK, US)

- **Economic buyer:** Chief AI Officer / Head of AI (owns AI ROI). 76% of organizations now have one (IBM).
- **Co-signer:** CFO / finance leadership (the outcome is a cost line and a controls question).
- **Champion / operator:** VP Engineering, Head of AI Platform, Finance Ops / Shared Services lead, Head of Automation.
- **Influencers:** CISO, Internal Audit, Risk & Compliance, Data Protection Officer.

## The problem (use these sourced stats; always cite the source in small print)

- 37% of organizations see any EBIT impact from AI, flat on 2025 — McKinsey, *The state of AI in 2026* (Aug 2026).
- About 1 in 5 already limit AI use because of token and running costs — McKinsey, *The state of AI in 2026*.
- 21% have a mature governance model for autonomous agents — Deloitte, *State of AI in the Enterprise 2026*.
- 76% now have a Chief AI Officer — IBM Institute for Business Value, *CEO Study 2026*.
- More than 60% of "future-built" companies rigorously track AI value, against 17% of stagnating ones — BCG, *The Widening AI Value Gap* (Sep 2025).
- EU AI Act human-oversight and logging duties for high-risk uses apply from 2 December 2027; DORA already applies to financial entities.

Framing: enterprises are paying for a digital workforce they cannot yet manage. Agents act across email, spreadsheets, CRM and systems of record (ERP, HRIS). Systems of record don't know an agent was involved; agent runtimes don't know what actually changed. Nobody can say what an agent did, what it cost, or whether it was worth it.

## The product: one plane, four pillars

| Pillar | Color token | What it is | Example |
|---|---|---|---|
| **Mandate** | `mandate` (violet) | What each agent may do: tools, data, amount thresholds, spend caps, autonomy level, identity rules. Versioned; editing a mandate re-checks all history. | "Invoices over €10k need an approved request before posting." |
| **Ledger** | `ledger` (amber) | What each agent actually did, what it cost and what it touched — reconciled against systems of record. Two-sided evidence. | "Agent reported *timeout*; ERP shows the invoice *posted* — then the retry posted it again." |
| **Scorecard** | `scorecard` (teal) | What it produced: cost per completed workflow, straight-through rate, takeover rate, evidence coverage, mandate compliance — comparable across vendors and versions. | "€0.70 → €2.40 per completed invoice after v2.4 shipped." |
| **Lifecycle** | `lifecycle` (rose) | Who owns it: named owner, onboarding, quarterly review, renewal or retirement. (Roadmap — say "lifecycle reviews" not a finished module.) | "Quarterly review: renew, re-scope or retire." |

### How it works (two planes)

1. **Customer-side collector** runs inside the customer's network with read-only access. Reads agent runtime traces (e.g. OpenTelemetry GenAI spans), vendor agent platform exports, and audit logs from systems of record (ERP change documents, CRM/HRIS audit, mailbox and workbook logs, approvals). Normalizes to one canonical event contract, resolves identities against the customer directory, **hashes or drops sensitive fields** (IBANs, invoice numbers, email bodies, cell values) before anything leaves the network.
2. **Control plane** (SaaS, EU-hosted by default in Frankfurt) receives minimized, schema-validated events, reconstructs every workflow run end to end, links each claimed action to independent evidence with an explicit **link method and confidence** (direct reference 95%, business key 85%, time window 70%), checks mandates, computes scorecards, and queues exceptions for human review with an audit trail.
- **Read-only first.** Detection, not enforcement. Enforcement comes later, at specific tool boundaries the customer chooses (e.g. block invoice postings over the approval threshold).
- **No universal proxy** required. Works with native connectors, vendor platforms and direct APIs.
- **Neutral.** Sits alongside Microsoft Agent 365, ServiceNow AI Control Tower and AI security tools; they control agents best inside their own ecosystems and sell to the CISO. ThetaLayer owns the link between what an agent costs and what it produces, across all of them.

### Example findings the product detects (from the demo; label as "example" or "illustrative")

- A new agent version raised cost per completed invoice from €0.70 to €2.40 (retry loop on multi-line invoices).
- A cheaper vendor agent completes standard PO invoices for €0.57 vs €1.85 at a similar completion rate — but completes only 64% of multi-line invoices without a takeover. Route per invoice type.
- Timeout + retry posted the same supplier invoice twice; both were paid.
- 4 invoices over €10k posted without the required approval (agent misparsed "12.450,00").
- 3 vendor bank-account changes without approval — two to the same new IBAN (invoice-redirection fraud pattern).
- ERP postings made with an agent's technical credentials at 02:13 on a Sunday with no agent run behind them.
- An agent acting with a clerk's delegated credentials, so the ERP can't tell agent from human.

### Decisions it enables (buyer language)

- **Spend:** route each task to the cheapest agent that does it well; set spend caps; charge costs back to teams. Metric: cost per completed workflow, by team and tool.
- **Value:** scale, renew or retire each agent at quarterly review; decide build vs buy on measured cost per outcome. Metric: output per euro of agent spend.
- **Control:** raise or lower autonomy on track record; export evidence for internal audit, DORA and EU AI Act duties. Metric: share of agent actions within mandate.

### The pilot

Six weeks, read-only, one workflow (flagship: accounts-payable invoice processing; also CRM lead handling, employee onboarding, coding agents).
- **Week 0 — Connect:** read-only access to one agent runtime and 2–3 systems of record. No changes to your agents.
- **Week 2 — Baseline:** every run reconstructed; cost per completed workflow, straight-through and takeover rates, evidence coverage.
- **Week 4 — Mandates:** draft mandates for each agent, re-checked against history; top exceptions reviewed with owners.
- **Week 6 — Decide:** routing, cap and control plan with projected savings; go / no-go.
- Success criteria agreed up front (e.g. a target reduction in agent spend at equal output, or a defined set of control findings). Paid pilot, credited to the annual contract. **Never state a price.**
- What we need: a CAIO / Head of AI sponsor, an operational champion (Finance Ops lead or VP Engineering), and a CFO co-signer.

## Claims rules (strict)

- **No customer logos, testimonials, case-study numbers, user counts, or funding claims.** We are pre-launch.
- **No certifications** (SOC 2, ISO 27001, etc.). Say: "Security documentation and DPA available on request" and "SOC 2 and ISO 27001 are on our roadmap" only on the Security page.
- Integrations: say "built to read from" / "connector availability is confirmed during pilot scoping". Name categories first; vendor names only as examples of what we read from (Microsoft Copilot Studio, Salesforce Agentforce, ServiceNow, SAP, Oracle, Workday, Microsoft 365, Google Workspace, Claude Code, Cursor, GitHub Copilot, OpenTelemetry). Never imply partnership or endorsement.
- Data residency: "EU-hosted control plane (Frankfurt) by default. Other regions on request."
- Example numbers must be labeled as examples from a demo environment with simulated data.
- Don't invent team members, investors, offices or dates. Company facts: founded 2026, based in Berlin, serving enterprises across Europe, the UK and North America.

## Visual system (already built — use the components)

Light, technical canvas (`bg-paper`), faint grid lines, ink text, letter-spaced mono eyebrows color-coded by pillar, square-edged buttons. Components live in `src/components/` — see `ui.tsx`, `page-hero.tsx`, `cta-band.tsx`, `mocks.tsx`, `faq.tsx`, `prose.tsx`. Pages use `export const metadata` with a unique title and description.
