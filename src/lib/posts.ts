import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { categories, postTags, posts, tags, user, type Post } from "@/db/schema";

export const POSTS_TAG = "posts";
export const TAXONOMY_TAG = "taxonomy";

/** Keeps the old WordPress permalink shape: /2022/04/12/egg-laying-chickens */
/** Fallback names for the starter categories; the categories table is the source of truth. */
const DEFAULT_CATEGORY_LABELS: Record<string, string> = {
  general: "General",
  breeds: "Chicken Breeds",
  feed: "Feed & Nutrition",
  housing: "Coops & Housing",
  "poultry-farming": "Poultry Farming",
};

/** A category's display name: the name from the database when known. */
export function categoryLabel(slug: string, name?: string | null) {
  return name || DEFAULT_CATEGORY_LABELS[slug] || slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function postUrl(p: Pick<Post, "slug" | "publishedAt"> & { type?: Post["type"] }) {
  if (p.type === "page") return `/${p.slug}`;
  const d = p.publishedAt;
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `/${yyyy}/${mm}/${dd}/${p.slug}`;
}

export type PostSummary = Pick<
  Post,
  "id" | "slug" | "title" | "excerpt" | "coverImage" | "coverImageAlt" | "category" | "publishedAt"
> & { categoryName: string | null };

const summaryColumns = {
  id: posts.id,
  slug: posts.slug,
  title: posts.title,
  excerpt: posts.excerpt,
  coverImage: posts.coverImage,
  coverImageAlt: posts.coverImageAlt,
  category: posts.category,
  categoryName: categories.name,
  publishedAt: posts.publishedAt,
};

export async function getCategories() {
  "use cache";
  cacheTag(TAXONOMY_TAG);
  cacheLife("hours");
  return db.select().from(categories).orderBy(asc(categories.name));
}

export async function getCategory(slug: string) {
  "use cache";
  cacheTag(TAXONOMY_TAG);
  cacheLife("hours");
  const [row] = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
  return row ?? null;
}

export async function getPublishedPosts(category?: string): Promise<PostSummary[]> {
  "use cache";
  cacheTag(POSTS_TAG);
  cacheTag(TAXONOMY_TAG);
  cacheLife("days");
  const base = and(eq(posts.status, "published"), eq(posts.type, "post"));
  return db
    .select(summaryColumns)
    .from(posts)
    .leftJoin(categories, eq(categories.slug, posts.category))
    .where(category ? and(base, eq(posts.category, category)) : base)
    .orderBy(desc(posts.publishedAt));
}

export async function getPublishedPost(slug: string, type: Post["type"] = "post") {
  "use cache";
  cacheTag(POSTS_TAG);
  cacheTag(TAXONOMY_TAG);
  cacheLife("days");
  const [row] = await db
    .select({ post: posts, categoryName: categories.name, authorName: user.name })
    .from(posts)
    .leftJoin(categories, eq(categories.slug, posts.category))
    .leftJoin(user, eq(user.id, posts.authorId))
    .where(and(eq(posts.slug, slug), eq(posts.status, "published"), eq(posts.type, type)))
    .limit(1);
  if (!row) return null;
  const postTagRows = await db
    .select({ slug: tags.slug, name: tags.name })
    .from(postTags)
    .innerJoin(tags, eq(tags.id, postTags.tagId))
    .where(eq(postTags.postId, row.post.id))
    .orderBy(asc(tags.name));
  return { ...row.post, categoryName: row.categoryName, authorName: row.authorName, tags: postTagRows };
}

export async function getPublishedPages() {
  "use cache";
  cacheTag(POSTS_TAG);
  cacheLife("hours");
  return db
    .select({ slug: posts.slug, title: posts.title, publishedAt: posts.publishedAt, type: posts.type })
    .from(posts)
    .where(and(eq(posts.status, "published"), eq(posts.type, "page")))
    .orderBy(asc(posts.title));
}

export async function getTag(slug: string) {
  "use cache";
  cacheTag(TAXONOMY_TAG);
  cacheLife("hours");
  const [row] = await db.select().from(tags).where(eq(tags.slug, slug)).limit(1);
  return row ?? null;
}

export async function getPublishedPostsByTag(tagSlug: string): Promise<PostSummary[]> {
  "use cache";
  cacheTag(POSTS_TAG);
  cacheTag(TAXONOMY_TAG);
  cacheLife("hours");
  return db
    .select(summaryColumns)
    .from(posts)
    .innerJoin(postTags, eq(postTags.postId, posts.id))
    .innerJoin(tags, eq(tags.id, postTags.tagId))
    .leftJoin(categories, eq(categories.slug, posts.category))
    .where(and(eq(tags.slug, tagSlug), eq(posts.status, "published"), eq(posts.type, "post")))
    .orderBy(desc(posts.publishedAt));
}
