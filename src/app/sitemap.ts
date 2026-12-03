import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { PUBLIC_WHERE, siteUrl } from "@/lib/profile";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const rows = await db.profile.findMany({ where: PUBLIC_WHERE, select: { slug: true, updatedAt: true, featured: true } });
  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/llms.txt`, changeFrequency: "daily", priority: 0.5 },
    ...rows.map((r) => ({
      url: `${base}/students/${r.slug}`,
      lastModified: r.updatedAt,
      changeFrequency: "weekly" as const,
      priority: r.featured ? 0.9 : 0.7,
    })),
  ];
}
