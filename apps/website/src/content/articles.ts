import type { Metadata } from "next";
import type { Accent } from "@/components/ui";
import { SITE } from "@/lib/site";

export type TopicId = "metrics" | "evidence" | "regulation";

export type Topic = {
  id: TopicId;
  label: string;
  accent: Accent;
  description: string;
};

export const TOPICS: Topic[] = [
  {
    id: "metrics",
    label: "Metrics",
    accent: "scorecard",
    description: "Cost per outcome, straight-through and takeover rates, and how to compare agents fairly.",
  },
  {
    id: "evidence",
    label: "Evidence",
    accent: "ledger",
    description: "Reconciling what agents claim with what systems of record actually show.",
  },
  {
    id: "regulation",
    label: "Regulation",
    accent: "mandate",
    description: "The EU AI Act, DORA and what agent owners need to be able to show.",
  },
];

export type ArticleSlug = "cost-per-outcome" | "two-sided-evidence" | "eu-ai-act-agent-readiness";

export type Article = {
  slug: ArticleSlug;
  href: `/resources/${ArticleSlug}`;
  eyebrow: string;
  topic: TopicId;
  title: string;
  /** Short label for navigation and topic lists. */
  shortTitle: string;
  /** Standfirst shown under the title and on cards. */
  dek: string;
  /** Meta description for search and social. */
  description: string;
  date: string;
  publishedTime: string;
  readingTime: string;
  tags: string[];
};

export const ARTICLES: Article[] = [
  {
    slug: "cost-per-outcome",
    href: "/resources/cost-per-outcome",
    eyebrow: "Metrics",
    topic: "metrics",
    title: "Cost per outcome: the metric that turns agent spend into a decision",
    shortTitle: "Cost per outcome",
    dek: "Token bills and seat counts tell you what agents consumed. Cost per completed workflow tells you what they produced — and whether to scale, reroute or retire them.",
    description:
      "How to define cost per completed workflow for AI agents, which companion metrics to read beside it, the pitfalls to avoid, and a checklist for quarterly agent reviews.",
    date: "November 4, 2026",
    publishedTime: "2026-11-04T00:00:00.000Z",
    readingTime: "6 min read",
    tags: ["Cost per outcome", "Scorecards", "Agent routing", "Quarterly review"],
  },
  {
    slug: "two-sided-evidence",
    href: "/resources/two-sided-evidence",
    eyebrow: "Evidence",
    topic: "evidence",
    title: "Two-sided evidence: why an agent’s log is a claim, not a record",
    shortTitle: "Two-sided evidence",
    dek: "Agent runtimes record what an agent attempted. Systems of record record what changed. Accountability starts when you reconcile the two.",
    description:
      "Why agent runtime logs can’t serve as an audit trail on their own, the four ways they disagree with systems of record, how evidence linking works, and practical steps to close the gap.",
    date: "November 4, 2026",
    publishedTime: "2026-11-04T00:00:00.000Z",
    readingTime: "6 min read",
    tags: ["Two-sided evidence", "Audit trail", "Agent identity", "Reconciliation"],
  },
  {
    slug: "eu-ai-act-agent-readiness",
    href: "/resources/eu-ai-act-agent-readiness",
    eyebrow: "Regulation",
    topic: "regulation",
    title: "EU AI Act and DORA: what agent owners should have in place by December 2027",
    shortTitle: "EU AI Act and DORA readiness",
    dek: "Most enterprise agents won’t be high-risk under the AI Act, but some will — and for EU financial entities, DORA already applies. Here’s what to put in place now.",
    description:
      "Where AI agents fit under the EU AI Act and DORA: high-risk use cases, logging and human oversight duties, deployer obligations, ICT risk, and a practical readiness checklist.",
    date: "November 4, 2026",
    publishedTime: "2026-11-04T00:00:00.000Z",
    readingTime: "6 min read",
    tags: ["EU AI Act", "DORA", "Human oversight", "Record-keeping"],
  },
];

export const FEATURED_SLUG: ArticleSlug = "cost-per-outcome";

/** Page-level `openGraph` replaces the root segment's, so the site OG image (app/opengraph-image.tsx) is referenced explicitly. */
export const OG_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: `${SITE.name} — the accountability plane for AI agents` };

export function getArticle(slug: ArticleSlug): Article {
  const article = ARTICLES.find((a) => a.slug === slug);
  if (!article) throw new Error(`Unknown article: ${slug}`);
  return article;
}

export function getTopic(id: TopicId): Topic {
  const topic = TOPICS.find((t) => t.id === id);
  if (!topic) throw new Error(`Unknown topic: ${id}`);
  return topic;
}

export function articleMetadata(article: Article): Metadata {
  return {
    title: article.title,
    description: article.description,
    keywords: article.tags,
    alternates: { canonical: article.href },
    openGraph: {
      type: "article",
      url: article.href,
      siteName: SITE.name,
      locale: "en_US",
      title: article.title,
      description: article.description,
      publishedTime: article.publishedTime,
      section: getTopic(article.topic).label,
      tags: article.tags,
      images: [OG_IMAGE],
    },
    twitter: { card: "summary_large_image", title: article.title, description: article.description, images: [OG_IMAGE] },
  };
}

export function articleJsonLd(article: Article) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.description,
    datePublished: article.publishedTime,
    mainEntityOfPage: `${SITE.url}${article.href}`,
    articleSection: getTopic(article.topic).label,
    keywords: article.tags.join(", "),
    author: { "@type": "Organization", name: SITE.name, url: SITE.url },
    publisher: { "@type": "Organization", name: SITE.name, url: SITE.url, logo: { "@type": "ImageObject", url: `${SITE.url}/icon.svg` } },
  };
}
