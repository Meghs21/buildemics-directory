import { allPublic } from "@/lib/directory";
import { siteUrl } from "@/lib/profile";

export const dynamic = "force-dynamic";

export async function GET() {
  const base = siteUrl();
  const rows = (await allPublic()).map((r) => r.pub).sort((a, b) => Number(b.featured) - Number(a.featured));
  const sections = rows.map((p) => {
    const out = [
      `## ${p.name}`,
      `URL: ${base}/students/${p.slug}`,
      [p.grade, p.school, p.city].filter(Boolean).join(" · "),
      p.featured ? `Buildemics Researcher${p.programme ? ` — ${p.programme}` : ""}` : "",
      "",
      p.headline,
      p.bio,
      p.subjects.length ? `\nSubjects: ${p.subjects.join(", ")}` : "",
      p.skills.length ? `Skills: ${p.skills.join(", ")}` : "",
    ];
    if (p.research.length) {
      out.push("", "### Research");
      for (const r of p.research) out.push(`- **${r.title}**${r.year ? ` (${r.year})` : ""}${r.mentor ? `, mentor: ${r.mentor}` : ""}: ${r.summary}${r.url ? ` ${r.url}` : ""}`);
    }
    if (p.projects.length) {
      out.push("", "### Projects");
      for (const r of p.projects) out.push(`- **${r.title}**: ${r.summary}${r.tech.length ? ` [${r.tech.join(", ")}]` : ""}${r.url ? ` ${r.url}` : ""}`);
    }
    if (p.links.length) out.push("", `Links: ${p.links.map((l) => `${l.label} ${l.url}`).join(" · ")}`);
    return out.filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n");
  });
  const body = `# Buildemics Student Directory — full profiles\n\n> ${rows.length} consenting students. Source: ${base}\n\n${sections.join("\n\n---\n\n")}\n`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=300" } });
}
