import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { LegalLayout } from "@/components/prose";
import { COMPANY, LEGAL_UPDATED } from "@/lib/company";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Cookie policy",
  description:
    "ThetaLayer doesn't use advertising or tracking cookies. Our analytics is cookieless, and only strictly necessary storage is ever used — so there's no cookie banner.",
  alternates: { canonical: "/legal/cookies" },
};

const host = SITE.url.replace(/^https?:\/\//, "");

const TOC = [
  { id: "summary", label: "The short version" },
  { id: "what-are-cookies", label: "What cookies are" },
  { id: "our-approach", label: "How we approach cookies" },
  { id: "analytics", label: "Analytics without cookies" },
  { id: "cookies-in-use", label: "Cookies currently in use" },
  { id: "legal-basis", label: "Legal basis" },
  { id: "managing-cookies", label: "Managing cookies" },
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

function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table>{children}</table>
    </div>
  );
}

export default function CookiesPage() {
  return (
    <LegalLayout
      title="Cookie policy"
      updated={LEGAL_UPDATED}
      toc={TOC}
      intro={
        <>
          <DraftNotice />
          <p>
            This policy explains which cookies and similar technologies are used on {host}. The short answer: we don&apos;t use cookies for analytics, advertising
            or tracking, which is why you won&apos;t see a cookie banner.
          </p>
        </>
      }
    >
      <h2 id="summary">The short version</h2>
      <ul>
        <li>No advertising, tracking or social media cookies.</li>
        <li>No cookies for analytics — our analytics tool, Vercel Web Analytics, is cookieless.</li>
        <li>At the time of writing, ThetaLayer sets no cookies at all on this site.</li>
        <li>If we ever want to use cookies that require consent, we&apos;ll ask you first.</li>
      </ul>

      <h2 id="what-are-cookies">What cookies are</h2>
      <p>
        Cookies are small text files that a website stores in your browser. Similar technologies — such as local storage, session storage, tracking pixels and
        device fingerprinting — store or read information on your device in comparable ways. In this policy, &ldquo;cookies&rdquo; covers all of them.
      </p>
      <p>
        First-party cookies are set by the site you&apos;re visiting; third-party cookies are set by other domains, often for advertising. Session cookies are
        deleted when you close your browser; persistent cookies remain until they expire or you delete them.
      </p>

      <h2 id="our-approach">How we approach cookies</h2>
      <p>Cookies generally fall into four categories. We&apos;ve decided upfront which ones we&apos;re willing to use:</p>
      <Table>
        <thead>
          <tr>
            <th>Category</th>
            <th>What it&apos;s for</th>
            <th>Do we use it?</th>
            <th>Consent needed?</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Strictly necessary</td>
            <td>Security, load balancing, keeping a session signed in</td>
            <td>Only when technically required (see below)</td>
            <td>No</td>
          </tr>
          <tr>
            <td>Preferences</td>
            <td>Remembering settings such as language</td>
            <td>No</td>
            <td>Yes</td>
          </tr>
          <tr>
            <td>Analytics</td>
            <td>Measuring how visitors use the site</td>
            <td>No — our analytics is cookieless</td>
            <td>Yes</td>
          </tr>
          <tr>
            <td>Marketing</td>
            <td>Advertising, retargeting, cross-site tracking</td>
            <td>No</td>
            <td>Yes</td>
          </tr>
        </tbody>
      </Table>
      <p>
        We would only add cookies from the last three categories after asking for your consent, and you could refuse or change your mind at any time.
      </p>

      <h2 id="analytics">Analytics without cookies</h2>
      <p>
        We use Vercel Web Analytics to count page views and see, in aggregate, how visitors find and use our site. It doesn&apos;t set cookies, doesn&apos;t store
        an identifier on your device to recognize you, and doesn&apos;t track you across other websites. Visitors are counted using a hash calculated from the
        incoming request, which is discarded after 24 hours. Your IP address and user agent aren&apos;t stored, and we see only aggregated statistics. More detail
        is in our <Link href="/legal/privacy#data-we-collect">privacy policy</Link>.
      </p>

      <h2 id="cookies-in-use">Cookies currently in use</h2>
      <p>At the time of writing, ThetaLayer doesn&apos;t set any cookies on this site.</p>
      <Table>
        <thead>
          <tr>
            <th>Cookie</th>
            <th>Set by</th>
            <th>Purpose</th>
            <th>Duration</th>
            <th>Category</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>None currently</td>
            <td>ThetaLayer</td>
            <td>—</td>
            <td>—</td>
            <td>—</td>
          </tr>
          <tr>
            <td>Security challenge cookie (exceptional cases only)</td>
            <td>Vercel, our hosting provider</td>
            <td>
              If Vercel&apos;s firewall suspects automated or malicious traffic, it may show a browser check and set a cookie confirming that your browser passed
              it, so you aren&apos;t checked again on every page.
            </td>
            <td>Short-lived</td>
            <td>Strictly necessary</td>
          </tr>
        </tbody>
      </Table>
      <p>
        Our forms don&apos;t set cookies, and our staff-only pages use your browser&apos;s built-in sign-in prompt rather than a cookie. We&apos;ll update this table
        before we introduce any new cookie.
      </p>

      <h2 id="legal-basis">Legal basis</h2>
      <ul>
        <li>
          <strong>Germany and the EU:</strong> under Section 25(2) No. 2 of the German Telecommunications Digital Services Data Protection Act (TDDDG — called
          the TTDSG until it was renamed in 2024), storing or accessing information on your device doesn&apos;t require consent where it&apos;s strictly necessary to
          provide a service you&apos;ve explicitly requested. This implements Article 5(3) of the EU ePrivacy Directive, which provides the same exemption across the
          EU.
        </li>
        <li>
          <strong>United Kingdom:</strong> the Privacy and Electronic Communications Regulations (PECR) exempt strictly necessary storage from the consent
          requirement in the same way.
        </li>
        <li>
          <strong>Personal data:</strong> where a strictly necessary cookie involves personal data, it&apos;s processed based on the legitimate interest in providing
          a secure, working website (Art. 6(1)(f) GDPR).
        </li>
        <li>
          <strong>Anything else:</strong> any cookie outside the strictly necessary category would only be used with your consent (Section 25(1) TDDDG, Art.
          6(1)(a) GDPR).
        </li>
      </ul>

      <h2 id="managing-cookies">Managing cookies</h2>
      <p>You can control cookies in your browser&apos;s settings, usually under Privacy or Security. Most browsers let you:</p>
      <ul>
        <li>see which cookies are stored and delete them;</li>
        <li>block third-party cookies, or all cookies;</li>
        <li>clear cookies automatically when you close the browser;</li>
        <li>browse in a private window that discards cookies when you close it.</li>
      </ul>
      <p>
        Your browser&apos;s help pages explain the exact steps. Our site works if you block all cookies; in the rare case that a security check appears, your
        browser needs to accept its cookie to pass it. Blocking our analytics script with a content blocker doesn&apos;t affect how the site works.
      </p>

      <h2 id="changes">Changes to this policy</h2>
      <p>
        If we change how we use cookies — in particular, before introducing any cookie that requires consent — we&apos;ll update this policy and the table above,
        and ask for your consent where required. The &ldquo;Last updated&rdquo; date at the top shows the current version.
      </p>

      <h2 id="contact">Contact</h2>
      <p>
        Questions about cookies or privacy? Email <Email address={COMPANY.privacyEmail} />. Our <Link href="/legal/privacy">privacy policy</Link> explains how we
        handle personal data in general.
      </p>
    </LegalLayout>
  );
}
