import "server-only";
import { db } from "./db";
import { cosine, embed } from "./ai";
import { PUBLIC_WHERE, type PublicProfile, profileToText, toPublic } from "./profile";

export type Filters = { q?: string; skill?: string; subject?: string; grade?: string };

export async function allPublic() {
  const rows = await db.profile.findMany({ where: PUBLIC_WHERE, orderBy: { updatedAt: "desc" } });
  return rows.map((r) => ({ pub: toPublic(r), embedding: r.embedding }));
}

const norm = (s: string) => s.toLowerCase().trim();

// Words too generic in a student-research directory to count as a keyword match.
const STOPWORDS = new Set(
  "a an and are by did do does for from has have in into is of on or the to who with which that this those students student kids people someone anyone working worked work doing done research researched project projects interested about show find me".split(" "),
);

/**
 * Directory search. Featured (Buildemics Researcher) students always rank first,
 * then results are ordered by relevance: keyword hits plus, when a query is given,
 * semantic similarity from Gemini embeddings ("students who did climate research").
 */
export async function searchDirectory(f: Filters) {
  const rows = await allPublic();
  const q = norm(f.q ?? "");

  const facets = {
    skills: topValues(rows.map((r) => r.pub.skills)),
    subjects: topValues(rows.map((r) => r.pub.subjects)),
    grades: topValues(rows.map((r) => (r.pub.grade ? [r.pub.grade] : []))).sort((a, b) => gradeNum(a) - gradeNum(b)),
  };

  const filtered = rows.filter(({ pub }) => {
    if (f.skill && !pub.skills.some((s) => norm(s) === norm(f.skill!))) return false;
    if (f.subject && !pub.subjects.some((s) => norm(s) === norm(f.subject!))) return false;
    if (f.grade && norm(pub.grade) !== norm(f.grade)) return false;
    return true;
  });

  let semantic = false;
  let scored: Array<{ pub: PublicProfile; score: number }>;
  if (q) {
    const qv = await embed(q, "query");
    semantic = !!qv;
    const terms = q.split(/[^a-z0-9+#.]+/).filter((t) => t.length > 1 && !STOPWORDS.has(t));
    const rowsScored = filtered.map(({ pub, embedding }) => {
      const text = norm(profileToText(pub));
      const kw = terms.length ? terms.filter((t) => text.includes(t)).length / terms.length : 0;
      const sem = qv && embedding.length ? cosine(qv, embedding) : 0;
      return { pub, score: kw * 0.6 + sem, kw, sem };
    });
    // Embedding similarities are relative: keep results close to the best match,
    // plus anything that matches the meaningful query words directly.
    const best = Math.max(0, ...rowsScored.map((r) => r.sem));
    scored = rowsScored
      .filter((r) => r.kw > 0 || (r.sem >= 0.6 && r.sem >= best - 0.04))
      .map(({ pub, score }) => ({ pub, score }));
  } else {
    scored = filtered.map(({ pub }) => ({ pub, score: 0 }));
  }

  scored.sort((a, b) => Number(b.pub.featured) - Number(a.pub.featured) || b.score - a.score);
  return { results: scored.map((s) => s.pub), facets, semantic, total: rows.length };
}

function topValues(lists: string[][]) {
  const counts = new Map<string, { label: string; n: number }>();
  for (const l of lists)
    for (const v of l) {
      const k = norm(v);
      const e = counts.get(k);
      if (e) e.n++;
      else counts.set(k, { label: v, n: 1 });
    }
  return [...counts.values()].sort((a, b) => b.n - a.n).map((e) => e.label).slice(0, 24);
}

function gradeNum(g: string) {
  const m = g.match(/\d+/);
  return m ? Number(m[0]) : 99;
}

export async function getPublicProfile(slug: string) {
  const row = await db.profile.findFirst({ where: { slug, ...PUBLIC_WHERE } });
  return row ? toPublic(row) : null;
}
