"use client";

import Link from "next/link";
import { useActionState, useEffect, useState, useTransition } from "react";
import { generateFromUpload, saveCard, setConsent, unpublish, type GenState, type SaveState } from "@/app/actions/profile";
import type { Card, Project, Research } from "@/lib/profile";
import { ProfileCard } from "./ProfileCard";

type Initial = {
  slug: string;
  consent: boolean;
  published: boolean;
  featured: boolean;
  hideSchool: boolean;
  hideEmail: boolean;
  hideCity: boolean;
  hasCard: boolean;
  card: Card;
};

export function ProfileEditor({ initial, email }: { initial: Initial; email: string }) {
  const [card, setCard] = useState<Card>(initial.card);
  const [hasCard, setHasCard] = useState(initial.hasCard);
  const [privacy, setPrivacy] = useState({ hideSchool: initial.hideSchool, hideEmail: initial.hideEmail, hideCity: initial.hideCity });
  const [consent, setConsentState] = useState(initial.consent);
  const [consentPending, startConsent] = useTransition();
  const [, startUnpublish] = useTransition();

  const [gen, genAction, generating] = useActionState<GenState, FormData>(generateFromUpload, undefined);
  const [save, saveAction, saving] = useActionState<SaveState, FormData>(saveCard, undefined);

  // When a new AI card arrives, load it into the editor (state adjusted during render, per React docs).
  const [loadedAt, setLoadedAt] = useState<number | undefined>(undefined);
  if (gen?.card && gen.at !== loadedAt) {
    setLoadedAt(gen.at);
    setCard({ ...gen.card, contactEmail: gen.card.contactEmail || card.contactEmail || email });
    setHasCard(true);
  }
  useEffect(() => {
    if (loadedAt) document.getElementById("review")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [loadedAt]);

  const set = <K extends keyof Card>(k: K, v: Card[K]) => setCard((c) => ({ ...c, [k]: v }));
  const live = initial.published && consent;

  const preview = {
    slug: initial.slug,
    name: card.name || "Your name",
    school: privacy.hideSchool ? "" : card.school,
    grade: card.grade,
    city: privacy.hideCity ? "" : card.city,
    headline: card.headline,
    bio: card.bio,
    skills: card.skills,
    subjects: card.subjects,
    research: card.research.map((r) => ({ ...r, role: r.role ?? "", mentor: r.mentor ?? "", year: r.year ?? "", url: r.url ?? "" })),
    projects: card.projects.map((p) => ({ ...p, url: p.url ?? "" })),
    links: card.links,
    email: privacy.hideEmail ? "" : card.contactEmail,
    featured: initial.featured,
    programme: "",
    updatedAt: new Date(),
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">My profile</h1>
          <p className="mt-1 text-sm text-ink/60">Signed in as {email}</p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-medium ${live ? "bg-green-50 text-green-700" : "bg-white text-ink/60 border border-ink/10"}`}>
            <span className={`h-2 w-2 rounded-full ${live ? "bg-green-500" : "bg-ink/30"}`} />
            {live ? "Live in directory" : "Not public"}
          </span>
          {live && (
            <Link href={`/students/${initial.slug}`} className="font-semibold text-spark hover:underline">
              View public page →
            </Link>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-6">
          {/* Step 1: consent */}
          <section className="panel">
            <Step n={1} title="Directory consent" />
            <label className="mt-4 flex cursor-pointer items-start gap-4 rounded-xl border border-ink/10 bg-lavender/50 p-4">
              <Toggle
                checked={consent}
                disabled={consentPending}
                onChange={(v) => {
                  setConsentState(v);
                  startConsent(() => setConsent(v));
                }}
              />
              <span>
                <span className="block font-semibold">Show my profile in the Buildemics public directory</span>
                <span className="mt-0.5 block text-sm text-ink/65">
                  Nothing is public without this. You can turn it off at any time and your card is removed from the directory immediately.
                </span>
              </span>
            </label>
          </section>

          {/* Step 2: upload */}
          <section className="panel">
            <Step n={2} title="Upload your resume and projects" />
            <form action={genAction} className="mt-4 flex flex-col gap-4">
              <div>
                <label className="label" htmlFor="resume">Resume (PDF, up to 4 MB)</label>
                <input
                  id="resume"
                  name="resume"
                  type="file"
                  accept="application/pdf"
                  className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-lavender file:px-4 file:py-2 file:text-sm file:font-semibold file:text-spark hover:file:bg-lilac/30"
                />
              </div>
              <div>
                <label className="label" htmlFor="notes">Projects, links or anything else (optional)</label>
                <textarea
                  id="notes"
                  name="notes"
                  rows={4}
                  className="input"
                  placeholder={"e.g. Built a soil-moisture sensor with Arduino for our school garden – github.com/me/soil\nResearch with Dr. Rao on microplastics in Bengaluru lakes (2025)"}
                />
              </div>
              {gen?.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{gen.error}</p>}
              <div className="flex items-center gap-3">
                <button disabled={generating} className="btn-primary">
                  {generating ? (
                    <>
                      <Spinner /> Reading your uploads…
                    </>
                  ) : hasCard ? (
                    "Regenerate card with AI"
                  ) : (
                    "Build my card with AI"
                  )}
                </button>
                {hasCard && !generating && <span className="text-xs text-ink/55">Regenerating replaces the fields below.</span>}
              </div>
            </form>
          </section>

          {/* Step 3: review & edit */}
          <section id="review" className="panel scroll-mt-24">
            <Step n={3} title="Review, edit and publish" />
            {!hasCard ? (
              <p className="mt-4 text-sm text-ink/60">Your AI-generated card will appear here for you to check and edit. You can also fill it in by hand.</p>
            ) : null}
            <form action={saveAction} className="mt-4 flex flex-col gap-5">
              <input type="hidden" name="card" value={JSON.stringify(card)} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" value={card.name} onChange={(v) => set("name", v)} required />
                <Field label="Grade" value={card.grade} onChange={(v) => set("grade", v)} placeholder="Grade 11" />
                <Field label="School" value={card.school} onChange={(v) => set("school", v)} />
                <Field label="City" value={card.city} onChange={(v) => set("city", v)} />
              </div>
              <Field label="Headline" value={card.headline} onChange={(v) => set("headline", v)} placeholder="One line about what you work on" />
              <div>
                <label className="label">Bio</label>
                <textarea className="input" rows={3} value={card.bio} onChange={(e) => set("bio", e.target.value)} />
              </div>
              <TagField label="Skills" values={card.skills} onChange={(v) => set("skills", v)} />
              <TagField label="Subjects" values={card.subjects} onChange={(v) => set("subjects", v)} />

              <ListEditor<Research>
                label="Research"
                items={card.research}
                onChange={(v) => set("research", v)}
                blank={{ title: "", summary: "", role: "", mentor: "", year: "", url: "" }}
                render={(r, up) => (
                  <>
                    <input className="input" placeholder="Title" value={r.title} onChange={(e) => up({ title: e.target.value })} />
                    <textarea className="input" rows={2} placeholder="What you did and found" value={r.summary} onChange={(e) => up({ summary: e.target.value })} />
                    <div className="grid gap-2 sm:grid-cols-3">
                      <input className="input" placeholder="Mentor" value={r.mentor ?? ""} onChange={(e) => up({ mentor: e.target.value })} />
                      <input className="input" placeholder="Year" value={r.year ?? ""} onChange={(e) => up({ year: e.target.value })} />
                      <input className="input" placeholder="Link" value={r.url ?? ""} onChange={(e) => up({ url: e.target.value })} />
                    </div>
                  </>
                )}
              />
              <ListEditor<Project>
                label="Projects"
                items={card.projects}
                onChange={(v) => set("projects", v)}
                blank={{ title: "", summary: "", tech: [], url: "" }}
                render={(r, up) => (
                  <>
                    <input className="input" placeholder="Title" value={r.title} onChange={(e) => up({ title: e.target.value })} />
                    <textarea className="input" rows={2} placeholder="What you built" value={r.summary} onChange={(e) => up({ summary: e.target.value })} />
                    <div className="grid gap-2 sm:grid-cols-2">
                      <CommaInput placeholder="Tech (comma separated)" values={r.tech} onChange={(tech) => up({ tech })} />
                      <input className="input" placeholder="Link" value={r.url ?? ""} onChange={(e) => up({ url: e.target.value })} />
                    </div>
                  </>
                )}
              />
              <ListEditor
                label="Links"
                items={card.links}
                onChange={(v) => set("links", v)}
                blank={{ label: "", url: "" }}
                render={(l, up) => (
                  <div className="grid gap-2 sm:grid-cols-[160px_1fr]">
                    <input className="input" placeholder="GitHub" value={l.label} onChange={(e) => up({ label: e.target.value })} />
                    <input className="input" placeholder="https://…" value={l.url} onChange={(e) => up({ url: e.target.value })} />
                  </div>
                )}
              />
              <Field label="Contact email" value={card.contactEmail} onChange={(v) => set("contactEmail", v)} />

              <fieldset className="rounded-xl border border-ink/10 p-4">
                <legend className="label px-1">Privacy</legend>
                <div className="flex flex-col gap-2 text-sm sm:flex-row sm:gap-6">
                  {([
                    ["hideSchool", "Hide school name"],
                    ["hideCity", "Hide city"],
                    ["hideEmail", "Hide email"],
                  ] as const).map(([k, label]) => (
                    <label key={k} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        name={k}
                        checked={privacy[k]}
                        onChange={(e) => setPrivacy((p) => ({ ...p, [k]: e.target.checked }))}
                        className="h-4 w-4 accent-spark"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>

              {save?.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{save.error}</p>}
              {save?.ok && <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{save.ok}</p>}
              {!consent && <p className="text-sm text-ink/60">Turn on directory consent (step 1) to publish.</p>}
              <div className="flex flex-wrap gap-2">
                <button name="intent" value="publish" disabled={saving || !consent} className="btn-primary">
                  {saving ? "Saving…" : live ? "Save & update public card" : "Publish to directory"}
                </button>
                <button name="intent" value="draft" disabled={saving} className="btn-ghost">
                  Save draft
                </button>
                {live && (
                  <button type="button" onClick={() => startUnpublish(() => unpublish())} className="btn-ghost !text-red-600">
                    Unpublish
                  </button>
                )}
              </div>
            </form>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <p className="label">Card preview</p>
          <div className="pointer-events-none">
            <ProfileCard p={preview} />
          </div>
          <p className="mt-3 text-xs text-ink/55">This is how your card appears in the directory. It opens to a full profile page with its own link.</p>
        </aside>
      </div>
    </div>
  );
}

function Step({ n, title }: { n: number; title: string }) {
  return (
    <h2 className="flex items-center gap-3 text-lg font-semibold">
      <span className="grid h-7 w-7 place-items-center rounded-full bg-spark text-sm text-white">{n}</span>
      {title}
    </h2>
  );
}

function Toggle({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition ${checked ? "bg-spark" : "bg-ink/20"}`}
    >
      <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? "left-6" : "left-1"}`} />
    </button>
  );
}

function Field(props: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; required?: boolean }) {
  return (
    <div>
      <label className="label">{props.label}</label>
      <input className="input" value={props.value} required={props.required} placeholder={props.placeholder} onChange={(e) => props.onChange(e.target.value)} />
    </div>
  );
}

function CommaInput({ values, onChange, placeholder }: { values: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  // Uncontrolled: remounted (via key) whenever the values change from outside, e.g. after AI regeneration.
  return (
    <input
      key={values.join("|")}
      className="input"
      placeholder={placeholder}
      defaultValue={values.join(", ")}
      onBlur={(e) => onChange(e.target.value.split(",").map((s) => s.trim()).filter(Boolean))}
    />
  );
}

function TagField({ label, values, onChange }: { label: string; values: string[]; onChange: (v: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const v = draft.trim().replace(/,$/, "");
    if (v && !values.some((x) => x.toLowerCase() === v.toLowerCase())) onChange([...values, v]);
    setDraft("");
  };
  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-ink/15 bg-white p-2 focus-within:border-spark">
        {values.map((v) => (
          <span key={v} className="chip gap-1">
            {v}
            <button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(values.filter((x) => x !== v))} className="text-deep/60 hover:text-red-600">
              ×
            </button>
          </span>
        ))}
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add();
            }
          }}
          onBlur={add}
          placeholder="Add and press Enter"
          className="min-w-[140px] flex-1 bg-transparent px-1.5 py-1 text-sm outline-none"
        />
      </div>
    </div>
  );
}

function ListEditor<T>({
  label,
  items,
  onChange,
  blank,
  render,
}: {
  label: string;
  items: T[];
  onChange: (v: T[]) => void;
  blank: T;
  render: (item: T, update: (patch: Partial<T>) => void) => React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="label !mb-0">{label}</span>
        <button type="button" onClick={() => onChange([...items, blank])} className="text-sm font-semibold text-spark hover:underline">
          + Add
        </button>
      </div>
      <div className="mt-2 flex flex-col gap-3">
        {items.length === 0 && <p className="text-sm text-ink/45">None yet.</p>}
        {items.map((item, i) => (
          <div key={i} className="relative flex flex-col gap-2 rounded-xl border border-ink/10 bg-chalk/60 p-3 pr-10">
            {render(item, (patch) => onChange(items.map((x, j) => (j === i ? { ...x, ...patch } : x))))}
            <button
              type="button"
              aria-label="Remove"
              onClick={() => onChange(items.filter((_, j) => j !== i))}
              className="absolute top-2 right-2 grid h-7 w-7 place-items-center rounded-full text-ink/45 hover:bg-red-50 hover:text-red-600"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function Spinner() {
  return <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />;
}
