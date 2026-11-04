import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

const ROUTES: { path: string; priority: number; freq: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { path: "/", priority: 1, freq: "weekly" },
  { path: "/book-a-demo", priority: 0.9, freq: "monthly" },
  { path: "/platform", priority: 0.8, freq: "monthly" },
  { path: "/platform/how-it-works", priority: 0.8, freq: "monthly" },
  { path: "/platform/integrations", priority: 0.7, freq: "monthly" },
  { path: "/platform/security", priority: 0.7, freq: "monthly" },
  { path: "/pilot", priority: 0.8, freq: "monthly" },
  { path: "/solutions", priority: 0.6, freq: "monthly" },
  { path: "/solutions/finance-operations", priority: 0.7, freq: "monthly" },
  { path: "/solutions/revenue-operations", priority: 0.6, freq: "monthly" },
  { path: "/solutions/people-operations", priority: 0.6, freq: "monthly" },
  { path: "/solutions/software-engineering", priority: 0.6, freq: "monthly" },
  { path: "/solutions/financial-services", priority: 0.6, freq: "monthly" },
  { path: "/resources", priority: 0.6, freq: "weekly" },
  { path: "/resources/cost-per-outcome", priority: 0.6, freq: "yearly" },
  { path: "/resources/two-sided-evidence", priority: 0.6, freq: "yearly" },
  { path: "/resources/eu-ai-act-agent-readiness", priority: 0.6, freq: "yearly" },
  { path: "/company", priority: 0.5, freq: "monthly" },
  { path: "/contact", priority: 0.5, freq: "yearly" },
  { path: "/legal/privacy", priority: 0.2, freq: "yearly" },
  { path: "/legal/terms", priority: 0.2, freq: "yearly" },
  { path: "/legal/cookies", priority: 0.2, freq: "yearly" },
  { path: "/legal/imprint", priority: 0.2, freq: "yearly" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date("2026-11-04");
  return ROUTES.map((r) => ({ url: `${SITE.url}${r.path === "/" ? "" : r.path}`, lastModified, changeFrequency: r.freq, priority: r.priority }));
}
