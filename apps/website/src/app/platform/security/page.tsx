import clsx from "clsx";
import type { Metadata } from "next";
import { BadgeCheck, Boxes, Eye, EyeOff, FileText, Hash, KeyRound, Landmark, Lock, Scale, ScrollText, ServerCog, ShieldCheck, Trash, ClipboardCheck } from "lucide-react";
import type { ReactNode } from "react";
import { CtaBand } from "@/components/cta-band";
import { Faq } from "@/components/faq";
import { PageHero } from "@/components/page-hero";
import { RedactionPreviewMock } from "@/components/platform/figures";
import { Code } from "@/components/platform/frame";
import { ButtonLink, CheckList, Container, Eyebrow, IconTile, Section, SectionHeader, SourceNote, type Accent } from "@/components/ui";

export const metadata: Metadata = {
  title: "Security & trust",
  description:
    "A read-only collector inside your network, sensitive values hashed or dropped before export, schema-validated ingestion, tenant isolation, append-only evidence and an EU-hosted control plane in Frankfurt by default.",
  alternates: { canonical: "/platform/security" },
};

const FACTS: { icon: ReactNode; title: string; body: string }[] = [
  { icon: <ServerCog className="h-5 w-5" />, title: "Customer-side collector", body: "Runs in your environment and reads native exports and audit logs. Raw records are processed there and never sent." },
  { icon: <Eye className="h-5 w-5" />, title: "Read-only, least privilege", body: "Read access to the exports and audit logs each adapter needs — nothing more, and no write access to any system." },
  { icon: <KeyRound className="h-5 w-5" />, title: "Credentials stay with you", body: "Source credentials, the hash salt and the identity map live in your network. ThetaLayer never holds them." },
  { icon: <EyeOff className="h-5 w-5" />, title: "Minimized by default", body: "IBANs, invoice numbers and message IDs are hashed; subjects, bodies, cell values and tool payloads are dropped." },
  { icon: <ClipboardCheck className="h-5 w-5" />, title: "Schema-validated ingestion", body: "Collector and control plane validate every event against the same JSON Schema. Unknown fields are rejected." },
  { icon: <Boxes className="h-5 w-5" />, title: "Tenant isolation", body: "Every event is tenant-scoped and checked against the identity of the authenticated collector that sent it." },
  { icon: <ScrollText className="h-5 w-5" />, title: "Append-only evidence", body: "Evidence is never edited in place. Human decisions and mandate changes are written to an audit log." },
  { icon: <Lock className="h-5 w-5" />, title: "Encrypted in transit and at rest", body: "TLS for all traffic between collector, control plane and browser; provider-managed encryption at rest." },
];

const GATES: [string, ReactNode][] = [
  ["Adapter minimization", "Only the facts needed for reconciliation are derived from each raw record."],
  ["Attribute allow-list", "Anything not on the list is dropped, and the drop is recorded."],
  [
    "Schema validation",
    <>
      <Code>additionalProperties: false</Code> at every level of the event.
    </>,
  ],
  ["Outbound DLP scan", "An email address or IBAN pattern anywhere in an event blocks it from being sent."],
];

const BUCKETS: { icon: ReactNode; accent: Accent; title: string; sub: string; items: string[] }[] = [
  {
    icon: <ShieldCheck className="h-5 w-5" />,
    accent: "scorecard",
    title: "Kept",
    sub: "Facts needed to reconcile and measure",
    items: ["Amounts, parsed to two decimals", "ERP document and vendor references", "Tool IDs, operations and results", "Model names and token counts", "Timestamps, converted to UTC", "Identities as canonical principals"],
  },
  {
    icon: <Hash className="h-5 w-5" />,
    accent: "mandate",
    title: "Hashed or masked",
    sub: "Keyed HMAC-SHA256; the key stays with you",
    items: ["Supplier invoice numbers → invoice_key", "IBANs and bank accounts → iban_…", "Internet message IDs → msg_…", "Recipient addresses → domain only", "Unmapped email identities → h_…"],
  },
  {
    icon: <Trash className="h-5 w-5" />,
    accent: "muted",
    title: "Dropped",
    sub: "Removed before an event is queued",
    items: ["Email subjects and bodies", "Spreadsheet cell values", "Approval comments", "Prompts, tool arguments and tool results", "ERP item texts, vendor names, VAT IDs", "Client IP addresses and mailbox owners"],
  },
];

