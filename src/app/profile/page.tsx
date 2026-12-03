import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { asArray, LinkItem, ProjectItem, ResearchItem } from "@/lib/profile";
import { ProfileEditor } from "@/components/ProfileEditor";

export const dynamic = "force-dynamic";
// Card generation (a server action on this page) can take a while if the AI falls back to another model.
export const maxDuration = 60;
export const metadata = { title: "My profile", robots: { index: false } };

export default async function ProfilePage() {
  const user = await requireUser();
  const p = await db.profile.findUniqueOrThrow({ where: { userId: user.id } });
  return (
    <ProfileEditor
      email={user.email}
      initial={{
        slug: p.slug,
        consent: p.consent,
        published: p.published,
        featured: p.featured,
        hideSchool: p.hideSchool,
        hideEmail: p.hideEmail,
        hideCity: p.hideCity,
        hasCard: !!p.name,
        card: {
          name: p.name,
          school: p.school,
          grade: p.grade,
          city: p.city,
          headline: p.headline,
          bio: p.bio,
          skills: p.skills,
          subjects: p.subjects,
          research: asArray(p.research, ResearchItem),
          projects: asArray(p.projects, ProjectItem),
          links: asArray(p.links, LinkItem),
          contactEmail: p.contactEmail || user.email,
        },
      }}
    />
  );
}
