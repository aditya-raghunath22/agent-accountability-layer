import clsx from "clsx";
import type { Metadata } from "next";
import { Bot, Coins, Database, FileDown, Info, LayoutDashboard, Shield, ShieldCheck, Siren, TowerControl, UsersRound, Webhook } from "lucide-react";
import type { ReactNode } from "react";
import { CtaBand } from "@/components/cta-band";
import { PageHero } from "@/components/page-hero";
import { SourceCoverageMock } from "@/components/platform/figures";
import { ACCENT_BG, ButtonLink, CheckList, Container, IconTile, Pill, Section, SectionHeader, Step, type Accent } from "@/components/ui";

export const metadata: Metadata = {
  title: "Integrations: agent runtimes, systems of record and cost sources",
  description:
    "ThetaLayer is built to read from agent runtimes, vendor agent platforms, systems of record, cost exports and your directory — read-only, through native exports and audit logs — and to sit alongside vendor control planes and security tools.",
  alternates: { canonical: "/platform/integrations" },
};

const TRADEMARK_NOTE =
  "Connector availability is confirmed during pilot scoping. Product names are trademarks of their owners; they're listed as examples of systems ThetaLayer is built to read from and don't imply partnership or endorsement.";

const CATEGORIES: {
  id: string;
  icon: ReactNode;
  accent: Accent;
  title: string;
  body: string;
  reads: string[];
  groups: { label: string; note: string; names: string[] }[];
}[] = [
  {
    id: "agent-runtimes",
    icon: <Bot className="h-5 w-5" />,
    accent: "mandate",
    title: "Agent runtimes",
    body: "What agents claim they did: runs, model calls, tool calls, delegation to sub-agents, and what each step cost.",
    reads: ["Run start and end, with status and reason", "Model calls with model, tokens and price reference", "Tool calls with operation, target and result", "Delegation to sub-agents, and platform credits"],
    groups: [
      { label: "In-house orchestrators", note: "OpenTelemetry GenAI conventions", names: ["OpenTelemetry", "LangGraph-style traces", "Custom orchestrators"] },
      { label: "Vendor agent platforms", note: "Activity and billing exports", names: ["Microsoft Copilot Studio", "Salesforce Agentforce", "ServiceNow"] },
      { label: "Coding agents", note: "Usage and activity telemetry", names: ["Claude Code", "Cursor", "GitHub Copilot"] },
    ],
  },
  {
    id: "systems-of-record",
    icon: <Database className="h-5 w-5" />,
    accent: "ledger",
    title: "Systems of record",
    body: "What actually changed — the independent evidence every agent claim is checked against.",
    reads: ["Change documents and field-level audit trails", "Approval requests and decisions", "Payment runs and their outcomes", "Mailbox and workbook access and send events — never content"],
    groups: [
      { label: "ERP", note: "Postings, vendor changes, payment runs", names: ["SAP", "Oracle", "Microsoft Dynamics"] },
      { label: "CRM", note: "Record and field history", names: ["Salesforce", "HubSpot", "Microsoft Dynamics"] },
      { label: "HRIS", note: "Worker record changes", names: ["Workday", "SAP SuccessFactors", "Personio"] },
      { label: "Collaboration", note: "Mailbox and workbook audit logs", names: ["Microsoft 365 / Exchange audit", "Google Workspace"] },
      { label: "ITSM and approvals", note: "Tickets, approvals, escalations", names: ["ServiceNow", "Jira"] },
      { label: "Source control", note: "Merged changes and reverts", names: ["Git repositories"] },
    ],
  },
  {
    id: "cost-sources",
    icon: <Coins className="h-5 w-5" />,
    accent: "scorecard",
    title: "Cost sources",
    body: "What it cost — metered where the source allows, allocated where it doesn't, and always labeled as which.",
    reads: ["Metered: tokens × price, or credits × credit price, per run", "Allocated: platform fees and seat licenses spread across runs", "Sub-agent cost rolled up into the parent run"],
    groups: [
      { label: "Usage and billing", note: "Metered per run where possible", names: ["Model provider usage exports", "Model provider billing exports", "Agent platform credits"] },
      { label: "Fixed costs", note: "Allocated, and labeled as allocated", names: ["Platform fees", "Seat licenses"] },
    ],
  },
  {
    id: "identity",
    icon: <UsersRound className="h-5 w-5" />,
    accent: "theta",
    title: "Identity",
    body: "Who is who — so a technical ERP user, a service principal and a clerk's delegated token resolve to the right agent or person.",
    reads: ["People, groups and service principals", "Technical accounts in systems of record", "Agent identities versus delegated human credentials"],
    groups: [{ label: "Directories", note: "Resolved in your network; the map never leaves", names: ["Microsoft Entra ID", "Okta"] }],
  },
];

