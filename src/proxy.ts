import { getSessionCookie } from "better-auth/cookies";
import { eq, sql } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/db";
import { redirects } from "@/db/schema";

/**
 * 1. Fast redirect to sign-in for /admin without a session cookie. Only a
 *    convenience: every admin page and server action verifies the session.
 * 2. The Redirections manager: rules from the redirects table, cached in
 *    memory for 30 seconds per server instance.
 */
type Rule = { id: number; destination: string; code: number };
let cache: { at: number; rules: Map<string, Rule> } | null = null;

async function rules() {
  if (cache && Date.now() - cache.at < 30_000) return cache.rules;
  try {
    const rows = await db
      .select({ id: redirects.id, source: redirects.source, destination: redirects.destination, code: redirects.code })
      .from(redirects)
      .where(eq(redirects.enabled, true));
    cache = { at: Date.now(), rules: new Map(rows.map((r) => [normalize(r.source), r])) };
  } catch {
    // Table missing (before the first migration) or DB down: never block the site.
    cache = { at: Date.now(), rules: new Map() };
  }
  return cache.rules;
}

function normalize(path: string) {
  const p = path.trim().toLowerCase().replace(/\/+$/, "");
  return p === "" ? "/" : p;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!getSessionCookie(request)) {
      return NextResponse.redirect(new URL("/sign-in", request.url));
    }
    return NextResponse.next();
  }

  const rule = (await rules()).get(normalize(decodeURIComponent(pathname)));
  if (!rule) return NextResponse.next();

  void db
    .update(redirects)
    .set({ hits: sql`${redirects.hits} + 1`, lastHitAt: new Date() })
    .where(eq(redirects.id, rule.id))
    .catch(() => {});

  if (rule.code === 410) {
    return new NextResponse("This page has been permanently removed.", { status: 410 });
  }
  const target = new URL(rule.destination || "/", request.url);
  if (target.origin === request.nextUrl.origin && target.pathname === pathname) return NextResponse.next();
  return NextResponse.redirect(target, rule.code);
}

export const config = {
  matcher: ["/((?!_next/|api/|media/|uploads/|favicon|icon|robots.txt|sitemap.xml|.*\\.(?:png|jpe?g|webp|gif|svg|ico|css|js|txt|xml)$).*)"],
};

