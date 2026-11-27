import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CATEGORIES, getPostForEditor, postUrl } from "@/lib/posts";
import { requireEditor } from "@/lib/session";
import { deletePost } from "../../actions";
import { PostForm } from "../../post-form";

type Props = PageProps<"/admin/posts/[id]">;

async function EditPost({ params, searchParams }: Props) {
  await requireEditor();
  const { id } = await params;
  const { saved } = await searchParams;
  const post = await getPostForEditor(Number(id));
  if (!post) notFound();
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-2xl font-bold">Edit post</h1>
        <div className="flex items-center gap-4 text-sm">
          {post.status === "published" && (
            <Link href={postUrl(post)} className="text-brand-green underline">View on site</Link>
          )}
          <form action={deletePost}>
            <input type="hidden" name="id" value={post.id} />
            <button className="text-red-700 underline">Delete</button>
          </form>
        </div>
      </div>
      <PostForm key={post.updatedAt.toISOString()} post={post} categories={CATEGORIES} justSaved={saved === "1"} />
    </>
  );
}

export default function EditPostPage(props: Props) {
  return (
    <Suspense fallback={<p className="text-muted">Loading…</p>}>
      <EditPost {...props} />
    </Suspense>
  );
}
