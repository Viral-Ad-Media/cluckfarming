import Image from "next/image";
import Link from "next/link";
import { CoverImage, PostGrid, PostMeta } from "@/components/post-card";
import { getReadingTimes } from "@/lib/blog";
import { categoryLabel, getPublishedPosts, postUrl, type PostSummary } from "@/lib/posts";

/** One-line pitches for each topic. Topics without one get a generic line. */
const TOPIC_BLURBS: Record<string, string> = {
  breeds: "Layers, dual-purpose birds, bantams and show-stoppers, and how to pick the right ones for you.",
  feed: "Rations, treats, homemade mixes and organic picks to keep your flock laying and healthy.",
  housing: "Coops, brooders, runs and ventilation that keep birds dry, safe and comfortable all year.",
  "poultry-farming": "The bigger picture: commercial flocks, welfare, and running poultry as a business.",
  general: "Getting started, myths, fun facts and everything else about life with chickens.",
};

export function topicBlurb(slug: string) {
  return TOPIC_BLURBS[slug] ?? `Our guides on ${categoryLabel(slug).toLowerCase()}.`;
}

type Topic = { slug: string; label: string; count: number; cover: string | null };

function topicsFrom(posts: PostSummary[]): Topic[] {
  const map = new Map<string, Topic>();
  for (const p of posts) {
    const t = map.get(p.category) ?? { slug: p.category, label: categoryLabel(p.category, p.categoryName), count: 0, cover: null };
    t.count += 1;
    t.cover ??= p.coverImage;
    map.set(p.category, t);
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
}

/* ---------- Pieces ---------- */

function CategoryNav({ topics, total, active }: { topics: Topic[]; total: number; active?: string }) {
  const pill = (isActive: boolean) =>
    `inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
      isActive
        ? "bg-ink text-white shadow-md"
        : "bg-white text-ink ring-1 ring-black/10 hover:ring-brand-green hover:text-brand-green-dark"
    }`;
  const count = (n: number, isActive: boolean) => (
    <span className={`rounded-full px-1.5 text-xs ${isActive ? "bg-white/20" : "bg-black/5 text-muted"}`}>{n}</span>
  );
  return (
    <nav aria-label="Guide topics" className="sticky top-0 z-30 border-y border-black/5 bg-cream/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-3 [scrollbar-width:none]">
        <Link href="/blog" className={pill(!active)} aria-current={!active ? "page" : undefined}>
          All guides {count(total, !active)}
        </Link>
        {topics.map((t) => (
          <Link
            key={t.slug}
            href={`/category/${t.slug}`}
            className={pill(active === t.slug)}
            aria-current={active === t.slug ? "page" : undefined}
          >
            {t.label} {count(t.count, active === t.slug)}
          </Link>
        ))}
      </div>
    </nav>
  );
}

function FeaturedPost({ post, minutes }: { post: PostSummary; minutes?: number }) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-3xl bg-ink text-white shadow-xl shadow-ink/10">
      <div className="relative aspect-[16/9] overflow-hidden">
        <CoverImage src={post.coverImage} alt={post.coverImageAlt} priority sizes="(min-width: 1024px) 760px, 100vw" />
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink to-transparent" />
        <span className="absolute left-5 top-5 inline-flex items-center gap-1.5 rounded-full bg-brand-orange px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow">
          <span aria-hidden>★</span> Featured
        </span>
      </div>
      <div className="flex flex-1 flex-col p-6 pt-2 sm:p-8 sm:pt-3">
        <p className="relative z-10 text-[11px] font-bold uppercase tracking-wider text-brand-orange">
          <Link href={`/category/${post.category}`} className="hover:text-white">{categoryLabel(post.category, post.categoryName)}</Link>
        </p>
        <h2 className="mt-2 max-w-2xl font-serif text-2xl font-bold leading-tight text-balance sm:text-4xl">
          <Link href={postUrl(post)} className="after:absolute after:inset-0">
            {post.title}
          </Link>
        </h2>
        <p className="mt-3 line-clamp-2 max-w-xl text-white/75 sm:text-lg">{post.excerpt}</p>
        <div className="mt-auto flex flex-wrap items-center gap-4 pt-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-ink transition group-hover:bg-brand-green group-hover:text-white">
            Read the guide <span aria-hidden className="transition group-hover:translate-x-1">→</span>
          </span>
          <PostMeta date={post.publishedAt} minutes={minutes} className="text-white/60" />
        </div>
      </div>
    </article>
  );
}

function SpotlightPost({ post, minutes, rank }: { post: PostSummary; minutes?: number; rank: number }) {
  return (
    <article className="group relative flex gap-4 rounded-2xl bg-white p-3 ring-1 ring-black/5 transition hover:shadow-lg hover:shadow-brand-green/10 lg:flex-1 lg:flex-col lg:p-0 lg:overflow-hidden">
      <div className="relative aspect-square w-28 shrink-0 overflow-hidden rounded-xl bg-brand-green/10 sm:w-36 lg:aspect-[16/9] lg:w-full lg:rounded-none">
        <CoverImage src={post.coverImage} alt={post.coverImageAlt} sizes="(min-width: 1024px) 380px, 144px" />
        <span className="absolute left-2 top-2 grid size-8 place-items-center rounded-full bg-brand-orange font-serif text-sm font-bold text-white lg:left-4 lg:top-4">
          {rank}
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 lg:p-5 lg:pt-1">
        <p className="text-[11px] font-bold uppercase tracking-wider text-brand-orange-dark">{categoryLabel(post.category, post.categoryName)}</p>
        <h3 className="font-serif text-lg font-bold leading-snug text-balance">
          <Link href={postUrl(post)} className="after:absolute after:inset-0 group-hover:text-brand-green-dark">
            {post.title}
          </Link>
        </h3>
        <PostMeta date={post.publishedAt} minutes={minutes} />
      </div>
    </article>
  );
}

