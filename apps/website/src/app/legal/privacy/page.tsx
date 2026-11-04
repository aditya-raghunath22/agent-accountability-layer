import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { LegalLayout } from "@/components/prose";
import { COMPANY, LEGAL_UPDATED } from "@/lib/company";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "How ThetaLayer collects, uses and protects personal data on thetalayer.io, the legal bases we rely on, and your rights in the EU, UK, Switzerland and the US.",
  alternates: { canonical: "/legal/privacy" },
};

// Optional fields may be blanked or removed in company.ts once confirmed.
const company: typeof COMPANY & { dpo?: string; ukRepresentative?: string } = COMPANY;
const host = SITE.url.replace(/^https?:\/\//, "");

const TOC = [
  { id: "who-we-are", label: "Who we are" },
  { id: "summary", label: "Summary" },
  { id: "region-specific-information", label: "Region-specific information" },
  { id: "data-we-collect", label: "Data we collect" },
  { id: "how-we-use-it", label: "How we use it and legal bases" },
  { id: "recipients", label: "Recipients and processors" },
  { id: "international-transfers", label: "International transfers" },
  { id: "retention", label: "Retention" },
  { id: "your-rights", label: "Your rights (EU, UK, Switzerland)" },
  { id: "us-privacy-rights", label: "US state privacy rights" },
  { id: "security", label: "Security" },
  { id: "children", label: "Children" },
  { id: "changes", label: "Changes to this policy" },
  { id: "contact", label: "Contact" },
];

function hasPlaceholder(value: unknown): boolean {
  if (typeof value === "string") return value.includes("[");
  if (value && typeof value === "object") return Object.values(value).some(hasPlaceholder);
  return false;
}

function DraftNotice() {
  if (!hasPlaceholder(COMPANY)) return null;
  return (
    <div className="rounded-xl border border-ledger/30 bg-ledger-soft px-4 py-3 text-[14px]">
      <strong>Draft: company details pending.</strong> Values shown in [brackets] are placeholders and will be replaced with our registered company details.
    </div>
  );
}

function Email({ address }: { address: string }) {
  if (address.includes("[") || !address.includes("@")) return <>{address}</>;
  return <a href={`mailto:${address}`}>{address}</a>;
}

function Address() {
  return (
    <>
      <strong>{COMPANY.legalName}</strong>
      <br />
      {COMPANY.street}
      <br />
      {COMPANY.postalCode} {COMPANY.city}
      <br />
      {COMPANY.country}
    </>
  );
}

function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table>{children}</table>
    </div>
  );
}

