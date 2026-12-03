import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { getUser } from "@/lib/auth";
import { siteUrl } from "@/lib/profile";
import { logout } from "./actions/auth";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Buildemics Student Directory", template: "%s · Buildemics Students" },
  description:
    "Public directory of school students doing real research and projects with PhD mentors through Buildemics. Search by skill, subject, grade or project.",
  alternates: { types: { "text/plain": "/llms.txt" } },
  openGraph: { siteName: "Buildemics Student Directory", type: "website" },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="sticky top-0 z-30 border-b border-ink/8 bg-white/90 backdrop-blur">
          <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
            <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-lilac to-deep text-sm text-white">B</span>
              <span>
                Buildemics <span className="font-medium text-ink/50">Students</span>
              </span>
            </Link>
            <div className="flex items-center gap-2 text-sm">
              {user ? (
                <>
                  {user.isAdmin && (
                    <Link href="/admin" className="hidden rounded-full px-3 py-2 font-medium hover:text-spark sm:inline">
                      Admin
                    </Link>
                  )}
                  <Link href="/profile" className="rounded-full px-3 py-2 font-medium hover:text-spark">
                    My profile
                  </Link>
                  <form action={logout}>
                    <button className="btn-ghost !px-4 !py-2">Log out</button>
                  </form>
                </>
              ) : (
                <>
                  <Link href="/login" className="rounded-full px-3 py-2 font-medium hover:text-spark">
                    Log in
                  </Link>
                  <Link href="/signup" className="btn-primary !px-4 !py-2">
                    Create profile
                  </Link>
                </>
              )}
            </div>
          </nav>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-ink/8 bg-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-ink/55 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>Profiles appear only with the student&apos;s consent and can be removed at any time.</p>
            <p className="flex gap-4">
              <a href="/llms.txt" className="hover:text-spark">llms.txt</a>
              <a href="/sitemap.xml" className="hover:text-spark">Sitemap</a>
              <a href="https://buildemics.com" className="hover:text-spark">buildemics.com</a>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
