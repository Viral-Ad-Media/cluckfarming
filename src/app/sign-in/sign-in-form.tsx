"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

const input =
  "w-full rounded-lg border border-black/15 bg-white px-3 py-2 focus:border-brand-green focus:outline-none focus:ring-2 focus:ring-brand-green/30";

export function SignInForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email"));
    const password = String(f.get("password"));
    const { error } =
      mode === "in"
        ? await authClient.signIn.email({ email, password })
        : await authClient.signUp.email({ email, password, name: String(f.get("name") || email) });
    setPending(false);
    if (error) {
      setError(error.message ?? "Something went wrong.");
      return;
    }
    router.push("/admin");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      {mode === "up" && (
        <label className="flex flex-col gap-1 text-sm font-medium">
          Name
          <input name="name" className={input} autoComplete="name" />
        </label>
      )}
      <label className="flex flex-col gap-1 text-sm font-medium">
        Email
        <input name="email" type="email" required className={input} autoComplete="email" />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Password
        <input
          name="password"
          type="password"
          required
          minLength={10}
          className={input}
          autoComplete={mode === "in" ? "current-password" : "new-password"}
        />
      </label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button
        disabled={pending}
        className="rounded-full bg-brand-green px-5 py-2.5 font-semibold text-white hover:bg-brand-green-dark disabled:opacity-60"
      >
        {pending ? "Please wait…" : mode === "in" ? "Sign in" : "Create editor account"}
      </button>
      <button
        type="button"
        onClick={() => setMode(mode === "in" ? "up" : "in")}
        className="text-sm text-muted underline"
      >
        {mode === "in" ? "First time? Create your editor account" : "Already have an account? Sign in"}
      </button>
    </form>
  );
}