const SUBPROCESSORS: [string, string, string][] = [
  ["Vercel", "Application hosting", "EU (Frankfurt)"],
  ["Neon", "Managed Postgres database", "EU (Frankfurt)"],
  ["Email provider", "Notification emails", "Listed in our DPA"],
];

const POSTURE: { icon: ReactNode; title: string; body: string }[] = [
  { icon: <Scale className="h-5 w-5" />, title: "GDPR and UK GDPR", body: "Processing aligned with GDPR and UK GDPR, built on data minimization and purpose limitation from the collector onward." },
  { icon: <FileText className="h-5 w-5" />, title: "Data processing agreement", body: "A DPA is available on request, including our current list of subprocessors." },
  { icon: <BadgeCheck className="h-5 w-5" />, title: "Certifications", body: "SOC 2 and ISO 27001 are on our roadmap. We don't claim either today." },
  { icon: <ScrollText className="h-5 w-5" />, title: "Security documentation", body: "Architecture, data-flow and data-handling documentation is available on request for your review." },
];

const OBLIGATIONS: { icon: ReactNode; title: string; context: string; supports: string }[] = [
  {
    icon: <Scale className="h-5 w-5" />,
    title: "EU AI Act",
    context: "Human-oversight and logging duties for high-risk uses apply from 2 December 2027.",
    supports: "Reconstructed run records with their evidence, a log of human review decisions, and mandate history showing what each agent was permitted to do, and when.",
  },
  {
    icon: <Landmark className="h-5 w-5" />,
    title: "DORA",
    context: "Already applies to financial entities.",
    supports: "Evidence of what each agent — including vendor-provided agents — did in financial systems, and end-to-end reconstruction when something goes wrong.",
  },
  {
    icon: <ClipboardCheck className="h-5 w-5" />,
    title: "Internal audit and controls",
    context: "Approval and segregation-of-duties controls now involve non-human actors.",
    supports: "Approval controls evidenced from the systems of record, with the agent, the person and the credential behind every change.",
  },
];

const FAQ: { q: string; a: string }[] = [
  {
    q: "Does ThetaLayer need write access to any of our systems?",
    a: "No. The collector uses read-only access to exports and audit logs. ThetaLayer doesn't write to your agents or your systems of record. If you later choose enforcement at a specific tool boundary, that's scoped separately with you.",
  },
  {
    q: "Can ThetaLayer see email contents, documents or prompts?",
    a: "No. Subjects, bodies, cell values, approval comments, prompts and raw tool arguments and results are dropped inside your network before export. The event schema has no fields that could carry them, and an outbound scan blocks any event that contains an email address or IBAN pattern.",
  },
  {
    q: "Can you reverse the hashed values?",
    a: "No. Hashes are keyed with HMAC-SHA256 using a salt that stays in your network. The control plane can see that two records share an invoice key or bank-account hash — that's how duplicate postings and reused IBANs are caught — but it can't recover the underlying value.",
  },
  {
    q: "Where is our data hosted, and for how long is it kept?",
    a: "The control plane is EU-hosted in Frankfurt by default, with other regions on request. Retention is configurable and agreed with you in the contract.",
  },
  {
    q: "Do you have SOC 2 or ISO 27001?",
    a: "Not yet. SOC 2 and ISO 27001 are on our roadmap. Security documentation and our DPA are available on request, and we'll work through your security questionnaire with you.",
  },
  {
    q: "Can our security team see exactly what will leave the network?",
    a: "Yes. The collector has a preview mode that shows a raw record, which stays in your network, next to the exported event, which leaves it — source by source. Every exported event also lists the redactions applied to it.",
  },
];

