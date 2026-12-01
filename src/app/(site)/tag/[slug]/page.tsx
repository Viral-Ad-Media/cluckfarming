import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GridSkeleton, PostGrid } from "@/components/post-card";
import { getPublishedPostsByTag, getTag } from "@/lib/posts";

export async function generateMetadata({ params }: PageProps<"/tag/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const tag = await getTag(slug);
  return { title: tag ? `Tagged “${tag.name}”` : "Tag", robots: { index: false, follow: true } };
}

async function TagPosts({ params }: { params: PageProps<"/tag/[slug]">["params"] }) {
  const { slug } = await params;
  const tag = await getTag(slug);
  if (!tag) notFound();
  return (
    <>
      <h1 className="mb-8 font-serif text-3xl font-bold">{tag.name}</h1>
      <PostGrid posts={await getPublishedPostsByTag(slug)} />
    </>
  );
}

export default function TagPage({ params }: PageProps<"/tag/[slug]">) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-orange">Tag</p>
      <Suspense fallback={<GridSkeleton />}>
        <TagPosts params={params} />
      </Suspense>
    </div>
  );
}
