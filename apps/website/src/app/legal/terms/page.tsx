import type { Metadata } from "next";
import Link from "next/link";
import { LegalLayout } from "@/components/prose";
import { COMPANY, LEGAL_UPDATED } from "@/lib/company";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of use",
  description:
    "The terms that govern your use of the ThetaLayer website, including intellectual property, trademarks, liability and governing law. Product use is governed by a separate agreement.",
  alternates: { canonical: "/legal/terms" },
};

const host = SITE.url.replace(/^https?:\/\//, "");

const TOC = [
  { id: "scope", label: "Scope and acceptance" },
  { id: "use-of-the-site", label: "Using the site" },
  { id: "no-professional-advice", label: "No professional advice" },
  { id: "intellectual-property", label: "Intellectual property" },
  { id: "trademarks", label: "Trademarks" },
  { id: "submissions", label: "Your submissions" },
  { id: "third-party-links", label: "Links to other websites" },
  { id: "disclaimers", label: "Disclaimers" },
  { id: "liability", label: "Limitation of liability" },
  { id: "indemnity", label: "Indemnity" },
  { id: "changes", label: "Changes to these terms" },
  { id: "governing-law", label: "Governing law and jurisdiction" },
  { id: "severability", label: "Severability" },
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

export default function TermsPage() {
  return (
    <LegalLayout
      title="Terms of use"
      updated={LEGAL_UPDATED}
      toc={TOC}
      intro={
        <>
          <DraftNotice />
          <p>
            These terms govern your use of {host} (the &ldquo;site&rdquo;). They don&apos;t cover the ThetaLayer platform or a pilot — those are governed by a
            separate agreement or order form.
          </p>
        </>
      }
    >
      <h2 id="scope">Scope and acceptance</h2>
      <p>
        The site is operated by {COMPANY.legalName}, {COMPANY.street}, {COMPANY.postalCode} {COMPANY.city}, {COMPANY.country} (&ldquo;ThetaLayer&rdquo;,
        &ldquo;we&rdquo;, &ldquo;us&rdquo;). By using the site, you agree to these terms. If you use the site on behalf of an organization, you agree to them on
        its behalf. If you don&apos;t agree, please don&apos;t use the site.
      </p>
      <p>
        Use of the ThetaLayer platform, pilots and related services is governed exclusively by a separate written agreement or order form between your
        organization and us. If that agreement conflicts with these terms, the agreement prevails. Nothing on the site is a binding offer; a contract comes into
        existence only when such an agreement is concluded.
      </p>

      <h2 id="use-of-the-site">Using the site</h2>
      <p>
        The site provides information about ThetaLayer and lets you request a demo or contact us. You may use it for lawful purposes, including evaluating our
        products for your organization. You must not:
      </p>
      <ul>
        <li>break any applicable law, or infringe the rights of others, when using the site;</li>
        <li>try to gain unauthorized access to the site, its staff-only areas, or the systems and databases behind it;</li>
        <li>probe, scan or test the vulnerability of the site, or circumvent its security measures or rate limits;</li>
        <li>interfere with the site&apos;s operation, for example by introducing malware or overloading it;</li>
        <li>use bots, scrapers or other automated means to access the site in a way that places an unreasonable load on it, or to collect personal data;</li>
        <li>submit false information, impersonate someone else, or submit someone else&apos;s details without their permission;</li>
        <li>frame or mirror the site, or present its content as your own.</li>
      </ul>
      <p>
        If you&apos;ve found a security vulnerability, please report it to <Email address={COMPANY.email} /> instead of testing it further. We may restrict or
        block access to the site if we reasonably believe these terms are being broken.
      </p>

      <h2 id="no-professional-advice">No professional advice</h2>
      <p>
        Content on the site — including articles about regulation such as the EU AI Act and DORA — is general information. It isn&apos;t legal, regulatory,
        compliance, financial, tax or other professional advice, and it doesn&apos;t replace advice tailored to your situation.
      </p>
      <p>
        Figures labeled as examples come from a demo environment with simulated data. They illustrate how the product works and aren&apos;t predictions or
        guarantees of results. Third-party statistics are attributed to their sources, and we don&apos;t guarantee their accuracy. Features described as on our
        roadmap reflect current plans and may change.
      </p>

      <h2 id="intellectual-property">Intellectual property</h2>
      <p>
        The site and its content — including text, graphics, illustrations, diagrams, logos and software, and their selection and arrangement — are owned by us or
        our licensors and protected by copyright and other intellectual property laws.
      </p>
      <p>
        You may view the site, and download or print pages for your own use or to evaluate our products within your organization, as long as you keep any
        copyright and other notices. Any other use, including reproducing, modifying, distributing or publicly displaying our content, requires our prior written
        permission, unless the law allows it (for example, quotation with attribution).
      </p>

      <h2 id="trademarks">Trademarks</h2>
      <p>
        &ldquo;ThetaLayer&rdquo; and the ThetaLayer logo are trademarks of {COMPANY.legalName}. You may not use them without our prior written permission, except
        to refer accurately to us and our products.
      </p>
      <p>
        The site mentions companies and products of third parties — for example Microsoft, Salesforce, SAP, ServiceNow, Oracle, Workday, Google and GitHub. Those
        names and marks belong to their respective owners. We use them only to identify those products, for example to describe systems our product is built to
        read from or to work alongside. Their use doesn&apos;t imply any affiliation with, sponsorship or endorsement by, or partnership with their owners.
      </p>

      <h2 id="submissions">Your submissions</h2>
      <p>
        When you use our forms or email us, you confirm that the information you provide is accurate and that you&apos;re entitled to share it, including on behalf
        of your organization. We handle personal data as described in our <Link href="/legal/privacy">privacy policy</Link>.
      </p>
      <p>
        Please don&apos;t send confidential information or trade secrets through the site. Submitting information through the site doesn&apos;t create a
        confidentiality obligation or any other contractual relationship beyond these terms. If you&apos;d like to share confidential information, we&apos;re happy
        to sign a non-disclosure agreement first.
      </p>
      <p>
        If you send us suggestions or feedback about our products, we may use them freely and without any obligation to you. We won&apos;t name you or your
        organization in connection with them without your permission.
      </p>

      <h2 id="third-party-links">Links to other websites</h2>
      <p>
        The site may link to websites operated by others, such as sources we cite. We don&apos;t control those websites and aren&apos;t responsible for their
        content, availability or privacy practices. A link doesn&apos;t mean we endorse a website. We checked linked pages for apparent legal violations when we
        added the links; if we learn that a linked page breaks the law, we&apos;ll remove the link.
      </p>

      <h2 id="disclaimers">Disclaimers</h2>
      <p>
        We work to keep the site accurate and up to date, but we provide it free of charge and as is. To the extent permitted by law, we make no warranties or
        representations about the completeness, accuracy, timeliness or availability of the site or its content, or that the site will be uninterrupted or free of
        errors or harmful components. We may change, suspend or discontinue all or part of the site at any time.
      </p>
      <p>This section doesn&apos;t limit our liability as set out in the next section.</p>

      <h2 id="liability">Limitation of liability</h2>
      <p>We&apos;re liable without limitation:</p>
      <ul>
        <li>for damage caused intentionally or through gross negligence;</li>
        <li>for injury to life, body or health;</li>
        <li>under the German Product Liability Act (Produkthaftungsgesetz);</li>
        <li>where we&apos;ve fraudulently concealed a defect or given a guarantee; and</li>
        <li>wherever liability can&apos;t be limited or excluded under mandatory law.</li>
      </ul>
      <p>
        For slight negligence, we&apos;re liable only if we breach a material obligation — an obligation whose fulfillment is essential to the proper use of the
        site and on which you may regularly rely (a &ldquo;cardinal obligation&rdquo;). In that case, our liability is limited to damage that is typical and
        foreseeable for a free website of this kind.
      </p>
      <p>
        Otherwise, our liability for slight negligence is excluded. These limitations also apply to the personal liability of our employees, representatives and
        agents.
      </p>

      <h2 id="indemnity">Indemnity</h2>
      <p>
        If you use the site on behalf of a business and are responsible for a breach of these terms, you&apos;ll indemnify us against third-party claims arising
        from that breach, including the reasonable cost of our legal defense. We&apos;ll tell you promptly about any such claim and give you the opportunity to take
        part in its defense.
      </p>

      <h2 id="changes">Changes to these terms</h2>
      <p>
        We may update these terms from time to time, for example when we change the site or the law changes. The version published here when you use the site
        applies. The &ldquo;Last updated&rdquo; date at the top shows when we last changed them.
      </p>

      <h2 id="governing-law">Governing law and jurisdiction</h2>
      <p>
        These terms, and any dispute arising out of or in connection with them or the site, are governed by the laws of the Federal Republic of Germany, excluding
        the UN Convention on Contracts for the International Sale of Goods (CISG) and conflict-of-laws rules.
      </p>
      <p>
        If you&apos;re a consumer, this choice of law doesn&apos;t deprive you of the protection of mandatory consumer protection provisions of the country where you
        habitually reside.
      </p>
      <p>
        If you&apos;re a merchant (Kaufmann) within the meaning of the German Commercial Code, a legal entity under public law or a special fund under public law,
        or a business with no general place of jurisdiction in Germany, the exclusive place of jurisdiction for all disputes arising out of or in connection with
        these terms is Berlin, Germany. We may also bring proceedings at your general place of jurisdiction. Mandatory statutory places of jurisdiction remain
        unaffected.
      </p>

      <h2 id="severability">Severability</h2>
      <p>
        If any provision of these terms is or becomes invalid or unenforceable, the remaining provisions stay in effect, and the statutory provisions apply in place
        of the invalid one. If we don&apos;t enforce a provision right away, we don&apos;t waive our right to enforce it later.
      </p>

      <h2 id="contact">Contact</h2>
      <p>
        Questions about these terms? Email <Email address={COMPANY.email} />. Our full company details are in the <Link href="/legal/imprint">imprint</Link>.
      </p>
    </LegalLayout>
  );
}
