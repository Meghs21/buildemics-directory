import "server-only";
import { GoogleGenAI, Type } from "@google/genai";
import { CardSchema, type Card, cleanUrl } from "./profile";

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
// Tried in order when the primary model is overloaded (503) or rate-limited (429).
const FALLBACKS = ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-3.5-flash"];

function isTransient(e: unknown) {
  const msg = e instanceof Error ? e.message : String(e);
  return /\b(429|500|503|504)\b|UNAVAILABLE|RESOURCE_EXHAUSTED|overloaded|high demand|fetch failed/i.test(msg);
}

/** Retries a Gemini call once on the same model, then walks the fallback list. */
async function withFallback<T>(call: (model: string) => Promise<T>): Promise<T> {
  const models = [MODEL, ...FALLBACKS.filter((m) => m !== MODEL)];
  let last: unknown;
  for (const [i, model] of models.entries()) {
    try {
      return await call(model);
    } catch (e) {
      last = e;
      if (!isTransient(e)) break;
      console.warn(`Gemini ${model} unavailable (${i + 1}/${models.length}):`, String((e as Error)?.message).slice(0, 80));
      await new Promise((r) => setTimeout(r, 400));
    }
  }
  if (isTransient(last)) throw new Error("The AI service is busy right now. Please try again in a minute.");
  throw last instanceof Error ? last : new Error("Could not generate the card.");
}
const EMBED_MODEL = process.env.GEMINI_EMBED_MODEL || "gemini-embedding-001";

function client() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
  return new GoogleGenAI({ apiKey });
}

const str = { type: Type.STRING };
const strArr = { type: Type.ARRAY, items: str };

/** Gemini response schema: forces well-formed JSON in the shape of CardSchema. */
const responseSchema = {
  type: Type.OBJECT,
  properties: {
    name: str,
    school: str,
    grade: { ...str, description: "Always 'Grade N' with an Arabic numeral, e.g. 'Class XI' or '11th std' -> 'Grade 11'. Empty if unknown." },
    city: str,
    headline: { ...str, description: "One line, max 90 characters, specific to this student." },
    bio: { ...str, description: "2-3 sentences, third person, factual, no hype." },
    skills: { ...strArr, description: "Up to 12 concrete skills/tools, deduplicated, Title Case." },
    subjects: { ...strArr, description: "Up to 5 academic areas, e.g. Biology, Computer Science, Climate Science." },
    research: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: { title: str, summary: str, role: str, mentor: str, year: str, url: str },
        required: ["title", "summary"],
      },
    },
    projects: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: { title: str, summary: str, tech: strArr, url: str },
        required: ["title", "summary"],
      },
    },
    links: {
      type: Type.ARRAY,
      items: { type: Type.OBJECT, properties: { label: str, url: str }, required: ["label", "url"] },
    },
    contactEmail: str,
  },
  required: ["name", "headline", "bio", "skills", "subjects", "research", "projects", "links"],
};

const SYSTEM = `You turn a school student's resume and project notes into a structured public profile card for the Buildemics student directory.
Rules:
- Use ONLY facts present in the input. Never invent schools, awards, mentors, dates, links or numbers. Leave a field empty ("" or []) when unknown.
- Resumes may be messy, scanned, badly formatted or partly irrelevant. Ignore page furniture, references and personal data such as phone numbers, home addresses and dates of birth.
- "research" = research work (often mentored, hypothesis/experiment/paper/poster). "projects" = things built (apps, robots, websites, clubs, competitions). Do not list the same item in both.
- Summaries: one or two plain sentences each, past tense, saying what the student did and the outcome.
- Links: only URLs that appear in the input (GitHub, LinkedIn, portfolio, papers, demos). Labels like "GitHub", "Portfolio".
- Write in clear British/Indian English. No emojis, no superlatives.`;

export type UploadInput = {
  pdf?: { data: Buffer; mimeType: string } | null;
  notes?: string;
  existingName?: string;
};

export async function generateCard(input: UploadInput): Promise<Card> {
  const parts: Array<{ text: string } | { inlineData: { data: string; mimeType: string } }> = [];
  if (input.pdf) {
    parts.push({ inlineData: { data: input.pdf.data.toString("base64"), mimeType: input.pdf.mimeType } });
    parts.push({ text: "Above is the student's resume." });
  }
  if (input.notes?.trim()) {
    parts.push({ text: `Projects and notes added by the student:\n${input.notes.trim().slice(0, 20000)}` });
  }
  if (input.existingName) parts.push({ text: `The student's account name is "${input.existingName}".` });
  if (!parts.length) throw new Error("Upload a resume or add at least one project.");

  const res = await withFallback((model) =>
    client().models.generateContent({
      model,
      contents: [{ role: "user", parts }],
      config: {
        systemInstruction: SYSTEM,
        responseMimeType: "application/json",
        responseSchema,
        temperature: 0.2,
      },
    }),
  );

  let raw: unknown;
  try {
    raw = JSON.parse(res.text ?? "{}");
  } catch {
    throw new Error("The AI returned an unreadable answer. Please try again.");
  }
  return normaliseCard(CardSchema.parse(raw));
}

/** Post-processing so the card stays tidy even if the model drifts. */
export function normaliseCard(c: Card): Card {
  const uniq = (xs: string[], n: number) => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const x of xs.map((s) => s.trim()).filter(Boolean)) {
      const k = x.toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        out.push(x);
      }
    }
    return out.slice(0, n);
  };
  return {
    ...c,
    name: c.name.trim(),
    grade: normaliseGrade(c.grade),
    headline: c.headline.trim().slice(0, 120),
    skills: uniq(c.skills, 15),
    subjects: uniq(c.subjects, 6),
    research: c.research.filter((r) => r.title.trim()).slice(0, 8).map((r) => ({ ...r, url: cleanUrl(r.url ?? "") })),
    projects: c.projects
      .filter((p) => p.title.trim())
      .slice(0, 10)
      .map((p) => ({ ...p, tech: uniq(p.tech, 8), url: cleanUrl(p.url ?? "") })),
    links: c.links.map((l) => ({ label: l.label.trim() || "Link", url: cleanUrl(l.url) })).filter((l) => l.url).slice(0, 8),
  };
}

const ROMAN: Record<string, number> = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10, xi: 11, xii: 12 };

/** "Class XI", "11th std", "grade 11" -> "Grade 11", so directory filters don't split. */
export function normaliseGrade(g: string) {
  const s = g.trim();
  const num = s.match(/\b(\d{1,2})(?:st|nd|rd|th)?\b/)?.[1];
  const roman = s.match(/\b(xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i)\b/i)?.[1];
  const n = num ? Number(num) : roman ? ROMAN[roman.toLowerCase()] : undefined;
  return n && n >= 1 && n <= 12 ? `Grade ${n}` : s;
}

export async function embed(text: string, kind: "doc" | "query"): Promise<number[] | null> {
  if (!process.env.GEMINI_API_KEY || !text.trim()) return null;
  try {
    const res = await client().models.embedContent({
      model: EMBED_MODEL,
      contents: text.slice(0, 8000),
      config: {
        taskType: kind === "doc" ? "RETRIEVAL_DOCUMENT" : "RETRIEVAL_QUERY",
        outputDimensionality: 768,
      },
    });
    return res.embeddings?.[0]?.values ?? null;
  } catch (e) {
    console.error("embedding failed", e);
    return null;
  }
}

export function cosine(a: number[], b: number[]) {
  let dot = 0, na = 0, nb = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    dot += a[i]! * b[i]!;
    na += a[i]! * a[i]!;
    nb += b[i]! * b[i]!;
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}
