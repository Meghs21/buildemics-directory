import Link from "next/link";
import { initials, type PublicProfile } from "@/lib/profile";

export function Avatar({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  const cls = size === "lg" ? "h-20 w-20 text-2xl" : "h-12 w-12 text-base";
  return (
    <div className={`${cls} grid shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-lilac to-deep font-bold text-white`} aria-hidden>
      {initials(name)}
    </div>
  );
}

export function ResearcherBadge({ programme }: { programme?: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full bg-spark px-2.5 py-1 text-[11px] font-semibold text-white"
      title={programme ? `Completed: ${programme}` : "Completed a Buildemics research programme"}
    >
      <svg viewBox="0 0 20 20" className="h-3 w-3" fill="currentColor" aria-hidden>
        <path d="M10 1.5l2.4 4.9 5.4.8-3.9 3.8.9 5.4L10 13.9l-4.8 2.5.9-5.4L2.2 7.2l5.4-.8z" />
      </svg>
      Buildemics Researcher
    </span>
  );
}

export function ProfileCard({ p }: { p: PublicProfile }) {
  const meta = [p.grade, p.school, p.city].filter(Boolean).join(" · ");
  const highlight = p.research[0] ?? p.projects[0];
  return (
    <Link
      href={`/students/${p.slug}`}
      className={`group flex h-full flex-col rounded-2xl border bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-[0_12px_32px_-12px_rgba(92,31,208,0.35)] ${
        p.featured ? "border-spark/40 ring-1 ring-spark/15" : "border-ink/8 hover:border-spark/40"
      }`}
    >
      <div className="flex items-start gap-3.5">
        <Avatar name={p.name} />
        <div className="min-w-0">
          <h3 className="truncate font-semibold group-hover:text-spark">{p.name}</h3>
          {meta && <p className="truncate text-xs text-ink/55">{meta}</p>}
        </div>
      </div>
      {p.featured && (
        <div className="mt-3">
          <ResearcherBadge programme={p.programme} />
        </div>
      )}
      <p className="mt-3 line-clamp-2 text-sm text-ink/80">{p.headline}</p>
      {highlight && (
        <div className="mt-3 rounded-xl bg-lavender/70 px-3 py-2 text-xs">
          <span className="font-semibold text-deep">{p.research[0] ? "Research" : "Project"}: </span>
          <span className="text-ink/75">{highlight.title}</span>
        </div>
      )}
      <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
        {p.skills.slice(0, 4).map((s) => (
          <span key={s} className="chip">{s}</span>
        ))}
        {p.skills.length > 4 && <span className="chip !bg-chalk !text-ink/60">+{p.skills.length - 4}</span>}
      </div>
    </Link>
  );
}
