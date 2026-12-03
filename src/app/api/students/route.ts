import { searchDirectory } from "@/lib/directory";
import { siteUrl } from "@/lib/profile";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const { results } = await searchDirectory({
    q: sp.get("q") ?? "",
    skill: sp.get("skill") ?? "",
    subject: sp.get("subject") ?? "",
    grade: sp.get("grade") ?? "",
  });
  const base = siteUrl();
  return Response.json(
    { count: results.length, students: results.map((p) => ({ ...p, url: `${base}/students/${p.slug}` })) },
    { headers: { "access-control-allow-origin": "*" } },
  );
}
