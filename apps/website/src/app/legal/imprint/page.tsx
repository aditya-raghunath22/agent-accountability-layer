import type { Metadata } from "next";
import Link from "next/link";
import { LegalLayout } from "@/components/prose";
import { COMPANY, LEGAL_UPDATED } from "@/lib/company";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Imprint (Impressum)",
  description: "Provider information for thetalayer.io under Section 5 DDG and Section 18(2) MStV: company, address, representatives, register entry and contact.",
  alternates: { canonical: "/legal/imprint" },
};

// Optional fields may be blanked or removed in company.ts once confirmed.
const company: typeof COMPANY & { phone?: string; vatId?: string } = COMPANY;
const host = SITE.url.replace(/^https?:\/\//, "");

const TOC = [
  { id: "provider", label: "Service provider" },
  { id: "contact", label: "Contact" },
  { id: "register", label: "Commercial register" },
  ...(company.vatId ? [{ id: "vat-id", label: "VAT ID" }] : []),
  { id: "responsible-for-content", label: "Responsible for content" },
  { id: "dispute-resolution", label: "Consumer dispute resolution" },
  { id: "liability", label: "Liability for content and links" },
  { id: "copyright", label: "Copyright" },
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

export default function ImprintPage() {
  return (
    <LegalLayout
      title="Imprint (Impressum)"
      updated={LEGAL_UPDATED}
      toc={TOC}
      intro={
        <>
          <DraftNotice />
          <p>
            This page contains the provider information required by German law for {host}. The German imprint requirements (Impressumspflicht) under Section 5 of
            the German Digital Services Act (Digitale-Dienste-Gesetz, DDG) and Section 18(2) of the Interstate Media Treaty (Medienstaatsvertrag, MStV) apply to
            this website, even though it&apos;s written in English.
          </p>
        </>
      }
    >
      <h2 id="provider">Service provider</h2>
      <p>Information pursuant to Section 5 DDG (Angaben gemäß § 5 DDG):</p>
      <p>
        <strong>{COMPANY.legalName}</strong>
        <br />
        Legal form: {COMPANY.legalForm}
        <br />
        {COMPANY.street}
        <br />
        {COMPANY.postalCode} {COMPANY.city}
        <br />
        {COMPANY.country}
      </p>
      <p>
        <strong>Represented by</strong> its managing director(s) (Geschäftsführung): {COMPANY.managingDirectors}
      </p>

      <h2 id="contact">Contact</h2>
      <ul>
        <li>
          Email: <Email address={COMPANY.email} />
        </li>
        {company.phone ? <li>Phone: {company.phone}</li> : null}
        <li>
          Contact form: <Link href="/contact">{host}/contact</Link>
        </li>
      </ul>

      <h2 id="register">Commercial register</h2>
      <p>
        Register court (Registergericht): {COMPANY.registerCourt}
        <br />
        Register number (Registernummer): {COMPANY.registerNumber}
      </p>

      {company.vatId ? (
        <>
          <h2 id="vat-id">VAT ID</h2>
          <p>VAT identification number pursuant to Section 27a of the German VAT Act (Umsatzsteuer-Identifikationsnummer gemäß § 27a UStG): {company.vatId}</p>
        </>
      ) : null}

      <h2 id="responsible-for-content">Responsible for content</h2>
      <p>Responsible for editorial content pursuant to Section 18(2) MStV (Verantwortlich nach § 18 Abs. 2 MStV):</p>
      <p>{COMPANY.contentResponsible}</p>

      <h2 id="dispute-resolution">Consumer dispute resolution</h2>
      <p>
        Our website and services are aimed at business customers. We are neither willing nor obliged to participate in dispute resolution proceedings before a
        consumer arbitration board (Verbraucherschlichtungsstelle).
      </p>

      <h2 id="liability">Liability for content and links</h2>
      <p>
        We create the content of this website with care, but we can&apos;t guarantee that it is complete, accurate or up to date. As a service provider, we are
        responsible for our own content on these pages under general law. We aren&apos;t obliged to monitor third-party information that we transmit or store, or to
        investigate circumstances that indicate illegal activity. Our obligations to remove or block information under general law remain unaffected; liability in
        this respect only arises once we become aware of a specific infringement, and we&apos;ll then remove the content promptly.
      </p>
      <p>
        Our website contains links to external websites whose content we don&apos;t control, so we can&apos;t accept responsibility for it. The provider or operator
        of a linked page is always responsible for its content. We checked linked pages for possible legal violations when we added the links and found none.
        Permanently monitoring linked pages isn&apos;t reasonable without concrete indications of an infringement; if we become aware of one, we&apos;ll remove the
        link promptly.
      </p>

      <h2 id="copyright">Copyright</h2>
      <p>
        The content and works on this website created by {COMPANY.legalName} are subject to German copyright law. Reproduction, editing, distribution or any other
        use beyond the limits of copyright law requires our prior written consent, except as permitted in our <Link href="/legal/terms">terms of use</Link>. Where
        content on this website wasn&apos;t created by us, the copyrights of third parties are respected and such content is identified as such. If you notice a
        copyright infringement, please let us know and we&apos;ll remove the content promptly.
      </p>
    </LegalLayout>
  );
}