const PER_SOURCE: { source: string; kept: string; hashed: string; dropped: string }[] = [
  {
    source: "Agent runtime spans",
    kept: "Run and step IDs, tool and operation, result, model and token counts, identities",
    hashed: "Supplier invoice numbers → invoice_key",
    dropped: "Prompts and completions, tool arguments and results",
  },
  {
    source: "Vendor platform exports",
    kept: "Sessions, actions and results, retries, credits",
    hashed: "Supplier invoice numbers, message IDs",
    dropped: "Action inputs and outputs",
  },
  {
    source: "ERP change documents",
    kept: "Document and vendor references, amounts, transaction code, channel",
    hashed: "IBANs, supplier invoice numbers",
    dropped: "Item texts, vendor names, VAT IDs",
  },
  {
    source: "Mailbox audit",
    kept: "Access and send events, message references, recipient domain",
    hashed: "Internet message IDs",
    dropped: "Subjects, bodies, email addresses, client IPs",
  },
  {
    source: "Workbook audit",
    kept: "Row-appended events and row references",
    hashed: "Invoice numbers in cells → invoice_key",
    dropped: "Cell values",
  },
  {
    source: "Approvals",
    kept: "Request, decision, approver, approval type, amount",
    hashed: "Supplier invoice numbers, new bank details",
    dropped: "Approval comments",
  },
  {
    source: "Payment runs",
    kept: "Paid, blocked or reversed; payment document, date, amount",
    hashed: "—",
    dropped: "—",
  },
];

const ALONGSIDE: { icon: ReactNode; title: string; what: string; adds: string }[] = [
  {
    icon: <LayoutDashboard className="h-5 w-5" />,
    title: "Microsoft Agent 365",
    what: "Catalogs and governs agents inside the Microsoft ecosystem.",
    adds: "Evidence from outside it — your ERP, CRM and approvals — and cost per outcome comparable with other vendors' agents.",
  },
  {
    icon: <TowerControl className="h-5 w-5" />,
    title: "ServiceNow AI Control Tower",
    what: "Governs AI agents and workflows, centered on the ServiceNow platform.",
    adds: "Reconciliation against systems of record beyond the platform, and one scorecard across every vendor.",
  },
  {
    icon: <Shield className="h-5 w-5" />,
    title: "AI security tools",
    what: "Protect against prompt injection, data leakage and risky permissions.",
    adds: "Whether each agent stayed within its business mandate, and what it produced for what it cost.",
  },
  {
    icon: <Siren className="h-5 w-5" />,
    title: "SIEM",
    what: "Collects security events for detection and response.",
    adds: "Agent-level context — the run, the mandate, the evidence — for the exceptions your security team needs to see.",
  },
];

function NameTile({ name, accent }: { name: string; accent: Accent }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-[13.5px] font-semibold tracking-[-0.005em] text-ink shadow-[0_1px_0_rgba(11,15,26,0.04)]">
      <span className={clsx("h-1.5 w-1.5 rounded-[2px]", ACCENT_BG[accent])} aria-hidden="true" />
      {name}
    </span>
  );
}

function TrademarkNote({ className }: { className?: string }) {
  return (
    <p className={clsx("flex gap-2.5 text-[13px] leading-relaxed text-muted", className)}>
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-subtle" />
      <span>{TRADEMARK_NOTE}</span>
    </p>
  );
}

