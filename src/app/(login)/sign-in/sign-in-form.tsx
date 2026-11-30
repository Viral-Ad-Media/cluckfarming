"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

type Mode = "login" | "lostpassword" | "register";

/** WordPress-style login: Log In, Lost your password?, and Register (for invited editors). */
export function SignInForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<Mode>(params.get("action") === "lostpassword" ? "lostpassword" : "login");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(
    params.get("loggedout") ? "You are now logged out." : params.get("password") === "reset" ? "Your password has been reset. Log in with your new password." : null,
  );
  const [showPw, setShowPw] = useState(false);
  const [pending, setPending] = useState(false);

  function go(m: Mode) {
    setMode(m);
    setError(null);
    setInfo(null);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setPending(true);
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")).trim();
    const password = String(f.get("password") ?? "");
    try {
      if (mode === "lostpassword") {
        const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
        if (error) throw error;
        setInfo("Check your email for the confirmation link, then visit the login page.");
        setMode("login");
        return;
      }
      const { error } =
        mode === "login"
          ? await authClient.signIn.email({ email, password, rememberMe: f.get("remember") === "on" })
          : await authClient.signUp.email({ email, password, name: String(f.get("name") || email) });
      if (error) throw error;
      router.push(params.get("redirect_to")?.startsWith("/admin") ? params.get("redirect_to")! : "/admin");
      router.refresh();
    } catch (err) {
      const msg = (err as { message?: string; status?: number }).message ?? "Something went wrong.";
      setError(
        mode === "login" && /invalid/i.test(msg)
          ? "The email address or password you entered is incorrect."
          : msg,
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      {mode === "lostpassword" && (
        <p className="wpl-msg">Please enter your email address. You will receive an email message with instructions on how to reset your password.</p>
      )}
      {mode === "register" && <p className="wpl-msg">Register for this site. Only invited editors and the site owner can create an account.</p>}
      {error && <p className="wpl-msg error" role="alert"><strong>Error:</strong> {error}</p>}
      {info && <p className="wpl-msg success" role="status">{info}</p>}

      <form className="wpl-form" onSubmit={onSubmit} key={mode}>
        {mode === "register" && (
          <p>
            <label htmlFor="user_name">Name</label>
            <input id="user_name" name="name" className="input" autoComplete="name" />
          </p>
        )}
        <p>
          <label htmlFor="user_login">{mode === "login" ? "Username or Email Address" : "Email Address"}</label>
          <input id="user_login" name="email" type="email" required className="input" autoComplete="email" autoFocus />
        </p>
        {mode !== "lostpassword" && (
          <div>
            <label htmlFor="user_pass">Password</label>
            <div className="wpl-pw">
              <input
                id="user_pass"
                name="password"
                type={showPw ? "text" : "password"}
                required
                minLength={mode === "register" ? 10 : undefined}
                className="input"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
              />
              <button type="button" onClick={() => setShowPw(!showPw)} aria-label={showPw ? "Hide password" : "Show password"}>
                {showPw ? "Hide" : "Show"}
              </button>
            </div>
            {mode === "register" && <p className="wpl-hint">At least 10 characters.</p>}
          </div>
        )}
        <div className="wpl-row">
          {mode === "login" ? (
            <label><input type="checkbox" name="remember" defaultChecked /> Remember Me</label>
          ) : (
            <span />
          )}
          <button className={`wpl-btn${mode === "login" ? "" : " full"}`} disabled={pending}>
            {pending ? "Please wait…" : mode === "login" ? "Log In" : mode === "register" ? "Register" : "Get New Password"}
          </button>
        </div>
      </form>

      <p className="wpl-nav">
        {mode === "login" ? (
          <>
            <button type="button" onClick={() => go("register")}>Register</button>
            <span>|</span>
            <button type="button" onClick={() => go("lostpassword")}>Lost your password?</button>
          </>
        ) : (
          <>
            <button type="button" onClick={() => go("login")}>Log in</button>
            {mode === "lostpassword" && (
              <>
                <span>|</span>
                <button type="button" onClick={() => go("register")}>Register</button>
              </>
            )}
          </>
        )}
      </p>
    </>
  );
}
