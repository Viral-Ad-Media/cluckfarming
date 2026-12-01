import type { MetadataRoute } from "next";
import { getCategories, getPublishedPages, getPublishedPosts, postUrl } from "@/lib/posts";

const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, pages, cats] = await Promise.all([getPublishedPosts(), getPublishedPages(), getCategories()]);
  return [
    { url: `${base}/` },
    { url: `${base}/blog` },
    ...pages.map((p) => ({ url: `${base}${postUrl(p)}` })),
    ...cats.map((c) => ({ url: `${base}/category/${c.slug}` })),
    ...posts.map((p) => ({ url: `${base}${postUrl(p)}`, lastModified: p.publishedAt })),
  ];
}
