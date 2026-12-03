"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession, isAdminEmail } from "@/lib/auth";
import { slugify } from "@/lib/profile";

export type AuthState = { error?: string } | undefined;

const Creds = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

async function uniqueSlug(base: string) {
  const root = slugify(base);
  for (let i = 0; i < 20; i++) {
    const slug = i === 0 ? root : `${root}-${Math.random().toString(36).slice(2, 6)}`;
    if (!(await db.profile.findUnique({ where: { slug }, select: { id: true } }))) return slug;
  }
  return `${root}-${Date.now().toString(36)}`;
}

export async function signup(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = Creds.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { email, password } = parsed.data;
  if (await db.user.findUnique({ where: { email } })) return { error: "An account with this email already exists. Log in instead." };

  const user = await db.user.create({
    data: {
      email,
      passwordHash: await bcrypt.hash(password, 10),
      isAdmin: isAdminEmail(email),
      profile: { create: { slug: await uniqueSlug(email.split("@")[0]!), skills: [], subjects: [], embedding: [] } },
    },
  });
  await createSession(user.id);
  redirect("/profile");
}

export async function login(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = Creds.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { error: "Wrong email or password." };
  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) return { error: "Wrong email or password." };
  if (!user.isAdmin && isAdminEmail(user.email)) await db.user.update({ where: { id: user.id }, data: { isAdmin: true } });
  await createSession(user.id);
  redirect("/profile");
}

export async function logout() {
  await destroySession();
  redirect("/");
}
