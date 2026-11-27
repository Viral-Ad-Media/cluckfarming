import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { GridSkeleton, PostGrid } from "@/components/post-card";
import { CATEGORIES, getPublishedPosts } from "@/lib/posts";

async function Latest() {
  const posts = await getPublishedPosts();
  return <PostGrid posts={posts.slice(0, 6)} />;
}

export default function Home() {
  return (
    <>
      <section className="relative isolate overflow-hidden bg-ink">
        <Image
          src="/uploads/2022/04/group-of-free-range-chickens-foraging-in-meadow-grass.jpg"
          alt="Free-range chickens foraging in a meadow"
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover opacity-45"
        />
        <div className="mx-auto max-w-6xl px-4 py-24 sm:py-32">
          <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-brand-orange">
            Backyard flocks to small farms
          </p>
          <h1 className="max-w-2xl font-serif text-4xl font-bold leading-tight text-white sm:text-5xl">
            Raise healthier, happier chickens.
          </h1>
          <p className="mt-4 max-w-xl text-lg text-white/85">
            Plain-spoken guides on breeds, feed, coops and flock care, written for
            people who actually keep birds.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/blog" className="rounded-full bg-brand-orange px-6 py-3 font-semibold text-white hover:bg-brand-orange-dark">
              Read the guides
            </Link>
            <Link href="/category/breeds" className="rounded-full bg-white/10 px-6 py-3 font-semibold text-white ring-1 ring-white/40 hover:bg-white/20">
              Choose a breed
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-14">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="font-serif text-2xl font-bold">Latest guides</h2>
          <Link href="/blog" className="text-sm font-semibold text-brand-green hover:underline">
            See all
          </Link>
        </div>
        <Suspense fallback={<GridSkeleton />}>
          <Latest />
        </Suspense>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-14">
        <h2 className="mb-6 font-serif text-2xl font-bold">Browse by topic</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(CATEGORIES)
            .filter(([slug]) => slug !== "general")
            .map(([slug, label]) => (
              <Link
                key={slug}
                href={`/category/${slug}`}
                className="rounded-xl bg-brand-green px-5 py-6 font-serif text-lg font-bold text-white hover:bg-brand-green-dark"
              >
                {label}
              </Link>
            ))}
        </div>
      </section>
    </>
  );
}
