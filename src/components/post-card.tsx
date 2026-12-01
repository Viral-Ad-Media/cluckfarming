import Image from "next/image";
import Link from "next/link";
import { categoryLabel, postUrl, type PostSummary } from "@/lib/posts";

export function formatDate(d: Date, month: "long" | "short" = "long") {
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month,
    day: "numeric",
    timeZone: "UTC",
  });
}

/** Small "Apr 12, 2022 · 6 min read" line used on cards and the post header. */
export function PostMeta({
  date,
  minutes,
  className = "",
}: {
  date: Date;
  minutes?: number;
  className?: string;
}) {
  return (
    <p className={`flex flex-wrap items-center gap-x-2 text-xs text-muted ${className}`}>
      <time dateTime={date.toISOString()}>{formatDate(date, "short")}</time>
      {minutes ? (
        <>
          <span aria-hidden className="size-1 rounded-full bg-current opacity-50" />
          <span>{minutes} min read</span>
        </>
      ) : null}
    </p>
  );
}

export function CategoryChip({ slug, label, onImage = false }: { slug: string; label?: string | null; onImage?: boolean }) {
  return (
    <Link
      href={`/category/${slug}`}
      className={
        onImage
          ? "inline-flex items-center rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-green-dark shadow-sm backdrop-blur hover:bg-white"
          : "inline-flex items-center rounded-full bg-brand-orange/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-orange-dark hover:bg-brand-orange/20"
      }
    >
      {categoryLabel(slug, label)}
    </Link>
  );
}

export function CoverImage({
  src,
  alt = "",
  sizes,
  priority = false,
  className = "",
}: {
  src: string | null;
  alt?: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return src ? (
    <Image
      src={src}
      alt={alt}
      fill
      priority={priority}
      sizes={sizes}
      className={`object-cover transition duration-500 group-hover:scale-[1.04] ${className}`}
    />
  ) : (
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,var(--color-brand-green)_0,var(--color-brand-green-dark)_70%)]" />
  );
}

export function PostCard({ post, minutes }: { post: PostSummary; minutes?: number }) {
  const href = postUrl(post);
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-black/5 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-green/10">
      <div className="relative aspect-[4/3] overflow-hidden bg-brand-green/10">
        <CoverImage src={post.coverImage} alt={post.coverImageAlt} sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" />
        <div className="absolute left-4 top-4 z-10">
          <CategoryChip slug={post.category} label={post.categoryName} onImage />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-6">
        <h3 className="font-serif text-xl font-bold leading-snug text-balance">
          <Link href={href} className="after:absolute after:inset-0 group-hover:text-brand-green-dark">
            {post.title}
          </Link>
        </h3>
        <p className="line-clamp-3 text-[15px] leading-relaxed text-muted">{post.excerpt}</p>
        <div className="mt-auto flex items-center justify-between pt-3">
          <PostMeta date={post.publishedAt} minutes={minutes} />
          <span
            aria-hidden
            className="grid size-8 place-items-center rounded-full bg-brand-green/10 text-brand-green-dark transition group-hover:bg-brand-green group-hover:text-white"
          >
            →
          </span>
        </div>
      </div>
    </article>
  );
}

export function PostGrid({
  posts,
  minutes = {},
}: {
  posts: PostSummary[];
  minutes?: Record<number, number>;
}) {
  if (posts.length === 0) {
    return <p className="text-muted">No guides here yet.</p>;
  }
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
      {posts.map((p) => (
        <PostCard key={p.id} post={p} minutes={minutes[p.id]} />
      ))}
    </div>
  );
}

export function GridSkeleton() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-96 animate-pulse rounded-2xl bg-black/5" />
      ))}
    </div>
  );
}
