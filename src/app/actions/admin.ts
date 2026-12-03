"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export async function setFeatured(profileId: string, featured: boolean, programme: string) {
  const user = await requireUser();
  if (!user.isAdmin) throw new Error("Admins only");
  const p = await db.profile.update({
    where: { id: profileId },
    data: { featured, programme: featured ? programme.trim().slice(0, 120) : "" },
  });
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath(`/students/${p.slug}`);
}
