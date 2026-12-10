import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Vercel bills each generated image variant. Keep a variant for 31 days once it has
    // been made. The default is far shorter, so the same images were regenerated all month.
    minimumCacheTTL: 2678400,
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Media uploads arrive in 3 MB pieces (see admin/_components/uploader.tsx).
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Old WordPress URLs that should keep working. Editors add more under
  // Rank Math SEO > Redirections in the dashboard.
  async redirects() {
    return [
      { source: "/general", destination: "/blog", permanent: true },
      { source: "/uncategorized", destination: "/blog", permanent: true },
      { source: "/homemade-chicken-feed-recipes", destination: "/2022/04/27/homemade-chicken-feed-recipes", permanent: true },
      { source: "/raising-chickens-5-facts", destination: "/2022/05/06/raising-chickens-5-facts", permanent: true },
      { source: "/2026/07/22/when-do-chickens-start-laying-eggs-2", destination: "/2026/04/24/when-do-chickens-start-laying-eggs", permanent: true },
      { source: "/wp-admin/:path*", destination: "/admin", permanent: false },
      { source: "/wp-login.php", destination: "/sign-in", permanent: false },
      { source: "/feed", destination: "/blog", permanent: false },
      // Old Rank Math / WordPress sitemaps still saved in Search Console.
      // Point them at the new sitemap instead of a 200 "not found" page.
      { source: "/sitemap_index.xml", destination: "/sitemap.xml", permanent: true },
      { source: "/:file((?:post|page|category|post_tag|product|local)-sitemap\\d*\\.xml)", destination: "/sitemap.xml", permanent: true },
      { source: "/:file(wp-sitemap.*\\.xml)", destination: "/sitemap.xml", permanent: true },
    ];
  },
};

export default nextConfig;
