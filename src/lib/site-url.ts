/**
 * The public site's canonical origin, e.g. "https://www.cluckfarming.com",
 * with no trailing slash. Sitemap, robots.txt, canonical tags and structured
 * data are all built from it, so it must be the address that answers with a
 * 200 and does not redirect (on Vercel the apex cluckfarming.com redirects to
 * www). Set it with NEXT_PUBLIC_SITE_URL.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");

export const SITE_HOST = new URL(SITE_URL).host;
