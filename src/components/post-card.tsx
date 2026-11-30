import Image from "next/image";
import Link from "next/link";
import { postUrl, type PostSummary } from "@/lib/posts";

export function formatDate(d: Date) {
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function PostCard({ post }: { post: PostSummary }) {
  const href = postUrl(post);
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-black/5 transition hover:shadow-md">
      <Link href={href} className="relative block aspect-[16/10] overflow-hidden bg-brand-green/10">
        {post.coverImage && (
          <Image
            src={post.coverImage}
            alt={post.coverImageAlt || post.title}
            fill
            sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition duration-300 group-hover:scale-105"
          />
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand-orange">
          <Link href={`/category/${post.category}`}>{post.categoryName ?? post.category}</Link>
        </p>
        <h3 className="font-serif text-lg font-bold leading-snug">
          <Link href={href} className="hover:text-brand-green">{post.title}</Link>
        </h3>
        <p className="line-clamp-3 text-sm text-muted">{post.excerpt}</p>
        <p className="mt-auto pt-2 text-xs text-muted">{formatDate(post.publishedAt)}</p>
      </div>
    </article>
  );
}

export function PostGrid({ posts }: { posts: PostSummary[] }) {
  if (posts.length === 0) {
    return <p className="text-muted">No guides here yet.</p>;
  }
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
    </div>
  );
}

export function GridSkeleton() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-80 animate-pulse rounded-xl bg-black/5" />
      ))}
    </div>
  );
}
