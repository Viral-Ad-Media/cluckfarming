import type { Metadata } from "next";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Editor sign in", robots: { index: false } };

export default function SignInPage() {
  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="mb-2 font-serif text-2xl font-bold">Editor sign in</h1>
      <p className="mb-6 text-sm text-muted">For CluckFarming editors only.</p>
      <SignInForm />
    </div>
  );
}