export default function IntegrationsPage() {
  return (
    <>
      <PageHero
        eyebrow="Integrations"
        title="Built to read from the systems your agents already touch"
        lead="ThetaLayer reads agent runtimes, systems of record, cost sources and your directory — read-only, through the exports and audit logs they already produce. No proxy, and no changes to your agents."
        secondary={{ href: "/platform/how-it-works", label: "How it works" }}
        aside={<SourceCoverageMock />}
      >
        <TrademarkNote className="mt-8 max-w-xl" />
      </PageHero>

      {/* Categories */}
      <Section tone="white" className="border-b border-line">
        <Container>
          <SectionHeader
            eyebrow="What we read from"
            title="Four kinds of source, one contract"
            lead="Every source maps to the same canonical events, so an agent on a vendor platform and one in your own orchestrator are measured with the same definitions."
          />
          <nav aria-label="Source categories" className="mt-10 flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <a key={c.id} href={`#${c.id}`} className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-3.5 py-1.5 text-[13.5px] font-medium text-ink-2 transition hover:border-ink hover:text-ink">
                <span className={clsx("h-2 w-2 rounded-full", ACCENT_BG[c.accent])} />
                {c.title}
              </a>
            ))}
          </nav>
          <div className="mt-12">
            {CATEGORIES.map((c) => (
              <div key={c.id} id={c.id} className="grid scroll-mt-28 gap-8 border-t border-line py-12 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-14">
                <div>
                  <IconTile accent={c.accent}>{c.icon}</IconTile>
                  <h3 className="mt-5 text-[26px] font-semibold leading-tight tracking-[-0.025em]">{c.title}</h3>
                  <p className="mt-3 text-[16px] leading-relaxed text-muted">{c.body}</p>
                  <div className="mt-6 font-mono text-[10.5px] uppercase tracking-[0.16em] text-subtle">What we read</div>
                  <CheckList className="mt-3" accent={c.accent} items={c.reads} />
                </div>
                <div className={clsx("grid content-start gap-3", c.groups.length > 1 && "sm:grid-cols-2")}>
                  {c.groups.map((g) => (
                    <div key={g.label} className="rounded-2xl border border-line bg-paper p-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                        <span className="text-[14.5px] font-semibold text-ink">{g.label}</span>
                        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-subtle">{g.note}</span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {g.names.map((n) => (
                          <NameTile key={n} name={n} accent={c.accent} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-line bg-paper px-5 py-4">
            <TrademarkNote />
          </div>
        </Container>
      </Section>

      {/* Per source: what leaves */}
      <Section grid>
        <Container>
          <SectionHeader
            eyebrow="Per source"
            title="What we use from each source — and what never leaves"
            lead="Each adapter keeps only the facts needed to reconcile and measure. Sensitive values are hashed with a key that stays in your network; free text is dropped before export."
          />
          <div className="mt-12 overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[860px] border-collapse text-left">
              <caption className="sr-only">Fields used, hashed and dropped for each source type</caption>
              <thead>
                <tr className="border-b border-line bg-paper/60 font-mono text-[10.5px] uppercase tracking-[0.16em] text-subtle">
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    Source
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    Used as evidence
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-medium text-mandate">
                    Hashed
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-medium">
                    Dropped before export
                  </th>
                </tr>
              </thead>
              <tbody>
                {PER_SOURCE.map((r) => (
                  <tr key={r.source} className="border-b border-line align-top last:border-b-0">
                    <th scope="row" className="px-5 py-3.5 text-[14px] font-semibold text-ink">
                      {r.source}
                    </th>
                    <td className="px-5 py-3.5 text-[13.5px] leading-relaxed text-ink-2">{r.kept}</td>
                    <td className="px-5 py-3.5 font-mono text-[12px] leading-relaxed text-mandate">{r.hashed}</td>
                    <td className="px-5 py-3.5 text-[13.5px] leading-relaxed text-muted">{r.dropped}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ButtonLink href="/platform/security" variant="ghost" className="mt-8">
            Data minimization and security
          </ButtonLink>
        </Container>
      </Section>

      {/* Sits alongside */}
      <Section tone="paper-2" className="border-y border-line">
        <Container>
          <SectionHeader
            eyebrow="Sits alongside"
            title="Works next to the tools you already govern agents with"
            lead="ThetaLayer doesn't replace vendor control planes or security tooling. It reads across them and adds what none of them hold alone: the link between what each agent did, what it cost, and what your systems of record show."
          />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ALONGSIDE.map((a) => (
              <div key={a.title} className="flex flex-col rounded-2xl border border-line bg-white p-6">
                <IconTile accent="muted">{a.icon}</IconTile>
                <div className="mt-5 text-[16.5px] font-semibold leading-snug text-ink">{a.title}</div>
                <p className="mt-2 flex-1 text-[14px] leading-relaxed text-muted">{a.what}</p>
                <div className="mt-5 border-t border-line pt-4">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-theta">
                    <ShieldCheck className="h-3.5 w-3.5" /> ThetaLayer adds
                  </div>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-ink-2">{a.adds}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3">
            {[
              { icon: <LayoutDashboard className="h-4 w-4" />, title: "Control plane", body: "Runs, evidence chains, scorecards, mandates and the review queue.", pill: <Pill accent="scorecard">In pilots</Pill> },
              { icon: <FileDown className="h-4 w-4" />, title: "Evidence export · CSV and JSON", body: "Runs, links, mandate checks and review decisions, for internal audit and GRC tools.", pill: <Pill accent="muted">Planned</Pill> },
              { icon: <Webhook className="h-4 w-4" />, title: "Webhooks", body: "Exceptions pushed to your ticketing, chat or SIEM as they're raised.", pill: <Pill accent="muted">Planned</Pill> },
            ].map((o) => (
              <div key={o.title} className="bg-white p-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-[14.5px] font-semibold text-ink">
                    <span className="text-subtle">{o.icon}</span>
                    {o.title}
                  </span>
                  {o.pill}
                </div>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">{o.body}</p>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* New connectors */}
      <Section>
        <Container>
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-16">
            <div>
              <SectionHeader
                eyebrow="New connectors"
                title="How a new connector gets built"
                lead="Connectors are small by design: an adapter reads one source and maps it to the contract. Everything downstream — linking, mandates, scorecards — works unchanged."
              />
              <div className="mt-8 rounded-2xl border border-line bg-white p-5">
                <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-subtle">Typical effort</div>
                <p className="mt-2 text-[16px] font-medium leading-snug text-ink">Days, not months, for systems that already keep an audit log or change history.</p>
                <p className="mt-2 text-[13.5px] leading-relaxed text-muted">Scope and timing are confirmed for each source during pilot scoping.</p>
              </div>
            </div>
            <div>
              <ol className="relative grid gap-10 sm:grid-cols-2">
                <li>
                  <Step n="01" title="Adapter" accent="theta">
                    A small, versioned reader for the system&apos;s native export or audit API, running in your collector with read-only credentials.
                  </Step>
                </li>
                <li>
                  <Step n="02" title="Map to the contract" accent="mandate">
                    Records become canonical events: object references, business keys, identities and allow-listed attributes only.
                  </Step>
                </li>
                <li>
                  <Step n="03" title="Validate" accent="ledger">
                    Schema validation, a raw-versus-exported preview for your security team, and reconciliation against records you already know.
                  </Step>
                </li>
                <li>
                  <Step n="04" title="Ship" accent="scorecard">
                    The adapter version is stamped on every event as provenance, so any figure traces back to the code that produced it.
                  </Step>
                </li>
              </ol>
              <div className="mt-12 flex flex-col gap-5 rounded-2xl border border-dashed border-line-2 p-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-[17px] font-semibold text-ink">Your system isn&apos;t listed?</div>
                  <p className="mt-1 text-[14.5px] text-muted">If an agent writes to a system that keeps an audit log, ThetaLayer can account for it.</p>
                </div>
                <ButtonLink href="/contact" variant="secondary" size="sm" className="shrink-0">
                  Ask about a source
                </ButtonLink>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      <CtaBand
        title="Bring your agent stack to the demo."
        body="Tell us which runtimes and systems of record your agents touch. We'll show how they map to one contract — and confirm connector availability while scoping a six-week, read-only pilot."
      />
    </>
  );
}
