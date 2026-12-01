import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { BlogHeader, BlogIndex, BlogIndexSkeleton, topicBlurb } from "@/components/blog/blog-index";
import { getCategories, getCategory } from "@/lib/posts";

export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/category/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const cat = await getCategory(slug);
  return {
    title: cat?.name ?? "Guides",
    description: cat ? cat.description || topicBlurb(slug) : undefined,
    alternates: { canonical: `/category/${slug}` },
  };
}

async function Category({ params }: { params: PageProps<"/category/[slug]">["params"] }) {
  const { slug } = await params;
  const cat = await getCategory(slug);
  // Old WordPress category URLs that no longer exist go to the blog.
  if (!cat) permanentRedirect("/blog");
  return (
    <>
      <BlogHeader eyebrow="Topic" title={cat.name} intro={cat.description || topicBlurb(slug)} />
      <BlogIndex category={slug} />
    </>
  );
}

export default function CategoryPage({ params }: PageProps<"/category/[slug]">) {
  return (
    <Suspense fallback={<BlogIndexSkeleton />}>
      <Category params={params} />
    </Suspense>
  );
}
