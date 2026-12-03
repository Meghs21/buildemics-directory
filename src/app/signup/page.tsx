import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { AuthForm } from "@/components/AuthForm";

export const metadata = { title: "Create profile", robots: { index: false } };

export default async function SignupPage() {
  if (await getUser()) redirect("/profile");
  return <AuthForm mode="signup" />;
}
