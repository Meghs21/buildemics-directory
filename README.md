# Buildemics Student Directory

A public, searchable directory of Buildemics students. A student signs up, opts in to the directory, uploads a resume (PDF) and/or describes their projects, and an LLM turns that into a structured, editable profile card. Published cards appear in a public directory, and each one opens to its own server-rendered profile page that AI search engines can read and cite.

**Live:** _add Vercel URL_ · **Demo login:** `demo@buildemics.test` / see submission email (the demo account is also an admin, so you can try the "Buildemics Researcher" flag at `/admin`). Signup is open too.

## Flow

1. **Sign up / log in.** Email + password (bcrypt hashes, signed httpOnly JWT cookie).
2. **My profile** (`/profile`) is a three-step page:
   1. **Consent:** "Show my profile in the Buildemics public directory". Off by default. Turning it off unpublishes immediately.
   2. **Upload:** resume PDF (≤4 MB) and/or free-text projects and links.
   3. **Review & edit:** Gemini returns a structured card (name, school, grade, city, headline, bio, skills, subjects, research, projects, links). Every field is editable, with a live card preview. Per-field privacy: hide school, city or email.
3. **Publish:** the card appears at `/` and opens to `/students/{slug}`.
4. **Browse:** anyone can search (keyword + semantic) and filter by subject, grade or skill without logging in.

## AI

- **Card generation** (`src/lib/ai.ts`): the PDF goes to Gemini as a native document part, so scanned or oddly formatted resumes still work without a separate text-extraction step. Gemini's `responseSchema` forces valid JSON in the card's shape, then Zod validates it, and `normaliseCard` dedupes skills, caps list sizes, and drops links that aren't real URLs. The prompt tells the model to use only facts in the input, to keep research separate from projects, and to ignore phone numbers, addresses and dates of birth.
- **Semantic search:** each published card is embedded (`gemini-embedding-001`, 768-d). A query like "students who did climate research" is embedded too and ranked by cosine similarity blended with keyword hits. If embeddings are unavailable it falls back to keyword search.

## LLM indexing

- Server-rendered pages with clean URLs: `/students/{slug}`
- `schema.org` JSON-LD: `ProfilePage` → `Person` (affiliation, knowsAbout, sameAs, `ProgramMembership` for Buildemics Researchers, research as `ScholarlyArticle`, projects as `CreativeWork`). The directory page has a `CollectionPage` + `ItemList`.
- `/sitemap.xml` (featured students at higher priority), `/robots.txt` explicitly allowing GPTBot, OAI-SearchBot, PerplexityBot, Google-Extended and ClaudeBot on public pages, and blocking private ones.
- `/llms.txt` (index in the llmstxt.org format) and `/llms-full.txt` (every public profile in Markdown, so an assistant can read the whole directory in one fetch).
- Public JSON API: `/api/students?q=&subject=&grade=&skill=` and `/api/students/{slug}`.
- Per-profile canonical URLs, Open Graph/Twitter metadata, and a generated OG image (`/students/{slug}/opengraph-image`).
- Only consented, published profiles are ever queried for public output. Privacy settings are applied in one place (`toPublic`) before data reaches any page, API, JSON-LD or llms.txt.

## Featured students

`Profile.featured` + `programme` are set by an admin at `/admin` (admins = emails in `ADMIN_EMAILS`). Featured students get a **Buildemics Researcher** badge and always sort first, in the directory, sitemap and llms.txt.

## Stack

Next.js 16 (App Router, server actions) · TypeScript · Tailwind CSS 4 · Prisma 6 + Postgres (Neon) · Google Gemini · Vercel.

## Run locally

```bash
cp .env.example .env    # fill DATABASE_URL, DIRECT_URL, GEMINI_API_KEY, AUTH_SECRET
npm install
npm run db:setup        # create tables (over HTTPS, port 443)
npm run db:seed         # 10 sample students (+ demo login if DEMO_EMAIL/DEMO_PASSWORD set)
npm run dev
```
