import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/profile";

export default function robots(): MetadataRoute.Robots {
  return {
    // AI crawlers (GPTBot, PerplexityBot, Google-Extended, ClaudeBot…) are explicitly welcome on public pages.
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/profile", "/admin", "/login", "/signup"] },
      ...["GPTBot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Google-Extended", "ClaudeBot", "Claude-SearchBot"].map((ua) => ({
        userAgent: ua,
        allow: ["/", "/students/", "/llms.txt", "/llms-full.txt", "/api/students"],
        disallow: ["/profile", "/admin"],
      })),
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
