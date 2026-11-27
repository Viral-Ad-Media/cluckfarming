import type { MetadataRoute } from "next";
import { CATEGORIES, getPublishedPosts, postUrl } from "@/lib/posts";

const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPublishedPosts();
  return [
    { url: `${base}/` },
    { url: `${base}/blog` },
    ...Object.keys(CATEGORIES).map((c) => ({ url: `${base}/category/${c}` })),
    ...posts.map((p) => ({ url: `${base}${postUrl(p)}`, lastModified: p.publishedAt })),
  ];
}
