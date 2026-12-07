import type { MetadataRoute } from "next";
import { and, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { posts, redirects } from "@/db/schema";
import { getCategories, POSTS_TAG, postUrl } from "@/lib/posts";
import { SITE_URL } from "@/lib/site-url";

/**
 * Only URLs that answer 200 and are meant to be indexed belong here. Google
 * reports "Page with redirect" for any sitemap URL that redirects, so leave
 * out posts that are noindex, that point their canonical somewhere else, or
 * whose path is the source of a rule in the Redirections manager.
 */
async function indexablePosts() {
  "use cache";
  cacheTag(POSTS_TAG);
  cacheLife("hours");
  return db
    .select({
      slug: posts.slug,
      type: posts.type,
      publishedAt: posts.publishedAt,
      updatedAt: posts.updatedAt,
      canonicalUrl: posts.canonicalUrl,
    })
    .from(posts)
    .where(and(eq(posts.status, "published"), eq(posts.noindex, false)));
}

async function redirectedPaths() {
  "use cache";
  cacheLife("minutes");
  try {
    const rows = await db.select({ source: redirects.source }).from(redirects).where(eq(redirects.enabled, true));
    return new Set(rows.map((r) => normalize(r.source)));
  } catch {
    return new Set<string>();
  }
}

function normalize(path: string) {
  const p = path.trim().toLowerCase().replace(/\/+$/, "");
  return p === "" ? "/" : p;
}

/** True when a post's custom canonical URL is its own permalink (or unset). */
function canonicalIsSelf(canonicalUrl: string, path: string) {
  if (!canonicalUrl) return true;
  try {
    const u = new URL(canonicalUrl, SITE_URL);
    return u.origin === new URL(SITE_URL).origin && normalize(u.pathname) === normalize(path);
  } catch {
    return false;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [rows, cats, redirected] = await Promise.all([indexablePosts(), getCategories(), redirectedPaths()]);
  const keep = (path: string) => !redirected.has(normalize(path));

  const entries: MetadataRoute.Sitemap = [];
  for (const path of ["/", "/blog"]) if (keep(path)) entries.push({ url: `${SITE_URL}${path}` });

  for (const p of rows.filter((r) => r.type === "page")) {
    const path = postUrl(p);
    if (keep(path) && canonicalIsSelf(p.canonicalUrl, path)) entries.push({ url: `${SITE_URL}${path}`, lastModified: p.updatedAt });
  }

  for (const c of cats) {
    const path = `/category/${c.slug}`;
    if (keep(path)) entries.push({ url: `${SITE_URL}${path}` });
  }

  const postRows = rows
    .filter((r) => r.type === "post")
    .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
  for (const p of postRows) {
    const path = postUrl(p);
    if (keep(path) && canonicalIsSelf(p.canonicalUrl, path)) entries.push({ url: `${SITE_URL}${path}`, lastModified: p.updatedAt });
  }
  return entries;
}
