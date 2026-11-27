import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GridSkeleton, PostGrid } from "@/components/post-card";
import { CATEGORIES, getPublishedPosts } from "@/lib/posts";

export function generateStaticParams() {
  return Object.keys(CATEGORIES).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/category/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return { title: CATEGORIES[slug] ?? "Guides" };
}

async function CategoryPosts({ slug }: { slug: string }) {
  return <PostGrid posts={await getPublishedPosts(slug)} />;
}

export default async function CategoryPage({ params }: PageProps<"/category/[slug]">) {
  const { slug } = await params;
  const label = CATEGORIES[slug];
  if (!label) notFound();
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-orange">Topic</p>
      <h1 className="mb-8 font-serif text-3xl font-bold">{label}</h1>
      <Suspense fallback={<GridSkeleton />}>
        <CategoryPosts slug={slug} />
      </Suspense>
    </div>
  );
}
