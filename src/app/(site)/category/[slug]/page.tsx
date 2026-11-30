import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { GridSkeleton, PostGrid } from "@/components/post-card";
import { getCategories, getCategory, getPublishedPosts } from "@/lib/posts";

export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/category/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const cat = await getCategory(slug);
  return {
    title: cat?.name ?? "Guides",
    description: cat?.description || undefined,
    alternates: { canonical: `/category/${slug}` },
  };
}

async function CategoryPosts({ params }: { params: PageProps<"/category/[slug]">["params"] }) {
  const { slug } = await params;
  const cat = await getCategory(slug);
  // Old WordPress category URLs that no longer exist go to the blog.
  if (!cat) permanentRedirect("/blog");
  return (
    <>
      <h1 className="font-serif text-3xl font-bold">{cat.name}</h1>
      {cat.description && <p className="mt-2 max-w-2xl text-muted">{cat.description}</p>}
      <div className="mt-8">
        <PostGrid posts={await getPublishedPosts(slug)} />
      </div>
    </>
  );
}

export default function CategoryPage({ params }: PageProps<"/category/[slug]">) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-orange">Topic</p>
      <Suspense fallback={<GridSkeleton />}>
        <CategoryPosts params={params} />
      </Suspense>
    </div>
  );
}
