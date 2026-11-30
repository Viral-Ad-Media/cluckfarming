import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { Markdown } from "@/components/markdown";
import { formatDate, PostGrid } from "@/components/post-card";
import { TableOfContents } from "@/components/toc";
import { WidgetArea } from "@/components/widgets";
import { productIdsIn } from "@/lib/affiliate";
import { extractToc } from "@/lib/blocks";
import { getPublishedPost, getPublishedPosts, postUrl } from "@/lib/posts";
import { getProductsByIds } from "@/lib/products";
import { getMenusAndWidgets, getSettings } from "@/lib/settings";

type Props = PageProps<"/[year]/[month]/[day]/[slug]">;
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) return {};
  const description = post.metaDescription || post.excerpt;
  return {
    title: post.seoTitle ? { absolute: post.seoTitle } : post.title,
    description,
    keywords: post.focusKeyword || undefined,
    alternates: { canonical: post.canonicalUrl || postUrl(post) },
    robots: post.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: "article",
      title: post.seoTitle || post.title,
      description,
      publishedTime: post.publishedAt.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      section: post.categoryName ?? undefined,
      tags: post.tags.map((t) => t.name),
      images: post.coverImage ? [{ url: post.coverImage, alt: post.coverImageAlt || post.title }] : undefined,
    },
    twitter: { card: "summary_large_image" },
  };
}

async function Article({ params }: { params: Props["params"] }) {
  const { year, month, day, slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) notFound();

  const canonical = postUrl(post);
  if (canonical !== `/${year}/${month}/${day}/${slug}`) permanentRedirect(canonical);

  const [all, products, { sidebar }, settings] = await Promise.all([
    getPublishedPosts(post.category),
    getProductsByIds(productIdsIn(post.content)),
    getMenusAndWidgets(),
    getSettings(),
  ]);
  const related = all.filter((p) => p.id !== post.id).slice(0, 3);
  const toc = post.showToc ? extractToc(post.content) : [];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.seoTitle || post.title,
    description: post.metaDescription || post.excerpt,
    datePublished: post.publishedAt.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    mainEntityOfPage: `${siteUrl}${canonical}`,
    image: post.coverImage ? [`${siteUrl}${post.coverImage}`] : undefined,
    keywords: post.focusKeyword || undefined,
    articleSection: post.categoryName ?? undefined,
    author: { "@type": post.authorName ? "Person" : "Organization", name: post.authorName ?? settings.blogname },
    publisher: {
      "@type": "Organization",
      name: settings.blogname,
      logo: { "@type": "ImageObject", url: `${siteUrl}/uploads/2022/04/CluckFarming.png` },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 lg:grid-cols-[minmax(0,1fr)_300px]">
        <article className="min-w-0">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-orange">
            <Link href={`/category/${post.category}`}>{post.categoryName ?? post.category}</Link>
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold leading-tight sm:text-4xl">{post.title}</h1>
          <p className="mt-3 text-sm text-muted">
            {formatDate(post.publishedAt)}
            {post.authorName && <> · By {post.authorName}</>}
          </p>
          {post.coverImage && (
            <div className="relative my-8 aspect-[16/9] overflow-hidden rounded-2xl bg-brand-green/10">
              <Image
                src={post.coverImage}
                alt={post.coverImageAlt || post.title}
                fill
                priority
                sizes="(min-width: 1024px) 760px, 100vw"
                className="object-cover"
              />
            </div>
          )}
          <TableOfContents items={toc} />
          <Markdown products={products}>{post.content}</Markdown>
          {post.tags.length > 0 && (
            <p className="mt-10 flex flex-wrap gap-2 text-sm">
              {post.tags.map((t) => (
                <Link key={t.slug} href={`/tag/${t.slug}`} className="rounded-full bg-black/5 px-3 py-1 hover:bg-brand-green hover:text-white">
                  #{t.name}
                </Link>
              ))}
            </p>
          )}
        </article>
        <WidgetArea widgets={sidebar} className="flex flex-col gap-6 lg:sticky lg:top-6 lg:self-start" />
      </div>
      {related.length > 0 && (
        <section className="mx-auto max-w-6xl px-4">
          <h2 className="mb-6 font-serif text-2xl font-bold">More on {(post.categoryName ?? "this topic").toLowerCase()}</h2>
          <PostGrid posts={related} />
        </section>
      )}
    </>
  );
}

export default function PostPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="mx-auto h-[60vh] max-w-3xl animate-pulse px-4 py-12" />}>
      <Article params={params} />
    </Suspense>
  );
}
