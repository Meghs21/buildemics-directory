import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { AuthForm } from "@/components/AuthForm";

export const metadata = { title: "Log in", robots: { index: false } };

export default async function LoginPage() {
  if (await getUser()) redirect("/profile");
  return <AuthForm mode="login" />;
}
