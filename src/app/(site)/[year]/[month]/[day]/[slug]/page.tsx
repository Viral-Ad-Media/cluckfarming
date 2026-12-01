import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { topicBlurb } from "@/components/blog/blog-index";
import { ReadingProgress } from "@/components/blog/reading-progress";
import { ShareLinks } from "@/components/blog/share-links";
import { Markdown } from "@/components/markdown";
import { formatDate, PostGrid } from "@/components/post-card";
import { TableOfContents } from "@/components/toc";
import { WidgetArea } from "@/components/widgets";
import { productIdsIn } from "@/lib/affiliate";
import { extractToc } from "@/lib/blocks";
import { getReadingTimes, readingMinutes } from "@/lib/blog";
import { categoryLabel, getPublishedPost, getPublishedPosts, postUrl, type PostSummary } from "@/lib/posts";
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

function PrevNext({ newer, older }: { newer?: PostSummary; older?: PostSummary }) {
  if (!newer && !older) return null;
  const card = (p: PostSummary, label: string, align: string) => (
    <Link
      href={postUrl(p)}
      className={`group flex flex-col gap-1 rounded-2xl bg-white p-5 ring-1 ring-black/5 transition hover:ring-brand-green ${align}`}
    >
      <span className="text-xs font-bold uppercase tracking-wider text-brand-orange-dark">{label}</span>
      <span className="font-serif text-lg font-bold leading-snug group-hover:text-brand-green-dark">{p.title}</span>
    </Link>
  );
  return (
    <nav aria-label="More guides" className="mt-12 grid gap-4 sm:grid-cols-2">
      {older ? card(older, "← Previous guide", "") : <span />}
      {newer && card(newer, "Next guide →", "sm:text-right")}
    </nav>
  );
}

