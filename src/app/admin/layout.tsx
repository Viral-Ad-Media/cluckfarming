import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "./actions";

export const metadata: Metadata = { title: "Editor", robots: { index: false } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-4">
        <Link href="/admin" className="font-serif text-xl font-bold">Editor</Link>
        <div className="flex items-center gap-3 text-sm">
          <Link href="/admin/posts/new" className="rounded-full bg-brand-orange px-4 py-2 font-semibold text-white hover:bg-brand-orange-dark">
            New post
          </Link>
          <form action={signOut}>
            <button className="text-muted underline">Sign out</button>
          </form>
        </div>
      </div>
      {children}
    </div>
  );
}
