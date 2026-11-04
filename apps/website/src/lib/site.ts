export const SITE = {
  name: "ThetaLayer",
  url: "https://thetalayer.io",
  tagline: "The accountability plane for AI agents",
  description:
    "ThetaLayer gives every AI agent in your enterprise a mandate, a ledger and a scorecard — across every vendor and system of record — so you can see what each agent did, what it cost, and whether it was worth it.",
  location: "Berlin",
};

export type NavLink = { href: string; label: string; description?: string };
export type NavGroup = {
  label: string;
  href?: string;
  columns?: { heading: string; links: NavLink[] }[];
  feature?: { eyebrow: string; title: string; body: string; href: string; cta: string };
};

export const NAV: NavGroup[] = [
  {
    label: "Platform",
    columns: [
      {
        heading: "Platform",
        links: [
          { href: "/platform", label: "Why ThetaLayer", description: "One plane for every agent, vendor and system of record" },
          { href: "/platform/how-it-works", label: "How it works", description: "Collector, control plane and two-sided evidence" },
          { href: "/platform/integrations", label: "Integrations", description: "What we read from, and what we sit alongside" },
          { href: "/platform/security", label: "Security & trust", description: "Read-only, minimized data, EU-hosted" },
        ],
      },
    ],
    feature: {
      eyebrow: "See it live",
      title: "Your agents, reconstructed end to end",
      body: "A 30-minute walkthrough of mandates, the evidence ledger and scorecards on a real workflow.",
      href: "/book-a-demo",
      cta: "Book a Demo",
    },
  },
  {
    label: "Solutions",
    columns: [
      {
        heading: "By function",
        links: [
          { href: "/solutions/finance-operations", label: "Finance operations", description: "Invoice, payment and vendor-master agents" },
          { href: "/solutions/revenue-operations", label: "Revenue & customer ops", description: "CRM, sales and service agents" },
          { href: "/solutions/people-operations", label: "People operations", description: "Onboarding, HRIS and payroll agents" },
          { href: "/solutions/software-engineering", label: "Software engineering", description: "Coding agents and cost per merged change" },
        ],
      },
      {
        heading: "By industry",
        links: [{ href: "/solutions/financial-services", label: "Financial services", description: "DORA, EU AI Act and audit-ready evidence" }],
      },
    ],
    feature: {
      eyebrow: "The pilot",
      title: "Six weeks, read-only, success criteria agreed up front",
      body: "Start with one workflow. Decide on measured cost per outcome.",
      href: "/pilot",
      cta: "See the pilot",
    },
  },
  { label: "Pilot", href: "/pilot" },
  {
    label: "Resources",
    columns: [
      {
        heading: "Learn",
        links: [
          { href: "/resources", label: "Insights", description: "Thinking on agent accountability and AI value" },
          { href: "/resources/cost-per-outcome", label: "Cost per outcome", description: "The metric that turns agent spend into a decision" },
          { href: "/resources/two-sided-evidence", label: "Two-sided evidence", description: "Why agent logs alone can't be trusted" },
          { href: "/resources/eu-ai-act-agent-readiness", label: "EU AI Act readiness", description: "Logging and oversight duties for agent owners" },
        ],
      },
    ],
  },
  {
    label: "Company",
    columns: [
      {
        heading: "Company",
        links: [
          { href: "/company", label: "About ThetaLayer", description: "Why we're building the accountability plane" },
          { href: "/contact", label: "Contact", description: "Partnerships, press and everything else" },
        ],
      },
    ],
  },
];

export const FOOTER: { heading: string; links: NavLink[] }[] = [
  {
    heading: "Platform",
    links: [
      { href: "/platform", label: "Why ThetaLayer" },
      { href: "/platform/how-it-works", label: "How it works" },
      { href: "/platform/integrations", label: "Integrations" },
      { href: "/platform/security", label: "Security & trust" },
      { href: "/pilot", label: "The pilot" },
    ],
  },
  {
    heading: "Solutions",
    links: [
      { href: "/solutions/finance-operations", label: "Finance operations" },
      { href: "/solutions/revenue-operations", label: "Revenue & customer ops" },
      { href: "/solutions/people-operations", label: "People operations" },
      { href: "/solutions/software-engineering", label: "Software engineering" },
      { href: "/solutions/financial-services", label: "Financial services" },
    ],
  },
  {
    heading: "Resources",
    links: [
      { href: "/resources", label: "Insights" },
      { href: "/resources/cost-per-outcome", label: "Cost per outcome" },
      { href: "/resources/two-sided-evidence", label: "Two-sided evidence" },
      { href: "/resources/eu-ai-act-agent-readiness", label: "EU AI Act readiness" },
    ],
  },
  {
    heading: "Company",
    links: [
      { href: "/company", label: "About" },
      { href: "/contact", label: "Contact" },
      { href: "/book-a-demo", label: "Book a Demo" },
    ],
  },
];

export const LEGAL_LINKS: NavLink[] = [
  { href: "/legal/privacy", label: "Privacy policy" },
  { href: "/legal/terms", label: "Terms of use" },
  { href: "/legal/cookies", label: "Cookies" },
  { href: "/legal/imprint", label: "Imprint" },
];