function TopicTiles({ topics, exclude }: { topics: Topic[]; exclude?: string }) {
  const shown = topics.filter((t) => t.slug !== exclude);
  if (shown.length === 0) return null;
  return (
    <section className="mx-auto mt-20 max-w-6xl px-4">
      <div className="mb-8 max-w-2xl">
        <p className="text-sm font-bold uppercase tracking-widest text-brand-orange">Explore by topic</p>
        <h2 className="mt-1 font-serif text-3xl font-bold">{exclude ? "Keep exploring" : "Find your next read"}</h2>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
        {shown.map((t) => (
          <Link
            key={t.slug}
            href={`/category/${t.slug}`}
            className="group relative isolate flex min-h-52 flex-col justify-end overflow-hidden rounded-2xl bg-brand-green-dark p-5 text-white"
          >
            {t.cover && (
              <Image
                src={t.cover}
                alt=""
                fill
                sizes="(min-width: 1024px) 280px, (min-width: 640px) 50vw, 100vw"
                className="-z-10 object-cover opacity-30 grayscale transition duration-500 group-hover:scale-105 group-hover:opacity-20"
              />
            )}
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-green-dark via-brand-green-dark/70 to-brand-green/20" />
            <p className="text-xs font-semibold text-white/75">
              {t.count} {t.count === 1 ? "guide" : "guides"}
            </p>
            <h3 className="font-serif text-xl font-bold">{t.label}</h3>
            <p className="mt-1 line-clamp-2 text-sm text-white/80">{topicBlurb(t.slug)}</p>
            <span className="mt-3 text-sm font-bold text-white/90 group-hover:text-white">
              Browse <span aria-hidden className="inline-block transition group-hover:translate-x-1">→</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ---------- Page body ---------- */

/** Listing body shared by /blog and /category/[slug]. */
export async function BlogIndex({ category }: { category?: string }) {
  const [all, minutes] = await Promise.all([getPublishedPosts(), getReadingTimes()]);
  const topics = topicsFrom(all);
  const list = category ? all.filter((p) => p.category === category) : all;

  const [featured, ...others] = list;
  const spotlight = others.length >= 4 ? others.slice(0, 2) : [];
  const rest = others.slice(spotlight.length);

  return (
    <>
      <CategoryNav topics={topics} total={all.length} active={category} />

      <div className="mx-auto max-w-6xl px-4 pt-8">
        {!featured ? (
          <p className="rounded-2xl bg-white p-10 text-center text-muted ring-1 ring-black/5">
            No guides here yet. Check back soon.
          </p>
        ) : (
          <div className={`grid gap-6 ${spotlight.length ? "lg:grid-cols-[1.75fr_1fr]" : ""}`}>
            <FeaturedPost post={featured} minutes={minutes[featured.id]} />
            {spotlight.length > 0 && (
              <div className="flex flex-col gap-4 lg:gap-6">
                <p className="text-sm font-bold uppercase tracking-widest text-brand-orange lg:hidden">Also new</p>
                {spotlight.map((p, i) => (
                  <SpotlightPost key={p.id} post={p} minutes={minutes[p.id]} rank={i + 2} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {rest.length > 0 && (
        <section className="mx-auto mt-16 max-w-6xl px-4">
          <div className="mb-8 flex items-end justify-between gap-4 border-b border-black/10 pb-4">
            <h2 className="font-serif text-3xl font-bold">
              {category ? `More on ${(topics.find((t) => t.slug === category)?.label ?? categoryLabel(category)).toLowerCase()}` : "Latest guides"}
            </h2>
            <p className="shrink-0 text-sm text-muted">
              {list.length} {list.length === 1 ? "guide" : "guides"}
            </p>
          </div>
          <PostGrid posts={rest} minutes={minutes} />
        </section>
      )}

      <TopicTiles topics={topics} exclude={category} />
    </>
  );
}

export function BlogIndexSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-20">
      <div className="grid gap-6 lg:grid-cols-[1.75fr_1fr]">
        <div className="h-[560px] animate-pulse rounded-3xl bg-black/5" />
        <div className="hidden flex-col gap-6 lg:flex">
          <div className="flex-1 animate-pulse rounded-2xl bg-black/5" />
          <div className="flex-1 animate-pulse rounded-2xl bg-black/5" />
        </div>
      </div>
    </div>
  );
}

/** Big intro band at the top of the listing pages. */
export function BlogHeader({ eyebrow, title, intro }: { eyebrow: string; title: string; intro: string }) {
  return (
    <header className="relative overflow-hidden bg-white">
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.06] [background-image:radial-gradient(var(--color-brand-green)_1.5px,transparent_1.5px)] [background-size:22px_22px]"
      />
      <div aria-hidden className="absolute -right-24 -top-24 size-80 rounded-full bg-brand-orange/15 blur-3xl" />
      <div aria-hidden className="absolute -bottom-32 left-1/3 size-80 rounded-full bg-brand-green/15 blur-3xl" />
      <div className="relative mx-auto max-w-6xl px-4 py-14 sm:py-20">
        <p className="inline-flex items-center gap-2 rounded-full bg-brand-green/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-brand-green-dark">
          <span aria-hidden className="size-1.5 rounded-full bg-brand-green" />
          {eyebrow}
        </p>
        <h1 className="mt-4 max-w-3xl font-serif text-4xl font-bold leading-[1.1] text-balance sm:text-6xl">{title}</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">{intro}</p>
      </div>
    </header>
  );
}
