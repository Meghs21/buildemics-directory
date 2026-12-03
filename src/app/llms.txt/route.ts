import { allPublic } from "@/lib/directory";
import { siteUrl } from "@/lib/profile";

export const dynamic = "force-dynamic";

// https://llmstxt.org — a Markdown index of the site for LLMs.
export async function GET() {
  const base = siteUrl();
  const rows = (await allPublic()).map((r) => r.pub).sort((a, b) => Number(b.featured) - Number(a.featured));
  const line = (p: (typeof rows)[number]) =>
    `- [${p.name}](${base}/students/${p.slug}): ${[p.headline, p.grade, p.school].filter(Boolean).join(" · ")}`;
  const featured = rows.filter((p) => p.featured);
  const others = rows.filter((p) => !p.featured);

  const body = `# Buildemics Student Directory

> Public directory of school students who do real research and projects, many with PhD mentors through Buildemics (https://buildemics.com). Every profile is published with the student's explicit consent. Each profile page has schema.org Person JSON-LD.

- Full text of every profile: ${base}/llms-full.txt
- JSON API: ${base}/api/students (one student: ${base}/api/students/{slug})
- Sitemap: ${base}/sitemap.xml
- Search: ${base}/?q={query}&subject={subject}&grade={grade}&skill={skill}

## Buildemics Researchers
Students who completed a Buildemics research programme.

${featured.map(line).join("\n") || "- (none yet)"}

## Students

${others.map(line).join("\n") || "- (none yet)"}
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=300" } });
}
