import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BlogHeader, BlogIndex, BlogIndexSkeleton, topicBlurb } from "@/components/blog/blog-index";
import { CATEGORIES } from "@/lib/posts";

export function generateStaticParams() {
  return Object.keys(CATEGORIES).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/category/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const label = CATEGORIES[slug];
  return { title: label ?? "Guides", description: label ? topicBlurb(slug) : undefined };
}

async function Category({ params }: { params: PageProps<"/category/[slug]">["params"] }) {
  const { slug } = await params;
  const label = CATEGORIES[slug];
  if (!label) notFound();
  return (
    <>
      <BlogHeader eyebrow="Topic" title={label} intro={topicBlurb(slug)} />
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
