import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand } from "@/components/cta-band";
import { ArticleLayout } from "@/components/prose";
import { SourceNote } from "@/components/ui";
import { articleJsonLd, articleMetadata, getArticle } from "@/content/articles";

const article = getArticle("eu-ai-act-agent-readiness");

export const metadata: Metadata = articleMetadata(article);

export default function EuAiActAgentReadinessPage() {
  return (
    <>
      <ArticleLayout eyebrow={article.eyebrow} title={article.title} dek={article.dek} date={article.date} readingTime={article.readingTime}>
        <p>
          AI agents are moving from pilots into workflows that touch money, personal data and decisions about people. Two pieces of EU regulation shape what their owners need to be able to show: the AI Act, whose obligations for
          high-risk systems apply from 2 December 2027, and the Digital Operational Resilience Act (DORA), which has applied to EU financial entities since 17 January 2025.
        </p>
        <p>
          Governance is not keeping pace: only 21% of organizations have a mature governance model for autonomous agents, according to Deloitte.
        </p>
        <p className="rounded-xl border border-line bg-white px-5 py-4 text-[15px]">
          This article is general information, not legal advice. Classification and obligations depend on your specific use cases; confirm them with counsel.
        </p>

        <h2>The AI Act regulates uses, not technologies</h2>
        <p>
          The AI Act takes a risk-based approach. A short list of practices is prohibited outright. Systems used for purposes the Act lists as high-risk carry the heaviest obligations. Some systems, such as chatbots, carry transparency
          duties. Everything else faces few or no specific obligations.
        </p>
        <p>
          There is no category for “agents.” An agent is classified by what it is used for. An agent that posts supplier invoices to the ERP is not, on the face of the Act, high-risk. An agent that screens job applicants is.
        </p>

        <h2>Most enterprise agents won’t be high-risk. Some will.</h2>
        <p>Annex III lists the high-risk use areas. Two are directly relevant to the agents enterprises are deploying today:</p>
        <ul>
          <li>
            <strong>Employment and worker management:</strong> recruitment and selection, including filtering applications and evaluating candidates; decisions affecting terms of employment, promotion or termination; allocating tasks
            based on individual behavior or traits; and monitoring or evaluating performance.
          </li>
          <li>
            <strong>Access to essential private services:</strong> evaluating the creditworthiness of individuals or establishing their credit score (systems used to detect financial fraud are excluded), and risk assessment and pricing
            for individuals in life and health insurance.
          </li>
        </ul>
        <p>
          There is a carve-out. Under Article 6(3), a system in an Annex III area is not high-risk if it doesn’t pose a significant risk of harm and doesn’t materially influence the outcome of a decision — for example, because it performs a
          narrow procedural or preparatory task. The carve-out never applies when the system profiles individuals. An agent that provisions accounts after HR has hired someone is unlikely to be high-risk. An agent that ranks candidates is
          likely to be.
        </p>
        <p>
          Roles matter too. Providers develop a system and put it on the market or into service under their own name; deployers use it. If you build an agent in-house for a high-risk purpose, you may be both. Article 25 sets out when a
          deployer takes on provider obligations, for example by substantially modifying a system or changing its intended purpose.
        </p>

        <h2>What high-risk obligations mean for an agent</h2>
        <p>For agents that are high-risk, three articles do most of the work for the teams that operate them:</p>
        <ul>
          <li>
            <strong>Record-keeping (Article 12).</strong> High-risk systems must technically allow events to be logged automatically over their lifetime, so that situations presenting risk can be identified and the system’s operation
            monitored.
          </li>
          <li>
            <strong>Human oversight (Article 14).</strong> Systems must be designed so that people can understand their limits, interpret their output, decide not to use it or override it, and stop the system.
          </li>
          <li>
            <strong>Deployer obligations (Article 26).</strong> Deployers must use the system according to the provider’s instructions, assign oversight to people with the competence, training and authority to exercise it, monitor
            operation, inform the provider and authorities about risks and serious incidents, and keep the logs under their control for at least six months unless other law provides otherwise. Employers must inform workers’
            representatives and affected workers before using a high-risk system at the workplace.
          </li>
        </ul>
        <p>
          Financial institutions covered by EU financial-services governance rules meet the monitoring duty by complying with those rules, and keep the logs as part of the documentation those rules require. Deployers of credit-scoring or life and health
          insurance pricing systems must also carry out a fundamental rights impact assessment before first use (Article 27).
        </p>
        <p>
          For agents, logging has a practical catch. An agent’s own trace records what it attempted, not what the ERP or HRIS actually did. Logs that support oversight and incident investigation need both sides — see{" "}
          <Link href="/resources/two-sided-evidence">two-sided evidence</Link>.
        </p>
        <h3>The dates have moved — check the ones that apply to you</h3>
        <p>
          These dates reflect the EU’s AI Omnibus, a simplification package proposed in November 2025 and in force since July 2026. It moved high-risk obligations for Annex III systems from August 2026 to 2 December 2027, and for AI in
          products covered by Annex I to 2 August 2028. Transitional rules for systems already in use are nuanced; check the current text and Commission guidance for the dates that apply to you.
        </p>

        <h2>DORA already applies</h2>
        <p>
          For EU financial entities — banks, payment and e-money institutions, investment firms, insurers and others in scope — DORA has applied since 17 January 2025. It doesn’t mention agents, and it doesn’t need to. An agent that posts
          payments is part of the ICT systems supporting business functions, and a vendor agent platform is an ICT service from a third-party provider. Three areas apply directly:
        </p>
        <ul>
          <li>
            <strong>ICT risk management (Articles 5–16).</strong> Identify and classify ICT assets, the business functions they support and their dependencies, and detect anomalous activity promptly. Agents and their credentials belong
            in that inventory.
          </li>
          <li>
            <strong>ICT-related incidents (Articles 17–23).</strong> Detect, classify and, where major, report incidents to the competent authority. A retry that pays a supplier twice, or ERP changes made with an agent’s credentials outside
            any run, may need to be assessed against your classification criteria.
          </li>
          <li>
            <strong>ICT third-party risk (Articles 28–30).</strong> Keep a register of information on contracts with ICT third-party providers, with required provisions such as audit, access and exit. Agent platforms and model providers
            that support business functions belong there.
          </li>
        </ul>
        <p>
          For UK and US groups: the AI Act can apply outside the EU where an AI system’s output is used in the EU, and DORA applies to the EU-regulated financial entities in your group.
        </p>

        <h2>A readiness checklist for agent owners</h2>
        <ol>
          <li>
            <strong>Inventory agents and owners.</strong> List every agent in production, its platform, the workflow it touches and a named business owner. Record whether each use falls in an Annex III area, and why.
          </li>
          <li>
            <strong>Define a mandate for each agent.</strong> Write down its purpose, scope (tools, systems, data), amount thresholds and autonomy level — the practical form of an intended purpose, and what its activity is checked against.
          </li>
          <li>
            <strong>Log what agents did, with evidence from systems of record.</strong> Keep runtime traces, but link each consequential action to the record it produced in the ERP, CRM or HRIS.
          </li>
          <li>
            <strong>Put human oversight where actions are consequential.</strong> Approvals above amount thresholds, bank-detail changes, hiring and credit decisions. Record who approved what, and make sure someone can stop an agent.
          </li>
          <li>
            <strong>Detect incidents, not just errors.</strong> Watch for duplicate payments, changes made without a required approval, and writes under agent credentials that no run explains. Route each to an owner.
          </li>
          <li>
            <strong>Align retention with your obligations.</strong> At least six months for deployer logs of high-risk systems, longer where financial-services or other law requires. Retain evidence from both sides, not just traces.
          </li>
          <li>
            <strong>Register agent platforms as third parties.</strong> Add agent platforms and model providers to your vendor register — for financial entities, the DORA register of information — with audit rights and exit plans.
          </li>
        </ol>

        <h2>How ThetaLayer helps</h2>
        <p>
          ThetaLayer doesn’t make anyone compliant, and it isn’t a substitute for legal analysis. It supports the evidence side: versioned mandates for each agent, checked against its full history; a ledger that reconciles what each agent
          claimed against what your systems of record recorded; and exceptions for duplicate payments, unapproved changes and unattributed writes, with an audit trail your internal audit, risk and compliance teams can review.{" "}
          <Link href="/book-a-demo">Book a demo</Link> to see what that evidence looks like for one of your workflows.
        </p>

        <hr />
        <SourceNote>
          Sources: Deloitte, <em>State of AI in the Enterprise 2026</em>. Regulation (EU) 2024/1689 (AI Act), article numbers as amended by the AI Omnibus (Regulation (EU) 2026/1744); Regulation (EU) 2022/2554 (DORA).
        </SourceNote>
      </ArticleLayout>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd(article)) }} />
      <CtaBand />
    </>
  );
}
