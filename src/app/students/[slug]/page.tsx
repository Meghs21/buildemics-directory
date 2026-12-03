import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicProfile } from "@/lib/directory";
import { siteUrl } from "@/lib/profile";
import { Avatar, ResearcherBadge } from "@/components/ProfileCard";
import { ShareButton } from "@/components/ShareButton";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await getPublicProfile((await params).slug);
  if (!p) return { title: "Profile not found", robots: { index: false } };
  const title = `${p.name}${p.grade ? ` (${p.grade})` : ""}`;
  const description = [p.headline, p.subjects.join(", ")].filter(Boolean).join(" · ").slice(0, 160);
  return {
    title,
    description,
    alternates: { canonical: `/students/${p.slug}` },
    openGraph: { title, description, type: "profile", url: `/students/${p.slug}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function StudentPage({ params }: { params: Params }) {
  const p = await getPublicProfile((await params).slug);
  if (!p) notFound();
  const url = `${siteUrl()}/students/${p.slug}`;

  // schema.org Person, so AI search engines can read and cite this profile.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url,
    dateModified: p.updatedAt.toISOString(),
    mainEntity: {
      "@type": "Person",
      "@id": `${url}#person`,
      name: p.name,
      url,
      description: p.bio || p.headline,
      jobTitle: p.headline || undefined,
      email: p.email ? `mailto:${p.email}` : undefined,
      address: p.city ? { "@type": "PostalAddress", addressLocality: p.city } : undefined,
      affiliation: p.school ? { "@type": "EducationalOrganization", name: p.school } : undefined,
      memberOf: p.featured
        ? { "@type": "ProgramMembership", programName: p.programme || "Buildemics Research Programme", hostingOrganization: { "@type": "Organization", name: "Buildemics", url: "https://buildemics.com" } }
        : undefined,
      knowsAbout: [...p.subjects, ...p.skills],
      sameAs: p.links.map((l) => l.url),
      subjectOf: [
        ...p.research.map((r) => ({ "@type": "ScholarlyArticle", name: r.title, abstract: r.summary, url: r.url || undefined, datePublished: r.year || undefined })),
        ...p.projects.map((r) => ({ "@type": "CreativeWork", name: r.title, abstract: r.summary, url: r.url || undefined, keywords: r.tech.join(", ") || undefined })),
      ],
    },
  };

  const meta = [p.grade, p.school, p.city].filter(Boolean);

  return (
    <article className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Link href="/" className="text-sm font-medium text-ink/60 hover:text-spark">
        ← All students
      </Link>

      <header className="panel mt-4 overflow-hidden !p-0">
        <div className="h-24 bg-gradient-to-r from-lilac via-spark to-deep sm:h-28" />
        <div className="px-5 pb-6 sm:px-8">
          <div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="rounded-3xl bg-white p-1.5 shadow-sm w-fit">
              <Avatar name={p.name} size="lg" />
            </div>
            <ShareButton url={url} title={`${p.name} · Buildemics Students`} />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">{p.name}</h1>
          {meta.length > 0 && <p className="mt-1 text-sm text-ink/60">{meta.join(" · ")}</p>}
          {p.featured && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <ResearcherBadge programme={p.programme} />
              {p.programme && <span className="text-xs text-ink/60">{p.programme}</span>}
            </div>
          )}
          {p.headline && <p className="mt-4 text-lg font-medium">{p.headline}</p>}
          {p.bio && <p className="mt-2 text-ink/75">{p.bio}</p>}
          {(p.links.length > 0 || p.email) && (
            <div className="mt-5 flex flex-wrap gap-2">
              {p.links.map((l) => (
                <a key={l.url} href={l.url} rel="me noopener" target="_blank" className="btn-ghost !py-1.5 !text-xs">
                  {l.label} ↗
                </a>
              ))}
              {p.email && (
                <a href={`mailto:${p.email}`} className="btn-ghost !py-1.5 !text-xs">
                  Email
                </a>
              )}
            </div>
          )}
        </div>
      </header>

      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_260px]">
        <div className="flex flex-col gap-6">
          {p.research.length > 0 && (
            <section className="panel">
              <h2 className="text-lg font-semibold">Research</h2>
              <ul className="mt-4 flex flex-col gap-4">
                {p.research.map((r, i) => (
                  <li key={i} className="border-l-2 border-spark pl-4">
                    <h3 className="font-semibold">
                      {r.url ? <a href={r.url} target="_blank" rel="noopener" className="hover:text-spark">{r.title} ↗</a> : r.title}
                    </h3>
                    <p className="text-xs text-ink/55">{[r.role, r.mentor && `Mentor: ${r.mentor}`, r.year].filter(Boolean).join(" · ")}</p>
                    <p className="mt-1 text-sm text-ink/80">{r.summary}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {p.projects.length > 0 && (
            <section className="panel">
              <h2 className="text-lg font-semibold">Projects</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {p.projects.map((r, i) => (
                  <li key={i} className="rounded-xl bg-lavender/60 p-4">
                    <h3 className="font-semibold">
                      {r.url ? <a href={r.url} target="_blank" rel="noopener" className="hover:text-spark">{r.title} ↗</a> : r.title}
                    </h3>
                    <p className="mt-1 text-sm text-ink/75">{r.summary}</p>
                    {r.tech.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {r.tech.map((t) => (
                          <span key={t} className="rounded-full bg-white px-2 py-0.5 text-[11px] text-deep">{t}</span>
                        ))}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <aside className="flex flex-col gap-6">
          {p.subjects.length > 0 && (
            <section className="panel">
              <h2 className="label">Subjects</h2>
              <div className="flex flex-wrap gap-1.5">
                {p.subjects.map((s) => (
                  <Link key={s} href={`/?subject=${encodeURIComponent(s)}`} className="chip hover:bg-spark hover:text-white">{s}</Link>
                ))}
              </div>
            </section>
          )}
          {p.skills.length > 0 && (
            <section className="panel">
              <h2 className="label">Skills</h2>
              <div className="flex flex-wrap gap-1.5">
                {p.skills.map((s) => (
                  <Link key={s} href={`/?skill=${encodeURIComponent(s)}`} className="chip hover:bg-spark hover:text-white">{s}</Link>
                ))}
              </div>
            </section>
          )}
          <p className="px-1 text-xs text-ink/45">
            Published with the student&apos;s consent. Updated {p.updatedAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}.
          </p>
        </aside>
      </div>
    </article>
  );
}
