import Link from "next/link";
import { searchDirectory } from "@/lib/directory";
import { ProfileCard } from "@/components/ProfileCard";
import { siteUrl } from "@/lib/profile";

export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function DirectoryPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const f = { q: one(sp.q), skill: one(sp.skill), subject: one(sp.subject), grade: one(sp.grade) };
  const { results, facets, semantic, total } = await searchDirectory(f);
  const filtering = !!(f.q || f.skill || f.subject || f.grade);

  const href = (patch: Partial<typeof f>) => {
    const next = { ...f, ...patch };
    const qs = new URLSearchParams(Object.entries(next).filter(([, v]) => v) as [string, string][]);
    return qs.size ? `/?${qs}` : "/";
  };

  // Directory-level structured data: an ItemList of Person entries for AI search engines.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Buildemics Student Directory",
    url: siteUrl(),
    about: "School students doing research and projects with PhD mentors through Buildemics",
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: results.length,
      itemListElement: results.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `${siteUrl()}/students/${p.slug}`,
        name: p.name,
      })),
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <section className="bg-gradient-to-br from-deep via-[#3d1db8] to-spark text-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <p className="text-sm font-semibold tracking-wide text-lilac uppercase">Student directory</p>
          <h1 className="mt-2 max-w-2xl text-3xl font-bold tracking-tight sm:text-5xl">
            Meet students doing real research.
          </h1>
          <p className="mt-4 max-w-xl text-white/80">
            School students who research and build with PhD mentors through Buildemics. Search by skill, subject, grade or project.
          </p>
          <form action="/" className="mt-8 flex max-w-2xl gap-2 rounded-full bg-white p-1.5 shadow-xl">
            {f.skill && <input type="hidden" name="skill" value={f.skill} />}
            {f.subject && <input type="hidden" name="subject" value={f.subject} />}
            {f.grade && <input type="hidden" name="grade" value={f.grade} />}
            <input
              name="q"
              defaultValue={f.q}
              placeholder='Try "students who did climate research"'
              aria-label="Search students"
              className="min-w-0 flex-1 rounded-full bg-transparent px-4 text-sm text-ink outline-none placeholder:text-ink/40"
            />
            <button className="btn-primary">Search</button>
          </form>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-3">
          <FacetRow label="Subject" values={facets.subjects} active={f.subject} make={(v) => href({ subject: v === f.subject ? "" : v })} />
          <FacetRow label="Grade" values={facets.grades} active={f.grade} make={(v) => href({ grade: v === f.grade ? "" : v })} />
          <FacetRow label="Skill" values={facets.skills.slice(0, 14)} active={f.skill} make={(v) => href({ skill: v === f.skill ? "" : v })} />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-sm text-ink/60">
          <p>
            {filtering ? `${results.length} of ${total} students` : `${total} students`}
            {f.q && semantic && <span className="ml-2 chip">AI semantic search</span>}
          </p>
          {filtering && (
            <Link href="/" className="font-medium text-spark hover:underline">
              Clear filters
            </Link>
          )}
        </div>

        {results.length ? (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((p) => (
              <li key={p.slug}>
                <ProfileCard p={p} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="panel mt-4 text-center text-sm text-ink/60">
            No students match yet. <Link href="/" className="font-medium text-spark">See everyone</Link>
          </div>
        )}
      </div>
    </>
  );
}

function FacetRow({ label, values, active, make }: { label: string; values: string[]; active: string; make: (v: string) => string }) {
  if (!values.length) return null;
  return (
    <div className="flex items-start gap-3">
      <span className="w-16 shrink-0 pt-1.5 text-xs font-semibold tracking-wide text-ink/50 uppercase">{label}</span>
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible">
        {values.map((v) => {
          const on = active.toLowerCase() === v.toLowerCase();
          return (
            <Link
              key={v}
              href={make(v)}
              scroll={false}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition ${
                on ? "border-spark bg-spark text-white" : "border-ink/12 bg-white text-ink/75 hover:border-spark hover:text-spark"
              }`}
            >
              {v}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
