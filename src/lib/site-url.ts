/**
 * The public site's canonical origin, with no trailing slash. Sitemap, robots.txt,
 * canonical tags and structured data are all built from it, so it must be the address
 * that answers with a 200 and does not redirect (on Vercel the apex cluckfarming.com
 * redirects to www).
 *
 * NEXT_PUBLIC_SITE_URL can override it, but on the production deployment a *.vercel.app
 * value is ignored: production was set to https://cluckfarming.vercel.app, which put
 * that address in the sitemap and robots.txt, and Search Console rejects a sitemap whose
 * URLs are on another host.
 */
const PRODUCTION_URL = "https://www.cluckfarming.com";

function resolveSiteUrl() {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
  const isProduction = (process.env.VERCEL_ENV ?? process.env.NEXT_PUBLIC_VERCEL_ENV) === "production";
  if (isProduction) {
    let host = "";
    try {
      host = raw ? new URL(raw).host : "";
    } catch {
      host = "";
    }
    if (!host || host.endsWith(".vercel.app") || host === "cluckfarming.com") return PRODUCTION_URL;
  }
  return raw || "http://localhost:3000";
}

export const SITE_URL = resolveSiteUrl();

export const SITE_HOST = new URL(SITE_URL).host;