export default function PrivacyPage() {
  return (
    <LegalLayout
      title="Privacy policy"
      updated={LEGAL_UPDATED}
      toc={TOC}
      intro={
        <>
          <DraftNotice />
          <p>
            This policy explains what personal data ThetaLayer collects when you visit {host} or get in touch with us, why we collect it, how long we keep it, and
            the rights you have. It&apos;s written for visitors in the European Union, the United Kingdom, Switzerland and the United States.
          </p>
          <p>
            It covers our website and our sales conversations. When customers use the ThetaLayer platform, we process their data under a separate customer
            agreement and data processing agreement, not under this policy.
          </p>
        </>
      }
    >
      <h2 id="who-we-are">Who we are</h2>
      <p>The controller responsible for personal data processed through this website is:</p>
      <p>
        <Address />
        <br />
        Email: <Email address={COMPANY.email} />
      </p>
      <ul>
        <li>
          <strong>Privacy questions and requests:</strong> <Email address={COMPANY.privacyEmail} />
        </li>
        {company.dpo ? (
          <li>
            <strong>Data protection officer:</strong> {company.dpo}
          </li>
        ) : null}
        {company.ukRepresentative ? (
          <li>
            <strong>UK representative (Art. 27 UK GDPR):</strong> {company.ukRepresentative}
          </li>
        ) : null}
      </ul>
      <p>
        Full company details are in our <Link href="/legal/imprint">imprint</Link>.
      </p>

      <h2 id="summary">Summary</h2>
      <p>
        We collect what you give us when you ask for a demo or contact us, plus the technical data any website needs to run safely. We use it to respond to you. We
        don&apos;t sell it, we don&apos;t use advertising or tracking cookies, and we don&apos;t send newsletters.
      </p>
      <Table>
        <thead>
          <tr>
            <th>Data</th>
            <th>Purpose</th>
            <th>Legal basis</th>
            <th>Retention</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Demo and contact requests (name, email, company, role, request details)</td>
            <td>Respond to you, arrange and hold demos, business-to-business follow-up</td>
            <td>Art. 6(1)(b) and (f) GDPR</td>
            <td>Up to 24 months after our last interaction, unless a contract follows</td>
          </tr>
          <tr>
            <td>Submission details (time, page, referrer, campaign tags)</td>
            <td>Handle your request; understand which pages lead to requests</td>
            <td>Art. 6(1)(f) GDPR</td>
            <td>Same as your request</td>
          </tr>
          <tr>
            <td>Hashed IP address</td>
            <td>Rate limiting and abuse prevention</td>
            <td>Art. 6(1)(f) GDPR</td>
            <td>30 days</td>
          </tr>
          <tr>
            <td>Emails and meetings with you</td>
            <td>Communicate about your request</td>
            <td>Art. 6(1)(b) and (f) GDPR</td>
            <td>Same as your request</td>
          </tr>
          <tr>
            <td>Server logs (IP address, browser, request data)</td>
            <td>Deliver the site securely, troubleshoot</td>
            <td>Art. 6(1)(f) GDPR</td>
            <td>Set by our host, typically no longer than 30 days</td>
          </tr>
          <tr>
            <td>Cookieless analytics (page views, referrer, device type, approximate location)</td>
            <td>Aggregated statistics to improve the site</td>
            <td>Art. 6(1)(f) GDPR</td>
            <td>Visitor hash discarded after 24 hours; aggregates only</td>
          </tr>
        </tbody>
      </Table>

      <h2 id="region-specific-information">Region-specific information</h2>
      <p>
        Most of this policy applies to everyone. Your rights, and where you can complain, depend on where you are. References to GDPR articles also mean the
        corresponding provisions of the UK GDPR and, where relevant, the Swiss Federal Act on Data Protection (FADP).
      </p>
      <Table>
        <thead>
          <tr>
            <th>Where you are</th>
            <th>Main laws</th>
            <th>Your rights</th>
            <th>Where to complain</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>EU / EEA</td>
            <td>GDPR, German Federal Data Protection Act (BDSG), TDDDG</td>
            <td>
              <a href="#your-rights">Your rights</a>
            </td>
            <td>Our lead authority in Berlin, or the authority where you live or work</td>
          </tr>
          <tr>
            <td>United Kingdom</td>
            <td>UK GDPR, Data Protection Act 2018, PECR</td>
            <td>
              <a href="#your-rights">Your rights</a>
            </td>
            <td>Information Commissioner&apos;s Office (ICO)</td>
          </tr>
          <tr>
            <td>Switzerland</td>
            <td>Federal Act on Data Protection (FADP)</td>
            <td>
              <a href="#your-rights">Your rights</a>
            </td>
            <td>Federal Data Protection and Information Commissioner (FDPIC)</td>
          </tr>
          <tr>
            <td>United States</td>
            <td>California CCPA/CPRA and other state privacy laws, where they apply to us</td>
            <td>
              <a href="#us-privacy-rights">US state privacy rights</a>
            </td>
            <td>Us first; then your state attorney general or, in California, the California Privacy Protection Agency</td>
          </tr>
        </tbody>
      </Table>

      <h2 id="data-we-collect">Data we collect</h2>
      <h3>Demo and contact requests</h3>
      <p>When you book a demo or send us a message through the forms on our site, we collect:</p>
      <ul>
        <li>your first and last name, email address (a work address for demo requests) and company;</li>
        <li>
          for demo requests: your role, company size and region, optionally your job title, the areas where you use AI agents today (for example, finance or
          software engineering), and optionally what you&apos;d like to see;
        </li>
        <li>for general messages: the topic you choose and your message;</li>
        <li>your confirmation, by ticking the checkbox, that we may use these details to respond to your request.</li>
      </ul>
      <p>With each submission we also record:</p>
      <ul>
        <li>the date and time;</li>
        <li>the page you submitted the form from and the referring page, if your browser sends one;</li>
        <li>campaign parameters (UTM tags) in the link you followed to our site, if any;</li>
        <li>
          a salted, one-way hash of your IP address that changes daily. We don&apos;t store your IP address itself in our database. We use the hash only to limit
          the number of requests from one network and to stop abuse, and we delete it after 30 days.
        </li>
      </ul>
      <p>We also run simple anti-spam checks (a hidden form field and a timing check). Submissions that fail these checks are discarded and not stored.</p>
      <p>
        Fields marked with an asterisk are required. Providing them is voluntary and there&apos;s no legal or contractual obligation to do so, but we can&apos;t
        respond to your request without them. Please don&apos;t include sensitive personal data, such as health information, in your message.
      </p>

      <h3>Emails, calls and demos</h3>
      <p>
        When you submit a form, we send an email notification with your request to our team and may send you a confirmation email. If you email us, reply to our
        emails, or join a call or demo with us, we process your name and contact details, the content of our correspondence, and the details needed to schedule
        and hold the meeting (for example, calendar invitations and participant names). We handle this information the same way as form requests.
      </p>

      <h3>Technical data and server logs</h3>
      <p>
        Our website is hosted by Vercel. When you visit, your browser automatically sends technical information that Vercel&apos;s infrastructure processes to
        deliver pages and protect the service: your IP address, the date and time of the request, the page requested, the referring page, your browser and
        operating system (user agent) and the response status. These server logs are used for security, troubleshooting and operations.
      </p>
      <p>
        Our server-side functions run in the EU (Frankfurt, Germany), but Vercel&apos;s edge network is global, so a request may be handled at a location near you,
        including outside the EU.
      </p>

      <h3>Analytics</h3>
      <p>We use Vercel Web Analytics to see, in aggregate, how our site is used — for example, which pages are visited and where visitors come from. It works like this:</p>
      <ul>
        <li>It doesn&apos;t use cookies and doesn&apos;t track you across other websites.</li>
        <li>
          Your IP address and user agent aren&apos;t stored. Visitors are counted using an anonymous hash calculated from the request, which is discarded after 24
          hours, so you aren&apos;t recognized on a later day.
        </li>
        <li>
          For each page view it records the page address, the referring page, filtered query parameters (such as campaign tags), approximate location (country,
          region, city), browser, operating system and device type.
        </li>
        <li>We see only aggregated statistics, not individual visitors.</li>
      </ul>
      <p>If we ever move to analytics that uses cookies or other technologies that require consent, we&apos;ll ask for your consent first.</p>

      <h3>Cookies</h3>
      <p>
        We don&apos;t use advertising, tracking or other non-essential cookies, which is why you don&apos;t see a cookie banner. Details are in our{" "}
        <Link href="/legal/cookies">cookie policy</Link>.
      </p>

      <h3>Staff-only pages</h3>
      <p>Some pages on our site are password-protected and used only by our staff to review incoming requests. They don&apos;t collect any additional data about visitors.</p>

      <h2 id="how-we-use-it">How we use it and legal bases</h2>
      <p>We use personal data only for the purposes below. Each one relies on a legal basis under Art. 6(1) GDPR.</p>
      <Table>
        <thead>
          <tr>
            <th>Purpose</th>
            <th>Legal basis</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Respond to your request, arrange and hold demos, answer questions and prepare proposals</td>
            <td>
              Art. 6(1)(b): steps taken at your request before entering into a contract. Where you contact us on behalf of your employer, Art. 6(1)(f): our
              legitimate interest in communicating with business contacts who have asked to hear from us.
            </td>
          </tr>
          <tr>
            <td>Follow up on your request as part of our business-to-business sales process, for example to discuss a pilot</td>
            <td>Art. 6(1)(f): our legitimate interest in business-to-business communication</td>
          </tr>
          <tr>
            <td>Prevent spam, abuse and fraud, and keep the site and our systems secure</td>
            <td>Art. 6(1)(f): our legitimate interest in secure, reliable operation</td>
          </tr>
          <tr>
            <td>Understand, in aggregate, how the site is used and which pages and campaigns lead to requests</td>
            <td>Art. 6(1)(f): our legitimate interest in improving our website and how we present our products</td>
          </tr>
          <tr>
            <td>Keep records required by law, for example commercial and tax records if we enter into a contract</td>
            <td>Art. 6(1)(c): legal obligation</td>
          </tr>
          <tr>
            <td>Establish, exercise or defend legal claims</td>
            <td>Art. 6(1)(f): our legitimate interest in protecting our rights</td>
          </tr>
        </tbody>
      </Table>
      <p>
        <strong>What we don&apos;t do.</strong> We don&apos;t send newsletters or unrelated marketing emails. We don&apos;t sell or rent your personal data. We
        don&apos;t make decisions about you based solely on automated processing, including profiling, that have legal or similarly significant effects (Art. 22
        GDPR).
      </p>
      <p>
        If we ever want to use your data for something that requires your consent, we&apos;ll ask first (Art. 6(1)(a) GDPR). You can withdraw consent at any time,
        with effect for the future. You can also ask us to stop contacting you at any time: reply to any of our emails or write to{" "}
        <Email address={COMPANY.privacyEmail} />.
      </p>

      <h2 id="recipients">Recipients and processors</h2>
      <p>
        Only team members who need your data to respond to you can access it. We use the following service providers, which process personal data on our behalf
        under data processing agreements (Art. 28 GDPR) and may use it only on our instructions:
      </p>
      <Table>
        <thead>
          <tr>
            <th>Provider</th>
            <th>What they do for us</th>
            <th>Where data is processed</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Vercel Inc., USA</td>
            <td>Website hosting and delivery, server-side functions, server logs, Web Analytics</td>
            <td>Functions in Frankfurt, Germany (EU); global edge network</td>
          </tr>
          <tr>
            <td>Neon, Inc., USA</td>
            <td>Managed PostgreSQL database that stores form submissions</td>
            <td>AWS region eu-central-1 (Frankfurt, Germany)</td>
          </tr>
          <tr>
            <td>Resend (Plus Five Five, Inc.), USA</td>
            <td>Delivery of request notifications and confirmation emails</td>
            <td>Sending region eu-west-1 (Ireland); the provider may also process data in the USA</td>
          </tr>
          <tr>
            <td>Business email, calendar and video-conferencing providers</td>
            <td>Receiving and answering your emails, scheduling and holding demos</td>
            <td>Depends on the provider; ask us for details</td>
          </tr>
        </tbody>
      </Table>
      <p>Where necessary, we may also disclose personal data to:</p>
      <ul>
        <li>professional advisers, such as lawyers, auditors and tax advisers, who are bound by confidentiality;</li>
        <li>courts, authorities or law enforcement, where we&apos;re legally required to or need to protect our rights;</li>
        <li>a buyer or successor in a merger, acquisition or similar transaction, who would have to handle it in line with this policy.</li>
      </ul>

      <h2 id="international-transfers">International transfers</h2>
      <p>
        We&apos;re based in Germany and choose EU regions where we can: our database is in Frankfurt, our server-side functions run in Frankfurt, and our emails are
        sent from Ireland. However, Vercel, Neon and Resend are US companies. They, or their sub-processors, may access or process personal data in the United
        States or other countries — for example for support and security, or through Vercel&apos;s global edge network.
      </p>
      <p>
        Where personal data is transferred outside the EEA, the UK or Switzerland to a country without an adequacy decision, we rely on the following safeguards,
        as applicable:
      </p>
      <ul>
        <li>
          the EU–US Data Privacy Framework, its UK Extension and the Swiss–US Data Privacy Framework, where the recipient is certified under them; and/or
        </li>
        <li>
          the European Commission&apos;s Standard Contractual Clauses, together with the UK International Data Transfer Addendum for transfers from the UK and the
          adjustments required for transfers from Switzerland.
        </li>
      </ul>
      <p>
        We combine these with supplementary measures, such as encryption in transit and at rest, data minimization (for example, storing only a hashed IP address)
        and EU data residency where available. You can request a copy of the relevant safeguards at <Email address={COMPANY.privacyEmail} />.
      </p>
      <p>If you&apos;re outside Europe, please note that your data is processed in Germany and elsewhere in the EU and, through our providers, in the United States.</p>

      <h2 id="retention">Retention</h2>
      <p>We keep personal data only as long as we need it for the purposes above:</p>
      <Table>
        <thead>
          <tr>
            <th>Data</th>
            <th>How long we keep it</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Demo and contact requests, and related correspondence</td>
            <td>Up to 24 months after our last interaction with you, unless we enter into a contract. You can ask us to delete it sooner.</td>
          </tr>
          <tr>
            <td>Business records, if a contract follows</td>
            <td>For the duration of the business relationship, then as long as German commercial and tax law requires (generally six to ten years)</td>
          </tr>
          <tr>
            <td>Hashed IP address</td>
            <td>30 days</td>
          </tr>
          <tr>
            <td>Server logs and email delivery logs</td>
            <td>For a limited period set by the provider; for server logs, typically no longer than 30 days</td>
          </tr>
          <tr>
            <td>Analytics</td>
            <td>The daily visitor hash is discarded after 24 hours; we keep only aggregated statistics, which don&apos;t identify you</td>
          </tr>
        </tbody>
      </Table>
      <p>
        When you ask us to delete your data, we do so unless we&apos;re legally required to keep it. In that case, we restrict its use to that purpose and delete it
        when the obligation ends.
      </p>

      <h2 id="your-rights">Your rights (EU, UK, Switzerland)</h2>
      <p>Under the GDPR and the UK GDPR, you have the right to:</p>
      <ul>
        <li>
          <strong>Access</strong> (Art. 15): find out whether we process your data and get a copy of it.
        </li>
        <li>
          <strong>Rectification</strong> (Art. 16): have inaccurate or incomplete data corrected.
        </li>
        <li>
          <strong>Erasure</strong> (Art. 17): have your data deleted, unless we&apos;re required to keep it.
        </li>
        <li>
          <strong>Restriction</strong> (Art. 18): limit how we use your data, for example while we check a request.
        </li>
        <li>
          <strong>Data portability</strong> (Art. 20): receive the data you gave us in a structured, machine-readable format, or have it sent to another controller,
          where processing is based on a contract or your consent.
        </li>
        <li>
          <strong>Objection</strong> (Art. 21): object to processing based on our legitimate interests — see below.
        </li>
        <li>
          <strong>Withdraw consent</strong> (Art. 7(3)): where we rely on your consent, withdraw it at any time, with effect for the future.
        </li>
      </ul>
      <div className="rounded-xl border border-line-2 bg-paper-2 px-5 py-4">
        <p>
          <strong>Your right to object.</strong> Where we process your data based on legitimate interests (Art. 6(1)(f) GDPR), you can object at any time on grounds
          relating to your particular situation. We&apos;ll then stop, unless we can demonstrate compelling legitimate grounds that override your interests, rights
          and freedoms, or we need the data to establish, exercise or defend legal claims.
        </p>
        <p className="mt-3">
          Where we use your data to follow up with you about our products, you can object at any time without giving reasons, and we&apos;ll stop. To object,
          email <Email address={COMPANY.privacyEmail} /> or reply to any of our emails.
        </p>
      </div>
      <p>
        To exercise any of these rights, email <Email address={COMPANY.privacyEmail} />. We&apos;ll respond within one month. If a request is complex or we receive
        many requests, we may extend this by up to two further months and will tell you why. Exercising your rights is free. We may ask for information to confirm
        your identity before we act on a request.
      </p>
      <h3>Complaints</h3>
      <p>
        You have the right to lodge a complaint with a data protection supervisory authority (Art. 77 GDPR). Our lead supervisory authority is the{" "}
        <a href={COMPANY.supervisoryAuthority.url}>{COMPANY.supervisoryAuthority.name}</a>. You can also contact the authority in the EU country where you live or
        work, or where you believe an infringement occurred — see the <a href="https://www.edpb.europa.eu/about-edpb/about-edpb/members_en">list of EU data protection authorities</a>.
      </p>
      <ul>
        <li>
          <strong>United Kingdom:</strong> Information Commissioner&apos;s Office (ICO), <a href="https://ico.org.uk">ico.org.uk</a>.
        </li>
        <li>
          <strong>Switzerland:</strong> the FADP gives you comparable rights. You can complain to the Federal Data Protection and Information Commissioner (FDPIC),{" "}
          <a href="https://www.edoeb.admin.ch">edoeb.admin.ch</a>.
        </li>
      </ul>
      <p>We&apos;d appreciate the chance to address your concern first, so please feel free to contact us before you go to an authority.</p>

      <h2 id="us-privacy-rights">US state privacy rights</h2>
      <p>
        This section applies to residents of California and other US states with comprehensive privacy laws — such as Colorado, Connecticut, Oregon, Texas and
        Virginia — to the extent those laws apply to us. It supplements the rest of this policy.
      </p>
      <h3>Personal information we collect</h3>
      <p>
        In the last 12 months, we have collected the following categories of personal information, as defined by the California Consumer Privacy Act as amended by
        the California Privacy Rights Act (CCPA):
      </p>
      <Table>
        <thead>
          <tr>
            <th>Category</th>
            <th>Examples</th>
            <th>Source</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Identifiers</td>
            <td>Name, email address, hashed IP address</td>
            <td>You; your device</td>
          </tr>
          <tr>
            <td>Professional or employment-related information</td>
            <td>Company, job title, role, company size</td>
            <td>You</td>
          </tr>
          <tr>
            <td>Commercial information</td>
            <td>Products and services you&apos;re interested in, such as the agent workflows you select and your request</td>
            <td>You</td>
          </tr>
          <tr>
            <td>Internet or other electronic network activity</td>
            <td>Pages visited, referring page, campaign parameters, browser and device data, server logs</td>
            <td>Your device</td>
          </tr>
          <tr>
            <td>Geolocation data (not precise)</td>
            <td>The region you select; approximate location derived for aggregated analytics</td>
            <td>You; your device</td>
          </tr>
        </tbody>
      </Table>
      <p>
        We use these categories for the business purposes described in <a href="#how-we-use-it">How we use it</a>: responding to requests and sales communication,
        security and fraud prevention, debugging and operations, and aggregated analytics. We disclose them for these purposes only to the service providers listed
        under <a href="#recipients">Recipients and processors</a>, under contracts that restrict how they may use it. We keep each category for the periods listed
        under <a href="#retention">Retention</a>.
      </p>
      <h3>No sale, no sharing, no sensitive personal information</h3>
      <p>
        We don&apos;t sell personal information or share it for cross-context behavioral advertising, as those terms are defined under the CCPA, and we haven&apos;t
        done so in the last 12 months. We don&apos;t use personal information for targeted advertising or for profiling that produces legal or similarly significant
        effects. We don&apos;t knowingly sell or share the personal information of consumers under 16. We don&apos;t collect sensitive personal information, and we
        don&apos;t use any personal information to infer characteristics about you.
      </p>
      <p>
        Because we don&apos;t sell or share personal information, there&apos;s nothing to opt out of. If your browser sends a Global Privacy Control (GPC) signal, we
        treat it as a valid request to opt out of sale and sharing anyway.
      </p>
      <h3>Your rights</h3>
      <p>Depending on where you live, you may have the right to:</p>
      <ul>
        <li>
          <strong>Know and access</strong> the personal information we&apos;ve collected about you, including the categories, sources, purposes and recipients, and
          receive a copy in a portable format;
        </li>
        <li>
          <strong>Correct</strong> inaccurate personal information;
        </li>
        <li>
          <strong>Delete</strong> personal information we&apos;ve collected from you, subject to legal exceptions;
        </li>
        <li>
          <strong>Opt out</strong> of the sale or sharing of personal information, targeted advertising and certain profiling — none of which we do;
        </li>
        <li>
          <strong>Non-discrimination:</strong> we won&apos;t deny you service, charge you different prices or provide a different quality of service because you
          exercised your rights.
        </li>
      </ul>
      <h3>How to submit a request</h3>
      <p>
        Email <Email address={COMPANY.privacyEmail} /> or write to us at the address under <a href="#who-we-are">Who we are</a>. Please tell us which right you want
        to exercise and which state you live in. We&apos;ll confirm receipt within 10 business days and respond within the time required by law — generally 45 days,
        which may be extended once by up to 45 more days where permitted. If we need more time, we&apos;ll tell you why.
      </p>
      <h3>Verification and authorized agents</h3>
      <p>
        To protect your information, we verify requests by matching the details you give us, such as your name and the email address you used to contact us, with
        the information we hold. We may ask for more information if needed and will use it only for verification. You can use an authorized agent to submit a
        request for you. We&apos;ll ask the agent for proof of your signed permission and may ask you to confirm your identity directly with us, unless the agent
        holds a valid power of attorney.
      </p>
      <h3>Appeals</h3>
      <p>
        If we decline your request and your state gives you the right to appeal, you can appeal by emailing <Email address={COMPANY.privacyEmail} /> with the
        subject line &ldquo;Privacy appeal&rdquo;. We&apos;ll respond in writing within the time required by law, generally 45 to 60 days. If you disagree with
        the outcome, you can contact your state attorney general.
      </p>
      <h3>Other notices</h3>
      <ul>
        <li>
          <strong>California &ldquo;Shine the Light&rdquo;:</strong> we don&apos;t disclose personal information to third parties for their own direct marketing
          purposes.
        </li>
        <li>
          <strong>Do Not Track:</strong> our site doesn&apos;t track visitors across third-party websites, so it works the same way whether or not your browser sends
          a Do Not Track signal.
        </li>
      </ul>

      <h2 id="security">Security</h2>
      <p>We use technical and organizational measures appropriate to the risk, including:</p>
      <ul>
        <li>encryption in transit (HTTPS/TLS) for the site and our connections to service providers, and encryption at rest provided by our database host;</li>
        <li>access to request data limited to staff who need it, protected by authentication;</li>
        <li>data minimization — for example, a daily-changing hash instead of your IP address, deleted after 30 days;</li>
        <li>EU hosting for our database and server-side functions;</li>
        <li>security headers, rate limiting and anti-spam checks on our forms.</li>
      </ul>
      <p>
        No system is completely secure. If a personal data breach is likely to put your rights at risk, we&apos;ll notify the responsible authority and, where
        required, you.
      </p>

      <h2 id="children">Children</h2>
      <p>
        Our website is for business professionals. It isn&apos;t directed at children under 16, and we don&apos;t knowingly collect personal data from them. If you
        believe a child has given us personal data, please contact us and we&apos;ll delete it.
      </p>

      <h2 id="changes">Changes to this policy</h2>
      <p>
        We update this policy when our website or the way we process data changes. The &ldquo;Last updated&rdquo; date at the top shows the current version. If
        we make material changes, we&apos;ll highlight them on this page and, where we have your contact details and the change affects you, let you know directly.
      </p>

      <h2 id="contact">Contact</h2>
      <p>
        For any privacy question or request, email <Email address={COMPANY.privacyEmail} />. You can also write to us at:
      </p>
      <p>
        <Address />
      </p>
      {company.dpo ? <p>Data protection officer: {company.dpo}</p> : null}
    </LegalLayout>
  );
}
