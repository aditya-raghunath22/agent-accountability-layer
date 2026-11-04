import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand } from "@/components/cta-band";
import { EvidenceChainMock } from "@/components/mocks";
import { ArticleLayout } from "@/components/prose";
import { articleJsonLd, articleMetadata, getArticle } from "@/content/articles";

const article = getArticle("two-sided-evidence");

export const metadata: Metadata = articleMetadata(article);

export default function TwoSidedEvidencePage() {
  return (
    <>
      <ArticleLayout eyebrow={article.eyebrow} title={article.title} dek={article.dek} date={article.date} readingTime={article.readingTime}>
        <p>
          When an AI agent posts a supplier invoice, two things get written down. The agent runtime records a tool call: the operation, the inputs and the result as the agent saw it — success, error or timeout. The ERP records a change
          document: a new invoice, posted by a user account, at a point in time. Each record is accurate about its own side. Neither knows the other exists.
        </p>
        <p>
          That is the core problem with treating agent logs as an audit trail. A runtime trace tells you what the agent tried and what it believed happened. It’s a claim. The system of record tells you what actually changed, but it usually
          doesn’t know an agent was involved, let alone which run caused the change. To know what an agent did, you need both sides, linked.
        </p>

        <h2>Two logs, two blind spots</h2>
        <p>
          Agent runtimes — in-house orchestrators emitting OpenTelemetry spans, vendor agent platforms with activity exports — are built to debug agents. They capture prompts, tool calls, token counts and latency. They can’t see past the
          tool boundary. If the ERP accepted a posting but the response was lost on the way back, the runtime records a failure.
        </p>
        <p>
          Systems of record — ERP change documents, CRM field history, HRIS audit trails, mailbox audit logs, approval workflows — are built to record business changes. They capture who changed what, when and under which credentials. They
          have no concept of a run, a prompt or a retry. A posting made by an agent looks like any other posting made by that account.
        </p>
        <p>Most of the failures that matter happen in the gap between the two.</p>

        <h2>Four ways the two stories disagree</h2>
        <p>The examples below come from a demo environment with simulated data, but each pattern is ordinary.</p>

        <h3>Contradicted: the timeout that posted</h3>
        <p>
          An agent submits a supplier invoice to the ERP. The call times out, so the agent reports a failure and retries. But the first call succeeded: the ERP posted the invoice about two seconds later. The retry posts it again. Both
          documents go into the next payment run, and both are paid. The runtime shows one timeout and one success. The ERP shows two postings. Only putting them side by side reveals a duplicate payment.
        </p>
        <div className="py-6 text-[15px] leading-normal">
          <EvidenceChainMock />
        </div>

        <h3>Unconfirmed: the success that never landed</h3>
        <p>
          The runtime says the agent posted an invoice document, quotes its number, and marks the run complete. The ERP has no such document. Perhaps the write went to the wrong company code, or the tool reported success for a request the
          ERP later rejected. On the agent’s dashboard, the workflow finished. From the supplier’s side, the invoice was never processed. These ghost successes tend to surface weeks later, as payment reminders.
        </p>

        <h3>Unattributed: changes with no run behind them</h3>
        <p>
          The ERP shows postings made with an agent’s technical user at 02:13 on a Sunday, through an interactive transaction rather than the API. No agent run exists at that time. Either someone is using the agent’s credentials, or a
          script nobody registered is. The runtime can’t reveal this, because there is nothing in its logs. Only the system of record can — and only if someone is looking for writes that no run explains.
        </p>

        <h3>Delegated identity: agent and human look the same</h3>
        <p>
          Many agent platforms act with the credentials of the person who set them up. When an agent posts an invoice under a clerk’s delegated identity, the ERP attributes the posting to the clerk. Separation-of-duties checks see a human.
          The audit trail can no longer tell which postings the clerk made and which the agent made, and if the agent’s run log is incomplete, nobody can.
        </p>

        <h2>How linking works</h2>
        <p>Reconciling the two sides means linking each action an agent claims to the record it should have produced. There are three ways to do that, and they are not equally strong.</p>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Method</th>
                <th>How it matches</th>
                <th>Base confidence</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Direct reference</td>
                <td>The tool returned the ID of the record it created, and the same ID appears in the system of record</td>
                <td>95%</td>
              </tr>
              <tr>
                <td>Business key</td>
                <td>A shared business identifier — for example, a hash of vendor and supplier invoice number — appears on both sides within a time window, with matching identities</td>
                <td>85%</td>
              </tr>
              <tr>
                <td>Time window</td>
                <td>Only identity and timing line up</td>
                <td>70%</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Confidence then drops for known weaknesses. In ThetaLayer, a link loses 25 points when the identities on the two sides disagree and 10 points when the agent acted under a delegated human identity, and it is capped at 50% when more
          than one record could match. The confirmed retry in the example above is linked at 75% for exactly that reason: a business-key match, made under a clerk’s delegated credentials.
        </p>
        <p>
          The exact weights matter less than the principle: every link carries its method and confidence, visibly. A time-window match presented as fact is false certainty, and false certainty is worse than a known gap, because it passes
          review. Auditors, controllers and engineers should be able to see how each link was made and decide how much weight it can bear.
        </p>
        <p>
          The same goes for the decisions people make about exceptions. When a reviewer confirms a duplicate posting or dismisses a false alarm, the decision should be recorded with who made it and why, and it should survive reprocessing.
          Evidence arrives late — approvals, payment runs — and links get recomputed as it does. Human judgments shouldn’t be lost when that happens.
        </p>

        <h2>How to get there in any enterprise</h2>
        <p>You don’t need to replace your agent platforms to start closing the gap. Four practices make agent activity reconcilable, whatever tools you use.</p>
        <ol>
          <li>
            <strong>Inventory evidence sources per workflow.</strong> For each step an agent takes, name the system that independently records it — ERP change documents, CRM field history, HRIS audit, mailbox audit, the approvals log,
            payment runs — and check how long each keeps its records. Steps with no independent record are where claims go unchecked.
          </li>
          <li>
            <strong>Return record IDs and pass correlation IDs.</strong> Make every write tool return the ID of the record it created, and log it with the run. Where a system allows it, write the run ID into a reference field. This single
            change moves most links from time window to direct reference.
          </li>
          <li>
            <strong>Give every agent its own identity.</strong> A dedicated service principal per agent, with its own permissions, makes agent activity distinguishable from human activity and makes unattributed writes detectable.
            Delegated human credentials should be the exception, and recorded as such.
          </li>
          <li>
            <strong>Make consequential writes idempotent.</strong> Give posting and payment tools an idempotency key derived from the business object — vendor and supplier invoice number, for instance — so a retry after a timeout can’t
            create a second document. Where the target system doesn’t support that, check for an existing record before retrying.
          </li>
        </ol>
        <p>
          None of this requires moving sensitive data around. If business keys are hashed the same way at every source, records can be correlated across systems without exporting invoice numbers or bank details.
        </p>

        <h2>How ThetaLayer helps</h2>
        <p>
          ThetaLayer’s collector runs inside your network with read-only access. It reads agent runtime traces and system-of-record audit logs, hashes or drops sensitive fields, and sends minimized events to the control plane. There, every
          claimed action is linked to independent evidence with an explicit method and confidence. Contradicted, unconfirmed and unattributed actions become exceptions for a named owner, with a durable audit trail of every review
          decision. <Link href="/book-a-demo">Book a demo</Link> to see the evidence chain for one of your workflows.
        </p>
      </ArticleLayout>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd(article)) }} />
      <CtaBand />
    </>
  );
}
