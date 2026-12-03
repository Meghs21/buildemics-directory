"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, signup, type AuthState } from "@/app/actions/auth";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "login" ? login : signup, undefined);
  return (
    <div className="mx-auto w-full max-w-md px-4 py-12 sm:py-20">
      <div className="panel">
        <h1 className="text-2xl font-bold tracking-tight">{mode === "login" ? "Welcome back" : "Create your student profile"}</h1>
        <p className="mt-1 text-sm text-ink/60">
          {mode === "login"
            ? "Log in to update your profile card."
            : "Upload your resume and AI builds your card. Nothing is public until you say so."}
        </p>
        <form action={action} className="mt-6 flex flex-col gap-4">
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" name="email" type="email" required autoComplete="email" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              className="input"
            />
          </div>
          {state?.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
          <button disabled={pending} className="btn-primary mt-1">
            {pending ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-ink/60">
          {mode === "login" ? (
            <>New here? <Link href="/signup" className="font-semibold text-spark">Create a profile</Link></>
          ) : (
            <>Already have an account? <Link href="/login" className="font-semibold text-spark">Log in</Link></>
          )}
        </p>
      </div>
    </div>
  );
}
