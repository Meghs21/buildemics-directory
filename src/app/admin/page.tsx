import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { setFeatured } from "@/app/actions/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin", robots: { index: false } };

export default async function AdminPage() {
  const user = await requireUser();
  if (!user.isAdmin) notFound();
  const rows = await db.profile.findMany({
    orderBy: [{ featured: "desc" }, { updatedAt: "desc" }],
    include: { user: { select: { email: true } } },
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-2xl font-bold tracking-tight">Admin · Buildemics Researchers</h1>
      <p className="mt-1 text-sm text-ink/60">
        Mark students who completed a Buildemics research programme. They get the badge and are shown first in the directory.
      </p>
      <div className="mt-6 flex flex-col gap-3">
        {rows.map((p) => (
          <form
            key={p.id}
            action={async (fd: FormData) => {
              "use server";
              await setFeatured(p.id, fd.get("featured") === "on", String(fd.get("programme") ?? ""));
            }}
            className="panel flex flex-col gap-3 !p-4 sm:flex-row sm:items-center"
          >
            <div className="min-w-0 flex-1">
              <p className="font-semibold">
                {p.name || <span className="text-ink/40">(no card yet)</span>}{" "}
                {p.published && p.consent ? (
                  <Link href={`/students/${p.slug}`} className="text-xs font-medium text-spark">public ↗</Link>
                ) : (
                  <span className="text-xs text-ink/45">not public</span>
                )}
              </p>
              <p className="truncate text-xs text-ink/55">{p.user.email}</p>
            </div>
            <input name="programme" defaultValue={p.programme} placeholder="Programme, e.g. Summer Research 2026" className="input sm:max-w-64" />
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" name="featured" defaultChecked={p.featured} className="h-4 w-4 accent-spark" />
              Researcher
            </label>
            <button className="btn-primary !py-2">Save</button>
          </form>
        ))}
      </div>
    </div>
  );
}
