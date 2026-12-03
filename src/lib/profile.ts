import { z } from "zod";

export const ResearchItem = z.object({
  title: z.string().default(""),
  summary: z.string().default(""),
  role: z.string().optional().default(""),
  mentor: z.string().optional().default(""),
  year: z.string().optional().default(""),
  url: z.string().optional().default(""),
});

export const ProjectItem = z.object({
  title: z.string().default(""),
  summary: z.string().default(""),
  tech: z.array(z.string()).default([]),
  url: z.string().optional().default(""),
});

export const LinkItem = z.object({
  label: z.string().default(""),
  url: z.string().default(""),
});

/** The structured card the LLM produces and the student edits. */
export const CardSchema = z.object({
  name: z.string().default(""),
  school: z.string().default(""),
  grade: z.string().default(""),
  city: z.string().default(""),
  headline: z.string().default(""),
  bio: z.string().default(""),
  skills: z.array(z.string()).default([]),
  subjects: z.array(z.string()).default([]),
  research: z.array(ResearchItem).default([]),
  projects: z.array(ProjectItem).default([]),
  links: z.array(LinkItem).default([]),
  contactEmail: z.string().default(""),
});

export type Card = z.infer<typeof CardSchema>;
export type Research = z.infer<typeof ResearchItem>;
export type Project = z.infer<typeof ProjectItem>;
export type Link = z.infer<typeof LinkItem>;

export function siteUrl() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  // On Vercel, a leftover localhost value from a copied .env must not leak into sitemaps/JSON-LD.
  const raw =
    configured && !(vercel && configured.includes("localhost"))
      ? configured
      : vercel
        ? `https://${vercel}`
        : "http://localhost:3000";
  return raw.replace(/\/$/, "");
}

export function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "student"
  );
}

export function cleanUrl(u: string) {
  const t = u.trim();
  if (!t) return "";
  if (/^https?:\/\//i.test(t)) return t;
  if (/^[\w.-]+\.[a-z]{2,}/i.test(t)) return `https://${t}`;
  return "";
}

export function asArray<T>(v: unknown, schema: z.ZodType<T>): T[] {
  const r = z.array(schema).safeParse(v);
  return r.success ? r.data : [];
}

type PublicSource = {
  slug: string;
  name: string;
  school: string;
  grade: string;
  city: string;
  headline: string;
  bio: string;
  skills: string[];
  subjects: string[];
  research: unknown;
  projects: unknown;
  links: unknown;
  contactEmail: string;
  hideSchool: boolean;
  hideEmail: boolean;
  hideCity: boolean;
  featured: boolean;
  programme: string;
  updatedAt: Date;
};

/** Applies the student's privacy settings. Only this shape is ever sent to public pages. */
export function toPublic(p: PublicSource) {
  return {
    slug: p.slug,
    name: p.name,
    school: p.hideSchool ? "" : p.school,
    grade: p.grade,
    city: p.hideCity ? "" : p.city,
    headline: p.headline,
    bio: p.bio,
    skills: p.skills,
    subjects: p.subjects,
    research: asArray(p.research, ResearchItem),
    projects: asArray(p.projects, ProjectItem),
    links: asArray(p.links, LinkItem).filter((l) => cleanUrl(l.url)),
    email: p.hideEmail ? "" : p.contactEmail,
    featured: p.featured,
    programme: p.programme,
    updatedAt: p.updatedAt,
  };
}

export type PublicProfile = ReturnType<typeof toPublic>;

/** Only published + consented profiles are public. */
export const PUBLIC_WHERE = { published: true, consent: true } as const;

export function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join("") || "?"
  );
}

/** Text used for embeddings and llms-full.txt. */
export function profileToText(p: PublicProfile) {
  const lines = [
    `${p.name}${p.grade ? `, ${p.grade}` : ""}${p.school ? `, ${p.school}` : ""}${p.city ? ` (${p.city})` : ""}`,
    p.headline,
    p.bio,
    p.subjects.length ? `Subjects: ${p.subjects.join(", ")}` : "",
    p.skills.length ? `Skills: ${p.skills.join(", ")}` : "",
    ...p.research.map((r) => `Research: ${r.title}. ${r.summary}`),
    ...p.projects.map((r) => `Project: ${r.title}. ${r.summary}${r.tech.length ? ` (${r.tech.join(", ")})` : ""}`),
    p.featured ? `Buildemics Researcher${p.programme ? ` (${p.programme})` : ""}` : "",
  ];
  return lines.filter(Boolean).join("\n");
}
