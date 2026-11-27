import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { posts, type Post } from "@/db/schema";

export const POSTS_TAG = "posts";

export const CATEGORIES: Record<string, string> = {
  general: "General",
  breeds: "Chicken Breeds",
  feed: "Feed & Nutrition",
  housing: "Coops & Housing",
  "poultry-farming": "Poultry Farming",
};

export function categoryLabel(slug: string) {
  return CATEGORIES[slug] ?? slug.replace(/-/g, " ");
}

/** Keeps the old WordPress permalink shape: /2022/04/12/egg-laying-chickens */
export function postUrl(p: Pick<Post, "slug" | "publishedAt">) {
  const d = p.publishedAt;
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `/${yyyy}/${mm}/${dd}/${p.slug}`;
}

export type PostSummary = Pick<
  Post,
  "id" | "slug" | "title" | "excerpt" | "coverImage" | "category" | "publishedAt"
>;

const summaryColumns = {
  id: posts.id,
  slug: posts.slug,
  title: posts.title,
  excerpt: posts.excerpt,
  coverImage: posts.coverImage,
  category: posts.category,
  publishedAt: posts.publishedAt,
};

export async function getPublishedPosts(category?: string): Promise<PostSummary[]> {
  "use cache";
  cacheTag(POSTS_TAG);
  cacheLife("hours");
  const where = category
    ? and(eq(posts.status, "published"), eq(posts.category, category))
    : eq(posts.status, "published");
  return db
    .select(summaryColumns)
    .from(posts)
    .where(where)
    .orderBy(desc(posts.publishedAt));
}

export async function getPublishedPost(slug: string): Promise<Post | null> {
  "use cache";
  cacheTag(POSTS_TAG);
  cacheLife("hours");
  const [row] = await db
    .select()
    .from(posts)
    .where(and(eq(posts.slug, slug), eq(posts.status, "published")))
    .limit(1);
  return row ?? null;
}

/* Editor-only reads: never cached, always called after requireEditor(). */

export async function listAllPostsForEditor() {
  return db
    .select({ ...summaryColumns, status: posts.status, updatedAt: posts.updatedAt })
    .from(posts)
    .orderBy(desc(posts.publishedAt));
}

export async function getPostForEditor(id: number) {
  const [row] = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  return row ?? null;
}
