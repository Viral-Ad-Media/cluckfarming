import Link from "next/link";
import { Suspense } from "react";
import { formatDate } from "@/components/post-card";
import { categoryLabel, listAllPostsForEditor, postUrl } from "@/lib/posts";
import { requireEditor } from "@/lib/session";

async function PostTable() {
  const editor = await requireEditor();
  const rows = await listAllPostsForEditor();
  return (
    <>
      <p className="mb-4 text-sm text-muted">Signed in as {editor.email}. {rows.length} posts.</p>
      <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-black/5">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-black/10 text-xs uppercase text-muted">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Topic</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-b border-black/5 last:border-0">
                <td className="px-4 py-3 font-medium">
                  <Link href={`/admin/posts/${p.id}`} className="hover:text-brand-green">{p.title}</Link>
                </td>
                <td className="px-4 py-3">{categoryLabel(p.category)}</td>
                <td className="px-4 py-3">
                  <span className={p.status === "published" ? "text-brand-green" : "text-brand-orange"}>{p.status}</span>
                </td>
                <td className="whitespace-nowrap px-4 py-3">{formatDate(p.publishedAt)}</td>
                <td className="px-4 py-3 text-right">
                  {p.status === "published" && (
                    <Link href={postUrl(p)} className="text-muted underline">View</Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function AdminHome() {
  return (
    <Suspense fallback={<p className="text-muted">Loading…</p>}>
      <PostTable />
    </Suspense>
  );
}
