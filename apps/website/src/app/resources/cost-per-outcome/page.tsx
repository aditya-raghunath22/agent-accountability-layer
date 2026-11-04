import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand } from "@/components/cta-band";
import { ScorecardMock } from "@/components/mocks";
import { ArticleLayout } from "@/components/prose";
import { SourceNote } from "@/components/ui";
import { articleJsonLd, articleMetadata, getArticle } from "@/content/articles";

const article = getArticle("cost-per-outcome");

export const metadata: Metadata = articleMetadata(article);

const FORMULA = `cost per completed workflow = total agent cost ÷ completed workflows

total agent cost    =   metered cost of every run,
                        including failed and escalated runs
                      + delegated sub-agent costs,
                        rolled up to the parent run
                      + platform fees allocated by run count,
                        labeled "allocated"

completed workflows =   runs where the business outcome happened
                        (posted, updated, provisioned)
                        without a human takeover`;

export default function CostPerOutcomePage() {
  return (
    <>
      <ArticleLayout eyebrow={article.eyebrow} title={article.title} dek={article.dek} date={article.date} readingTime={article.readingTime}>
        <p>
          Ask a finance leader what the company’s AI agents cost and you’ll usually get an answer: a model provider invoice, a platform subscription, a number of seats. Ask whether those agents were worth it and the room goes quiet. The
          cost side is visible. The output side isn’t, and without both there is no decision to make.
        </p>
        <p>
          That gap is already shaping budgets. About one in five organizations limit AI use because of token and running costs, according to McKinsey. Capping spend without knowing what it buys is a blunt instrument: it cuts the agents
          that earn their keep along with the ones that don’t.
        </p>

        <h2>Why token bills and seat counts don’t answer the question</h2>
        <p>
          Token spend measures consumption. It rises when an agent handles more work, and it also rises when an agent gets stuck in a retry loop. On a bill, those look the same. Seat counts and platform fees say even less: they’re fixed, so
          they can’t tell you whether a workflow got cheaper or more expensive this month.
        </p>
        <p>
          What a budget owner needs is a unit cost tied to a business result. What does it cost, all-in, to get one supplier invoice posted, one lead qualified, one new hire’s accounts provisioned — without a person stepping in to finish
          the job?
        </p>

        <h2>Defining cost per completed workflow</h2>
        <p>The definition matters more than the dashboard. Small choices in the numerator and denominator can move the result by a factor of two.</p>
        <pre className="overflow-x-auto rounded-xl border border-line bg-white p-5 font-mono text-[13px] leading-relaxed text-ink">{FORMULA}</pre>
        <p>Three rules keep the numerator honest:</p>
        <ul>
          <li>
            <strong>Count every run, not just the successful ones.</strong> Failed and escalated runs consumed tokens and credits. Leaving them out makes a struggling agent look cheap.
          </li>
          <li>
            <strong>Roll up delegated work.</strong> When an orchestrator hands a step to a sub-agent — a vendor-master agent, a document extraction service — that cost belongs to the parent workflow.
          </li>
          <li>
            <strong>Label allocated costs as allocated.</strong> Platform fees billed monthly have to be spread across runs, by run count for example. That’s a reasonable modeling choice, but it is a choice. Show metered and allocated cost
            separately so nobody mistakes one for the other.
          </li>
        </ul>
        <p>
          The denominator is stricter than “runs that ended without an error.” A workflow counts as completed when the business outcome happened — the invoice was posted, the record was updated — and no person took over to get it there. An
          approval that policy requires is part of the process. A clerk re-keying an invoice the agent abandoned is a takeover.
        </p>

        <h2>The companion metrics</h2>
        <p>Cost per outcome on its own can be gamed, most easily by pushing hard cases to people. Read it alongside four companions:</p>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Metric</th>
                <th>Definition</th>
                <th>What it catches</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Straight-through rate</td>
                <td>Share of runs completed end to end without a human takeover</td>
                <td>Agents that look cheap because people finish their work</td>
              </tr>
              <tr>
                <td>Takeover rate</td>
                <td>Share of runs where a person had to step in or redo the work</td>
                <td>Hidden human cost and quality problems</td>
              </tr>
              <tr>
                <td>Evidence coverage</td>
                <td>Share of an agent’s claimed actions confirmed in a system of record</td>
                <td>Metrics built on what agents say rather than what happened</td>
              </tr>
              <tr>
                <td>Mandate compliance</td>
                <td>Share of actions within the agent’s defined limits</td>
                <td>Savings achieved by skipping approvals or exceeding caps</td>
              </tr>
            </tbody>
          </table>
        </div>

        <h2>Segment by task type, not by vendor</h2>
        <p>A blended average across all work hides the decisions that matter. Consider an example from a demo environment with simulated data, in which two agents process supplier invoices.</p>
        <p>
          On standard purchase-order invoices, a cheaper vendor agent costs €0.57 per completed invoice against €1.85 for the in-house agent, at a similar completion rate. On multi-line invoices, the same vendor agent completes only 64%
          without a takeover, against 83% for the in-house agent.
        </p>
        <p>
          Compared per vendor, the picture is muddled. Compared per invoice type, it’s clear: route standard PO invoices to the cheaper agent and keep multi-line invoices with the agent that completes them. The routing decision is made per
          task type, not per vendor, and the projected saving should be labeled as modeled until it has been observed.
        </p>
        <p>
          Splitting by agent version matters just as much. In the same demo data, a new version raised cost per completed invoice from €0.70 to €2.40 because of a retry loop on multi-line invoices. A monthly bill would have shown higher
          spend with no explanation. Unit cost, split by version, pointed straight at the release.
        </p>
        <div className="py-6 text-[15px] leading-normal">
          <ScorecardMock />
        </div>

        <h2>Four pitfalls</h2>
        <h3>Treating correlation as causation</h3>
        <p>
          Cost per merged pull request is a popular metric for coding agents. It’s useful for spotting trends, but a merged change doesn’t prove the agent created the value: an engineer may have rewritten most of it, and changes vary
          enormously in size. Report it with revert rate and review effort, and don’t present it as return on investment.
        </p>
        <h3>Comparing units that aren’t comparable</h3>
        <p>
          A one-line invoice and a forty-line invoice are both “an invoice.” A ticket resolved and a ticket deflected to a help article are both “handled.” Define the unit of work for each task type before comparing agents, vendors or
          teams.
        </p>
        <h3>Ignoring human time</h3>
        <p>
          Every takeover costs someone’s time, and that time rarely shows up in the agent budget. If you can measure human handling time, add it and label it as an estimate. If you can’t, keep the takeover rate next to cost per outcome so
          the trade-off stays visible.
        </p>
        <h3>Hiding attribution uncertainty</h3>
        <p>
          Linking a completed outcome back to the run that produced it isn’t always exact. When an ERP posting is matched to a run by a record ID the agent returned, confidence is high. When it’s matched by timing alone, it isn’t. Show the
          link method and confidence, and report evidence coverage beside the metric. A precise number built on uncertain links is false precision — we cover why in{" "}
          <Link href="/resources/two-sided-evidence">two-sided evidence</Link>.
        </p>

        <h2>A checklist for the quarterly agent review</h2>
        <ol>
          <li>Cost per completed workflow for each agent, by task type and version, against last quarter.</li>
          <li>Metered and allocated cost shown separately, with sub-agent costs rolled up to the parent workflow.</li>
          <li>Straight-through and takeover rates for each task type.</li>
          <li>Evidence coverage, with every unconfirmed or contradicted action listed.</li>
          <li>Mandate compliance and open exceptions, each with a named owner.</li>
          <li>Routing changes: which task types should move to a different agent, and the modeled saving.</li>
          <li>Spend against caps, and whether any cap needs to change.</li>
          <li>A decision for each agent — renew, re-scope or retire — and the date of the next review.</li>
        </ol>

        <h2>How ThetaLayer helps</h2>
        <p>
          ThetaLayer reconstructs every agent run end to end and reconciles it against your systems of record. Cost per completed workflow includes failed runs, sub-agent costs and labeled allocations, and every completion is backed by
          evidence with a stated confidence. Scorecards break the metric down by agent, version, team and task type, across vendors, so routing and renewal decisions rest on comparable numbers. <Link href="/book-a-demo">Book a demo</Link>{" "}
          to see it on one of your workflows.
        </p>

        <hr />
        <SourceNote>
          Sources: McKinsey, <em>The state of AI in 2026</em> (Aug 2026). Example figures are from a ThetaLayer demo environment with simulated data and are illustrative only.
        </SourceNote>
      </ArticleLayout>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd(article)) }} />
      <CtaBand />
    </>
  );
}
