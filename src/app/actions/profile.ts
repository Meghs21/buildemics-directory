"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { embed, generateCard, normaliseCard } from "@/lib/ai";
import { CardSchema, type Card, profileToText, slugify, toPublic } from "@/lib/profile";

async function myProfile() {
  const user = await requireUser();
  const profile = await db.profile.findUnique({ where: { userId: user.id } });
  if (!profile) throw new Error("Profile not found");
  return { user, profile };
}

function refresh(slug?: string) {
  revalidatePath("/");
  revalidatePath("/profile");
  revalidatePath("/sitemap.xml");
  revalidatePath("/llms.txt");
  revalidatePath("/llms-full.txt");
  if (slug) revalidatePath(`/students/${slug}`);
}

export async function setConsent(on: boolean) {
  const { profile } = await myProfile();
  await db.profile.update({
    where: { id: profile.id },
    // Withdrawing consent unpublishes immediately.
    data: on ? { consent: true, consentAt: new Date() } : { consent: false, published: false },
  });
  refresh(profile.slug);
}

export type GenState = { error?: string; card?: Card; at?: number } | undefined;

const MAX_PDF = 4 * 1024 * 1024;

export async function generateFromUpload(_: GenState, form: FormData): Promise<GenState> {
  const { profile } = await myProfile();
  const file = form.get("resume");
  const notes = String(form.get("notes") ?? "");

  let pdf: { data: Buffer; mimeType: string } | null = null;
  if (file instanceof File && file.size > 0) {
    if (file.type !== "application/pdf") return { error: "Resume must be a PDF." };
    if (file.size > MAX_PDF) return { error: "PDF must be under 4 MB." };
    pdf = { data: Buffer.from(await file.arrayBuffer()), mimeType: "application/pdf" };
  }
  if (!pdf && !notes.trim()) return { error: "Upload a resume PDF or describe at least one project." };

  try {
    const card = await generateCard({ pdf, notes, existingName: profile.name || undefined });
    await db.profile.update({
      where: { id: profile.id },
      data: { sourceText: [notes.trim(), pdf ? "[resume pdf uploaded]" : ""].filter(Boolean).join("\n\n").slice(0, 20000) },
    });
    return { card, at: Date.now() };
  } catch (e) {
    console.error(e);
    return { error: e instanceof Error ? e.message : "Could not generate the card. Please try again." };
  }
}

export type SaveState = { error?: string; ok?: string } | undefined;

export async function saveCard(_: SaveState, form: FormData): Promise<SaveState> {
  const { profile } = await myProfile();
  let card: Card;
  try {
    card = normaliseCard(CardSchema.parse(JSON.parse(String(form.get("card") ?? "{}"))));
  } catch {
    return { error: "Some fields are invalid." };
  }
  if (!card.name) return { error: "Name is required." };

  const publish = form.get("intent") === "publish";
  if (publish && !profile.consent) return { error: "Turn on directory consent before publishing." };

  // Give the profile a readable URL from the student's name until it is first published.
  let slug = profile.slug;
  if (!profile.published) {
    const base = slugify(card.name);
    if (base !== slug && !slug.startsWith(base)) {
      const taken = await db.profile.findUnique({ where: { slug: base }, select: { id: true } });
      slug = taken && taken.id !== profile.id ? `${base}-${Math.random().toString(36).slice(2, 6)}` : base;
    }
  }

  const privacy = {
    hideSchool: form.get("hideSchool") === "on",
    hideEmail: form.get("hideEmail") === "on",
    hideCity: form.get("hideCity") === "on",
  };

  const updated = await db.profile.update({
    where: { id: profile.id },
    data: {
      ...card,
      ...privacy,
      slug,
      published: publish ? true : profile.published,
    },
  });

  const vec = await embed(profileToText(toPublic(updated)), "doc");
  if (vec) await db.profile.update({ where: { id: profile.id }, data: { embedding: vec } });

  refresh(slug);
  if (profile.slug !== slug) revalidatePath(`/students/${profile.slug}`);
  return { ok: publish ? "Published. Your card is live in the directory." : "Saved." };
}

export async function unpublish() {
  const { profile } = await myProfile();
  await db.profile.update({ where: { id: profile.id }, data: { published: false } });
  refresh(profile.slug);
}
