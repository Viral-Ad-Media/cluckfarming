import type { MetadataRoute } from "next";
import { getSettings } from "@/lib/settings";

const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { blog_public } = await getSettings();
  return {
    rules:
      blog_public === "1"
        ? { userAgent: "*", allow: "/", disallow: ["/admin", "/sign-in", "/api/"] }
        : { userAgent: "*", disallow: "/" },
    sitemap: `${base}/sitemap.xml`,
  };
}
