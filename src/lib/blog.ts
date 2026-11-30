import "server-only";
import { eq, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { POSTS_TAG } from "@/lib/posts";

const WORDS_PER_MINUTE = 220;

export function readingMinutes(text: string) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

/**
 * Reading time for every published post, keyed by post id. Word counts are
 * done in Postgres so the listing pages don't have to load every post body.
 */
export async function getReadingTimes(): Promise<Record<number, number>> {
  "use cache";
  cacheTag(POSTS_TAG);
  cacheLife("hours");
  const rows = await db
    .select({
      id: posts.id,
      words: sql<number>`coalesce(array_length(regexp_split_to_array(trim(${posts.content}), '\\s+'), 1), 0)`,
    })
    .from(posts)
    .where(eq(posts.status, "published"));
  return Object.fromEntries(
    rows.map((r) => [r.id, Math.max(1, Math.round(Number(r.words) / WORDS_PER_MINUTE))]),
  );
}
