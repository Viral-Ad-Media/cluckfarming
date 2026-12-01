import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Markdown } from "@/components/markdown";
import { TableOfContents } from "@/components/toc";
import { productIdsIn } from "@/lib/affiliate";
import { extractToc } from "@/lib/blocks";
import { getPublishedPost } from "@/lib/posts";
import { getProductsByIds } from "@/lib/products";

/**
 * Static pages (Pages in the dashboard) live at /{slug}. The folder is named
 * [year] because it shares the segment with the /YYYY/MM/DD/slug permalinks.
 */
type Props = PageProps<"/[year]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { year: slug } = await params;
  const page = await getPublishedPost(slug, "page");
  if (!page) return {};
  return {
    title: page.seoTitle ? { absolute: page.seoTitle } : page.title,
    description: page.metaDescription || page.excerpt,
    alternates: { canonical: page.canonicalUrl || `/${page.slug}` },
    robots: page.noindex ? { index: false, follow: true } : undefined,
  };
}

async function StaticPage({ params }: { params: Props["params"] }) {
  const { year: slug } = await params;
  const page = await getPublishedPost(slug, "page");
  if (!page) notFound();
  const products = await getProductsByIds(productIdsIn(page.content));
  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-serif text-3xl font-bold leading-tight sm:text-4xl">{page.title}</h1>
      {page.showToc && <TableOfContents items={extractToc(page.content)} />}
      <div className="mt-8">
        <Markdown products={products}>{page.content}</Markdown>
      </div>
    </article>
  );
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<div className="mx-auto h-[60vh] max-w-3xl animate-pulse px-4 py-12" />}>
      <StaticPage params={params} />
    </Suspense>
  );
}
