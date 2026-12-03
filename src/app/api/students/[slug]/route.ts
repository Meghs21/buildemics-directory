import { getPublicProfile } from "@/lib/directory";
import { siteUrl } from "@/lib/profile";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const p = await getPublicProfile((await params).slug);
  if (!p) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ ...p, url: `${siteUrl()}/students/${p.slug}` }, { headers: { "access-control-allow-origin": "*" } });
}
