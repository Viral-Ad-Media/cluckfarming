import type { Metadata } from "next";
import { Suspense } from "react";
import { GridSkeleton, PostGrid } from "@/components/post-card";
import { getPublishedPosts } from "@/lib/posts";

export const metadata: Metadata = { title: "All guides" };

async function All() {
  return <PostGrid posts={await getPublishedPosts()} />;
}

export default function BlogPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="mb-8 font-serif text-3xl font-bold">All guides</h1>
      <Suspense fallback={<GridSkeleton />}>
        <All />
      </Suspense>
    </div>
  );
}
