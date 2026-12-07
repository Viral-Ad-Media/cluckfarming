import type { MetadataRoute } from "next";
import { getSettings } from "@/lib/settings";

import { SITE_URL } from "@/lib/site-url";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { blog_public } = await getSettings();
  return {
    rules:
      blog_public === "1"
        ? { userAgent: "*", allow: "/", disallow: ["/admin", "/sign-in", "/api/"] }
        : { userAgent: "*", disallow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
