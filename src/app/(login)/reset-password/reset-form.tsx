"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

function strength(pw: string) {
  let s = 0;
  if (pw.length >= 10) s++;
  if (pw.length >= 14) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return pw.length < 10 ? { label: "Too short", color: "#d63638" } : s <= 2 ? { label: "Weak", color: "#dba617" } : s === 3 ? { label: "Medium", color: "#dba617" } : { label: "Strong", color: "#00a32a" };
}

/** Second step of "Lost your password?": the link in the email lands here with ?token=… */
export function ResetForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token");
  const [pw, setPw] = useState("");
  const [error, setError] = useState<string | null>(params.get("error") ? "Your password reset link appears to be invalid or has expired. Please request a new link below." : null);
  const [pending, setPending] = useState(false);

  if (!token) {
    return (
      <>
        <p className="wpl-msg error" role="alert">{error ?? "This page needs the link from your password reset email."}</p>
        <p className="wpl-nav"><Link href="/sign-in?action=lostpassword">Get a new password reset link</Link></p>
      </>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const { error } = await authClient.resetPassword({ newPassword: pw, token: token! });
    setPending(false);
    if (error) {
      setError(/token/i.test(error.message ?? "") ? "Your password reset link appears to be invalid or has expired." : error.message ?? "Something went wrong.");
      return;
    }
    router.push("/sign-in?password=reset");
  }

  const s = strength(pw);
  return (
    <>
      <p className="wpl-msg">Enter your new password below.</p>
      {error && <p className="wpl-msg error" role="alert"><strong>Error:</strong> {error}</p>}
      <form className="wpl-form" onSubmit={onSubmit}>
        <p>
          <label htmlFor="pass1">New password</label>
          <input id="pass1" type="text" className="input" value={pw} onChange={(e) => setPw(e.target.value)} minLength={10} required autoComplete="new-password" autoFocus />
        </p>
        {pw && <p className="wpl-hint" style={{ color: s.color, fontWeight: 600 }}>{s.label}</p>}
        <p className="wpl-hint">Hint: use at least 10 characters. Mix upper and lower case letters, numbers and symbols like ! &quot; ? $ % ^ &amp;.</p>
        <div className="wpl-row">
          <span />
          <button className="wpl-btn full" disabled={pending || pw.length < 10}>{pending ? "Please wait…" : "Save Password"}</button>
        </div>
      </form>
      <p className="wpl-nav"><Link href="/sign-in">Log in</Link></p>
    </>
  );
}
