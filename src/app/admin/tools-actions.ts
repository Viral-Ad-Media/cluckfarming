"use server";

import { ne } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { affiliateProducts, categories, postTags, posts, redirects, settings, tags } from "@/db/schema";
import { DEFAULT_DESIGN } from "@/lib/affiliate";
import { POSTS_TAG, TAXONOMY_TAG } from "@/lib/posts";
import { PRODUCTS_TAG } from "@/lib/products";
import { analyzeSeo, parseKeywords, slugify } from "@/lib/seo";
import { requireAdmin } from "@/lib/session";
import { DEFAULT_SETTINGS, SETTINGS_TAG } from "@/lib/settings";
import { safeHref } from "@/lib/site-layout";
import { parseImport } from "@/lib/transfer";

const MAX = 3.5 * 1024 * 1024;
const RESERVED_PAGE_SLUGS = ["admin", "blog", "category", "tag", "sign-in", "media", "api", "reset-password", "preview", "uploads"];
const siteHost = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "").hostname;
  } catch {
    return undefined;
  }
})();

const back = (key: "message" | "error", text: string) => redirect(`/admin/import?${key}=${encodeURIComponent(text)}`);

/** Tools > Import: a CluckFarming JSON export or a WordPress WXR file. Existing slugs are skipped, never overwritten. */
export async function importContent(form: FormData) {
  const me = await requireAdmin();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) back("error", "Choose a file to import.");
  const f = file as File;
  if (f.size > MAX) back("error", "That file is larger than 3.5 MB. Split the WordPress export by post type or date range and import each part.");
  const publish = form.get("keep_status") === "on";
  let bundle;
  try {
    bundle = parseImport(f.name, await f.text());
  } catch (e) {
    back("error", e instanceof Error ? e.message : "The file couldn't be read.");
  }
  const b = bundle!;

  for (const c of b.categories) {
    await db.insert(categories).values({ slug: c.slug, name: c.name || c.slug, description: c.description }).onConflictDoNothing();
  }
  for (const t of b.tags) {
    await db.insert(tags).values({ slug: t.slug, name: t.name || t.slug, description: t.description }).onConflictDoNothing();
  }

  const existing = await db.select({ slug: posts.slug, focusKeyword: posts.focusKeyword }).from(posts).where(ne(posts.status, "trash"));
  const taken = new Set(existing.map((p) => p.slug));
  const used = existing.map((p) => parseKeywords(p.focusKeyword)[0]).filter((k): k is string => Boolean(k));
  let added = 0;
  const skipped: string[] = [];
  for (const p of b.posts) {
    if (!p.title || !p.slug || taken.has(p.slug) || (p.type === "page" && RESERVED_PAGE_SLUGS.includes(p.slug))) {
      skipped.push(p.title || p.slug || "(untitled)");
      continue;
    }
    const { tags: tagNames, ...fields } = p;
    const values = {
      ...fields,
      slug: p.slug.slice(0, 100),
      status: publish ? p.status : ("draft" as const),
      coverImage: p.coverImage && /^(https:\/\/|\/)/.test(p.coverImage) ? p.coverImage : null,
      authorId: me.id,
    };
    const seoScore = analyzeSeo({ ...values, siteHost, usedKeywords: used }).score;
    const [row] = await db.insert(posts).values({ ...values, seoScore }).returning({ id: posts.id });
    taken.add(p.slug);
    const kw = parseKeywords(p.focusKeyword)[0];
    if (kw) used.push(kw.toLowerCase());
    for (const name of [...new Set(tagNames)].slice(0, 30)) {
      const slug = slugify(name);
      if (!slug) continue;
      const [tag] = await db.insert(tags).values({ slug, name }).onConflictDoUpdate({ target: tags.slug, set: { slug } }).returning({ id: tags.id });
      await db.insert(postTags).values({ postId: row.id, tagId: tag.id }).onConflictDoNothing();
    }
    added++;
  }

  let products = 0;
  for (const raw of b.products) {
    const s = (k: string) => String(raw[k] ?? "");
    if (!s("name") || !/^https?:\/\//.test(s("url"))) continue;
    await db.insert(affiliateProducts).values({
      name: s("name").slice(0, 200),
      url: s("url"),
      image: s("image"),
      imageAlt: s("imageAlt"),
      description: s("description"),
      price: s("price"),
      rating: Math.min(50, Math.max(0, Number(raw.rating) || 0)),
      badge: s("badge"),
      buttonText: s("buttonText") || "Check price",
      pros: s("pros"),
      cons: s("cons"),
      design: typeof raw.design === "string" ? raw.design : JSON.stringify(raw.design ?? DEFAULT_DESIGN),
    });
    products++;
  }

  let redirectCount = 0;
  for (const r of b.redirects) {
    if (!r.source.startsWith("/") || r.source.startsWith("/admin") || r.source === "/") continue;
    const code = [301, 302, 307, 410].includes(r.code) ? r.code : 301;
    const res = await db
      .insert(redirects)
      .values({ source: r.source, destination: code === 410 ? "" : safeHref(r.destination), code, enabled: r.enabled })
      .onConflictDoNothing()
      .returning({ id: redirects.id });
    redirectCount += res.length;
  }

  if (form.get("import_settings") === "on") {
    for (const [key, value] of Object.entries(b.settings)) {
      if (!(key in DEFAULT_SETTINGS) || key === "admin_email") continue;
      await db.insert(settings).values({ key, value: value.slice(0, 20000) }).onConflictDoUpdate({ target: settings.key, set: { value } });
    }
  }

  updateTag(POSTS_TAG);
  updateTag(TAXONOMY_TAG);
  updateTag(PRODUCTS_TAG);
  updateTag(SETTINGS_TAG);
  const parts = [
    `Imported ${added} ${added === 1 ? "item" : "items"} from the ${b.source === "wordpress" ? "WordPress" : "CluckFarming"} file`,
    products ? `${products} affiliate products` : "",
    redirectCount ? `${redirectCount} redirections` : "",
  ].filter(Boolean);
  const skippedText = skipped.length ? ` Skipped ${skipped.length} with a URL that already exists: ${skipped.slice(0, 5).join(", ")}${skipped.length > 5 ? "…" : ""}.` : "";
  back("message", `${parts.join(", ")}.${skippedText}${publish ? "" : " Everything was added as drafts."}`);
}