export default function SecurityPage() {
  return (
    <>
      <PageHero
        eyebrow="Security & trust"
        title="Raw data stays in your network. Only minimized evidence leaves."
        lead="ThetaLayer is designed around the security review: a read-only collector that runs in your environment, sensitive values hashed or dropped before export, and an EU-hosted control plane that stores evidence append-only."
        secondary={{ href: "/platform/how-it-works", label: "How it works" }}
        aside={<RedactionPreviewMock />}
      />

      {/* At a glance */}
      <Section tone="white" className="border-b border-line">
        <Container>
          <SectionHeader eyebrow="At a glance" title="The short version for your security review" />
          <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {FACTS.map((f) => (
              <div key={f.title} className="bg-white p-6">
                <IconTile>{f.icon}</IconTile>
                <div className="mt-4 text-[16px] font-semibold text-ink">{f.title}</div>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">{f.body}</p>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* Minimization */}
      <Section grid>
        <Container>
          <SectionHeader
            eyebrow="Data minimization"
            title="Hashed, dropped or kept — decided before export"
            lead="Minimization happens in the collector, not after the fact. Every event passes four gates on its way out, and the most important drops are fixed guarantees that configuration can't switch off."
          />
          <ol className="mt-12 grid gap-3 md:grid-cols-4">
            {GATES.map(([title, body], i) => (
              <li key={title} className="relative rounded-2xl border border-line bg-white p-5">
                <div className="font-mono text-[11px] tracking-[0.18em] text-theta">Gate 0{i + 1}</div>
                <div className="mt-2 text-[16px] font-semibold text-ink">{title}</div>
                <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{body}</p>
              </li>
            ))}
          </ol>
          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            {BUCKETS.map((b) => (
              <div key={b.title} className="rounded-2xl border border-line bg-white p-6">
                <div className="flex items-center gap-3">
                  <IconTile accent={b.accent}>{b.icon}</IconTile>
                  <div>
                    <div className="text-[17px] font-semibold text-ink">{b.title}</div>
                    <div className="text-[12.5px] text-subtle">{b.sub}</div>
                  </div>
                </div>
                <ul className="mt-5 divide-y divide-line border-t border-line">
                  {b.items.map((it) => (
                    <li key={it} className={clsx("py-2.5 text-[14px]", b.accent === "mandate" ? "font-mono text-[12.5px] text-ink-2" : "text-ink-2")}>
                      {it}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-6 rounded-2xl border border-theta/25 bg-theta-soft/50 p-5 text-[14.5px] leading-relaxed text-ink-2">
            <span className="font-semibold text-ink">Fixed guarantees.</span> Dropping tool arguments and results, email subjects, cell values and approval comments — and enforcing the attribute allow-list — can&apos;t be disabled in configuration. Switching off a hash removes the derived key; it never exports the raw value instead.
          </div>
        </Container>
      </Section>

      {/* Hosting */}
      <Section tone="white" className="border-y border-line">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
            <div>
              <SectionHeader eyebrow="Hosting" title="EU-hosted by default" lead="The control plane runs in Frankfurt by default. Other regions are available on request." />
              <dl className="mt-10 divide-y divide-line border-y border-line">
                {[
                  ["Region", "EU (Frankfurt) by default; other regions on request"],
                  ["In transit", "TLS between collector, control plane and browser"],
                  ["At rest", "Provider-managed encryption"],
                  ["Isolation", "Tenant-scoped evidence; authenticated collectors; idempotent batches"],
                  ["Retention", "Configurable, and agreed with you in the contract"],
                ].map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[110px_minmax(0,1fr)] gap-4 py-3.5">
                    <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-subtle">{k}</dt>
                    <dd className="text-[15px] text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div>
              <Eyebrow accent="muted">Subprocessors</Eyebrow>
              <div className="mt-4 overflow-hidden rounded-2xl border border-line">
                <table className="w-full border-collapse text-left">
                  <caption className="sr-only">Subprocessors used to run the ThetaLayer control plane</caption>
                  <thead>
                    <tr className="border-b border-line bg-paper font-mono text-[10.5px] uppercase tracking-[0.16em] text-subtle">
                      <th scope="col" className="px-5 py-3 font-medium">
                        Subprocessor
                      </th>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Purpose
                      </th>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Location
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {SUBPROCESSORS.map(([name, purpose, where]) => (
                      <tr key={name} className="border-b border-line last:border-b-0">
                        <th scope="row" className="px-5 py-3.5 text-[14.5px] font-semibold text-ink">
                          {name}
                        </th>
                        <td className="px-5 py-3.5 text-[14px] text-ink-2">{purpose}</td>
                        <td className="px-5 py-3.5 text-[14px] text-ink-2">{where}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-4 text-[13.5px] leading-relaxed text-muted">
                Subprocessors only ever handle minimized, schema-validated events and the data needed to run the service. The current list is maintained in our DPA, available on request.
              </p>
              <div className="mt-8 rounded-2xl bg-paper-2 p-5">
                <div className="text-[15px] font-semibold text-ink">What reaches the control plane</div>
                <p className="mt-1.5 text-[14px] leading-relaxed text-muted">
                  Canonical events only — references, amounts, hashed keys, identities as canonical principals, costs and outcomes. No raw records, no free text, no credentials.
                </p>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      {/* Integrity */}
      <Section tone="ink" grid>
        <Container>
          <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
            <div>
              <p className="font-mono text-[11.5px] font-medium uppercase tracking-[0.22em] text-[#a99ffb]">Integrity</p>
              <h2 className="mt-4 text-balance text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[44px]">Evidence you can trace. Decisions you can attribute.</h2>
              <ul className="mt-8 space-y-4">
                {[
                  "Append-only evidence keyed by deterministic event IDs: re-sending is idempotent and nothing is overwritten.",
                  "Every event carries its collector, adapter version and a SHA-256 digest of the raw record, so it can be matched to its source inside your network.",
                  "Runs, links and mandate checks are rebuilt from evidence on every pass — never edited by hand.",
                  "Review decisions and mandate versions are durable, and written to an audit log with who made them and when.",
                ].map((t) => (
                  <li key={t} className="flex gap-3 text-[15.5px] leading-relaxed text-white/75">
                    <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#a99ffb]" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0f1424] font-mono text-[12px] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.7)]">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
                <span className="text-white/70">provenance · evt_4771…37fb</span>
                <span className="text-[10px] uppercase tracking-[0.14em] text-white/40">Illustrative</span>
              </div>
              <dl className="grid grid-cols-[120px_minmax(0,1fr)] gap-x-4 gap-y-1.5 px-4 py-4">
                {[
                  ["collector_id", "col-nordwind-fra-01"],
                  ["adapter", "erp_change_log"],
                  ["adapter_version", "0.1.0"],
                  ["raw_digest", "sha256:1830200e7e21f08e…"],
                ].map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-[#a99ffb]">{k}</dt>
                    <dd className="truncate text-[#7fd1c4]">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="border-t border-white/10 px-4 py-3">
                <div className="text-[10px] uppercase tracking-[0.16em] text-white/40">Audit log</div>
                <ul className="mt-2 space-y-1.5 text-white/75">
                  {[
                    ["21 Oct 09:14", "k.bauer", "review.confirmed", "duplicate_posting"],
                    ["21 Oct 10:02", "a.okafor", "mandate.activated", "ap-intake-de v2"],
                    ["21 Oct 10:02", "system", "reconcile.completed", "history re-checked"],
                  ].map(([t, who, what, obj]) => (
                    <li key={t + what} className="grid grid-cols-[92px_70px_minmax(0,1fr)] gap-2">
                      <span className="text-white/40">{t}</span>
                      <span className="truncate">{who}</span>
                      <span className="truncate">
                        <span className="text-[#f2a77d]">{what}</span> <span className="text-white/50">{obj}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      {/* Compliance posture */}
      <Section>
        <Container>
          <SectionHeader eyebrow="Compliance" title="Where we stand today" lead="We're a young company, and we'd rather be precise than impressive. This is our current posture." />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {POSTURE.map((p) => (
              <div key={p.title} className="rounded-2xl border border-line bg-white p-6">
                <IconTile accent="muted">{p.icon}</IconTile>
                <div className="mt-4 text-[16px] font-semibold text-ink">{p.title}</div>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">{p.body}</p>
              </div>
            ))}
          </div>

          <div className="mt-20 grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14">
            <div>
              <Eyebrow accent="mandate">Your obligations</Eyebrow>
              <h3 className="mt-4 text-balance text-[28px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">How ThetaLayer supports your regulatory evidence</h3>
              <p className="mt-4 text-[16px] leading-relaxed text-muted">
                ThetaLayer supports these obligations with evidence. It doesn&apos;t make an organization compliant on its own — that depends on your wider controls, processes and legal assessment.
              </p>
              <SourceNote className="mt-6">EU AI Act — Regulation (EU) 2024/1689. DORA — Regulation (EU) 2022/2554.</SourceNote>
            </div>
            <div className="space-y-4">
              {OBLIGATIONS.map((o) => (
                <div key={o.title} className="grid gap-4 rounded-2xl border border-line bg-white p-6 sm:grid-cols-[auto_minmax(0,1fr)]">
                  <IconTile accent="mandate">{o.icon}</IconTile>
                  <div>
                    <div className="text-[17px] font-semibold text-ink">{o.title}</div>
                    <p className="mt-1 text-[13.5px] text-subtle">{o.context}</p>
                    <p className="mt-3 text-[14.5px] leading-relaxed text-ink-2">
                      <span className="font-medium text-ink">ThetaLayer supports with: </span>
                      {o.supports}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Container>
      </Section>

      {/* Responsible disclosure */}
      <Section tone="paper-2" className="border-y border-line">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
            <div>
              <SectionHeader
                eyebrow="Responsible disclosure"
                title="Found a vulnerability? Tell us."
                lead="If you believe you've found a security issue in ThetaLayer, please report it through our contact page and mark your message as a security report."
              />
              <ButtonLink href="/contact" variant="secondary" className="mt-8">
                Report via contact page
              </ButtonLink>
            </div>
            <div className="rounded-2xl border border-line bg-white p-6">
              <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-subtle">We ask that you</div>
              <CheckList
                className="mt-4"
                items={[
                  "Include the steps to reproduce and the potential impact",
                  "Give us reasonable time to investigate and fix the issue before any public disclosure",
                  "Don't access, modify or delete data that isn't yours",
                  "Don't degrade the service or run automated scans that affect other users",
                ]}
              />
              <p className="mt-5 border-t border-line pt-4 text-[14px] leading-relaxed text-muted">We&apos;ll keep you updated while we investigate, and we appreciate reports made in good faith.</p>
            </div>
          </div>
        </Container>
      </Section>

      {/* FAQ */}
      <Section>
        <Container>
          <div className="grid gap-12 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)]">
            <SectionHeader eyebrow="FAQ" title="Security questions" />
            <Faq items={FAQ.map((f) => ({ q: f.q, a: f.a }))} plainAnswers={FAQ.map((f) => f.a)} />
          </div>
        </Container>
      </Section>

      <CtaBand
        title="Bring your security team to the demo."
        body="We'll walk through the trust boundary, the redactions applied to each source and exactly what reaches the control plane — then scope a six-week, read-only pilot."
      />
    </>
  );
}
