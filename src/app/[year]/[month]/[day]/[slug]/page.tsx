import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { Markdown } from "@/components/markdown";
import { formatDate, PostGrid } from "@/components/post-card";
import { categoryLabel, getPublishedPost, getPublishedPosts, postUrl } from "@/lib/posts";

type Props = PageProps<"/[year]/[month]/[day]/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: postUrl(post) },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      publishedTime: post.publishedAt.toISOString(),
      images: post.coverImage ? [post.coverImage] : undefined,
    },
  };
}

async function Article({ params }: { params: Props["params"] }) {
  const { year, month, day, slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) notFound();

  const canonical = postUrl(post);
  if (canonical !== `/${year}/${month}/${day}/${slug}`) permanentRedirect(canonical);

  const related = (await getPublishedPosts(post.category))
    .filter((p) => p.id !== post.id)
    .slice(0, 3);

  return (
    <>
      <article className="mx-auto max-w-3xl px-4 py-12">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-orange">
          <Link href={`/category/${post.category}`}>{categoryLabel(post.category)}</Link>
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold leading-tight sm:text-4xl">{post.title}</h1>
        <p className="mt-3 text-sm text-muted">{formatDate(post.publishedAt)}</p>
        {post.coverImage && (
          <div className="relative my-8 aspect-[16/9] overflow-hidden rounded-2xl bg-brand-green/10">
            <Image src={post.coverImage} alt="" fill priority sizes="(min-width: 768px) 768px, 100vw" className="object-cover" />
          </div>
        )}
        <Markdown>{post.content}</Markdown>
      </article>
      {related.length > 0 && (
        <section className="mx-auto max-w-6xl px-4">
          <h2 className="mb-6 font-serif text-2xl font-bold">More on {categoryLabel(post.category).toLowerCase()}</h2>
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
