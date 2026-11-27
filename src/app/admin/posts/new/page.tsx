import { Suspense } from "react";
import { CATEGORIES } from "@/lib/posts";
import { requireEditor } from "@/lib/session";
import { PostForm } from "../../post-form";

async function NewPost() {
  await requireEditor();
  return <PostForm categories={CATEGORIES} />;
}

export default function NewPostPage() {
  return (
    <>
      <h1 className="mb-6 font-serif text-2xl font-bold">New post</h1>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <NewPost />
      </Suspense>
    </>
  );
}
