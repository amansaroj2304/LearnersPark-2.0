import type { MetadataRoute } from "next";

/**
 * Public, indexable routes. Coming Soon examination pages are intentionally
 * excluded (they send `noindex`). Individual examination pages join the
 * sitemap as examinations become Active — extend `EXAM_SLUGS_ACTIVE` there.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.learnssb.online").replace(/\/$/, "");

const routes: { path: string; priority: number; changeFrequency: "daily" | "weekly" | "monthly" }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/written-examination", priority: 0.9, changeFrequency: "weekly" },
  { path: "/ssb", priority: 0.8, changeFrequency: "weekly" },
  { path: "/csss", priority: 0.8, changeFrequency: "weekly" },
  { path: "/opam", priority: 0.8, changeFrequency: "weekly" },
  { path: "/dossier", priority: 0.7, changeFrequency: "daily" },
  { path: "/mentorship", priority: 0.7, changeFrequency: "monthly" },
  { path: "/privacy", priority: 0.2, changeFrequency: "monthly" },
  { path: "/terms", priority: 0.2, changeFrequency: "monthly" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return routes.map((r) => ({
    url: `${SITE_URL}${r.path}`,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));
}