async function Article({ params }: { params: Props["params"] }) {
  const { year, month, day, slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) notFound();

  const canonical = postUrl(post);
  if (canonical !== `/${year}/${month}/${day}/${slug}`) permanentRedirect(canonical);

  const [all, minutes, products, { sidebar }, settings] = await Promise.all([
    getPublishedPosts(),
    getReadingTimes(),
    getProductsByIds(productIdsIn(post.content)),
    getMenusAndWidgets(),
    getSettings(),
  ]);
  const index = all.findIndex((p) => p.id === post.id);
  const newer = index > 0 ? all[index - 1] : undefined;
  const older = index >= 0 ? all[index + 1] : undefined;
  const sameTopic = all.filter((p) => p.id !== post.id && p.category === post.category);
  const related = [...sameTopic, ...all.filter((p) => p.id !== post.id && p.category !== post.category)].slice(0, 3);

  const label = categoryLabel(post.category, post.categoryName);
  const url = new URL(canonical, siteUrl).toString();
  const image = post.coverImage ? new URL(post.coverImage, siteUrl).toString() : null;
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
      <ReadingProgress targetId="post-body" />

      <header className="relative overflow-hidden bg-white">
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.06] [background-image:radial-gradient(var(--color-brand-green)_1.5px,transparent_1.5px)] [background-size:22px_22px]"
        />
        <div aria-hidden className="absolute -right-24 -top-24 size-80 rounded-full bg-brand-orange/15 blur-3xl" />
        <div className={`relative mx-auto max-w-4xl px-4 pt-10 text-center sm:pt-14 ${post.coverImage ? "pb-36 sm:pb-52" : "pb-14"}`}>
          <nav aria-label="Breadcrumb" className="flex items-center justify-center gap-2 text-sm text-muted">
            <Link href="/blog" className="hover:text-brand-green-dark">Guides</Link>
            <span aria-hidden>/</span>
            <Link
              href={`/category/${post.category}`}
              className="rounded-full bg-brand-orange/10 px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-brand-orange-dark hover:bg-brand-orange/20"
            >
              {label}
            </Link>
          </nav>
          <h1 className="mx-auto mt-5 max-w-3xl font-serif text-4xl font-bold leading-[1.1] text-balance sm:text-5xl lg:text-6xl">
            {post.title}
          </h1>
          {post.excerpt && (
            <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-muted sm:text-xl">{post.excerpt}</p>
          )}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-muted">
            <span className="flex items-center gap-2 font-semibold text-ink">
              <span className="grid size-8 place-items-center rounded-full bg-brand-green font-serif text-xs font-bold text-white">CF</span>
              {post.authorName ?? "CluckFarming team"}
            </span>
            <span aria-hidden className="hidden size-1 rounded-full bg-current opacity-50 sm:block" />
            <time dateTime={post.publishedAt.toISOString()}>{formatDate(post.publishedAt)}</time>
            <span aria-hidden className="size-1 rounded-full bg-current opacity-50" />
            <span>{readingMinutes(post.content)} min read</span>
          </div>
        </div>
      </header>

      {post.coverImage && (
        <div className="mx-auto -mt-28 max-w-5xl px-4 sm:-mt-44">
          <div className="relative aspect-[16/9] overflow-hidden rounded-3xl bg-brand-green/10 shadow-2xl shadow-ink/20 ring-1 ring-black/5">
            <Image src={post.coverImage} alt={post.coverImageAlt || post.title} fill priority sizes="(min-width: 1024px) 1024px, 100vw" className="object-cover" />
          </div>
        </div>
      )}

      <div className="mx-auto mt-12 grid max-w-6xl gap-8 px-4 lg:grid-cols-[3.5rem_minmax(0,1fr)_280px]">
        <aside className="hidden lg:block">
          <div className="sticky top-8 flex flex-col items-center gap-3">
            <span className="text-[10px] font-bold uppercase tracking-widest text-muted">Share</span>
            <ShareLinks url={url} title={post.title} image={image} vertical />
          </div>
        </aside>

        <article id="post-body" className="post-body mx-auto w-full max-w-[70ch]">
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

          <div className="mt-14 flex flex-col gap-4 rounded-3xl bg-brand-green/5 p-6 ring-1 ring-brand-green/15 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-serif text-lg font-bold">Found this useful?</p>
              <p className="text-sm text-muted">Share it with a fellow chicken keeper.</p>
            </div>
            <ShareLinks url={url} title={post.title} image={image} />
          </div>

          <div className="mt-6 flex gap-4 rounded-3xl bg-white p-6 ring-1 ring-black/5">
            <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-green font-serif text-lg font-bold text-white">CF</span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted">Written by</p>
              <p className="font-serif text-lg font-bold">The CluckFarming team</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Practical, no-nonsense poultry advice for backyard keepers and small farms. More in{" "}
                <Link href={`/category/${post.category}`} className="font-semibold text-brand-green-dark underline decoration-brand-green/30 underline-offset-2 hover:decoration-brand-green">
                  {label}
                </Link>
                : {topicBlurb(post.category).replace(/\.$/, "").toLowerCase()}.
              </p>
            </div>
          </div>

          <PrevNext newer={newer} older={older} />
        </article>

        <WidgetArea widgets={sidebar} className="flex flex-col gap-6 lg:sticky lg:top-16 lg:self-start" />
      </div>

      {related.length > 0 && (
        <section className="mt-20 bg-brand-green/5 py-16">
          <div className="mx-auto max-w-6xl px-4">
            <div className="mb-8 flex items-end justify-between gap-4">
              <div>
                <p className="text-sm font-bold uppercase tracking-widest text-brand-orange">Keep reading</p>
                <h2 className="mt-1 font-serif text-3xl font-bold">
                  {sameTopic.length ? `More on ${label.toLowerCase()}` : "You might also like"}
                </h2>
              </div>
              <Link href="/blog" className="shrink-0 text-sm font-bold text-brand-green-dark hover:underline">
                All guides →
              </Link>
            </div>
            <PostGrid posts={related} minutes={minutes} />
          </div>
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
