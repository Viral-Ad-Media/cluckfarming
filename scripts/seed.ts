/**
 * Loads the Markdown files in content/posts into the database, keeps the
 * stored Rank Math-style SEO score up to date, and fills the media library
 * with the images in public/uploads.
 *
 *   npm run db:seed            # insert or overwrite every post from its file
 *   npm run db:seed -- --sync  # what `npm run build` runs (safe for production)
 *
 * --sync never overwrites what editors did in the dashboard:
 * - on an empty database it inserts every post;
 * - otherwise it only updates posts whose file changed since they were last
 *   loaded AND that nobody has edited in the dashboard since then;
 * - posts deleted in the dashboard are not brought back.
 */
import { config } from "dotenv";
import { createHash } from "node:crypto";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";

config({ path: ".env.local" });
config();

const sync = process.argv.includes("--sync") || process.argv.includes("--if-empty");

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

async function walk(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.warn("DATABASE_URL is not set; skipping seed.");
    process.exit(0);
  }
  const { eq, inArray } = await import("drizzle-orm");
  const { db } = await import("../src/db");
  const { posts, tags, postTags, media } = await import("../src/db/schema");
  const { analyzeSeo, parseKeywords, slugify } = await import("../src/lib/seo");

  const siteHost = (() => {
    try {
      return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "").hostname;
    } catch {
      return undefined;
    }
  })();

  const existing = await db
    .select({
      id: posts.id,
      slug: posts.slug,
      seededHash: posts.seededHash,
      seededAt: posts.seededAt,
      updatedAt: posts.updatedAt,
    })
    .from(posts);
  const bySlug = new Map(existing.map((r) => [r.slug, r]));
  const fresh = existing.length === 0;

  const dir = path.join(process.cwd(), "content/posts");
  const files = (await readdir(dir)).filter((f) => f.endsWith(".md")).sort();
  let changed = 0;

  for (const file of files) {
    const raw = await readFile(path.join(dir, file), "utf8");
    const hash = createHash("sha256").update(raw).digest("hex").slice(0, 16);
    const { data, content } = matter(raw);
    const slug = String(data.slug ?? file.replace(/\.md$/, ""));
    const row = bySlug.get(slug);

    if (sync) {
      if (!row && !fresh) {
        console.log(`· ${slug}: not in the database (deleted in the dashboard?); skipped`);
        continue;
      }
      if (row && row.seededHash === hash) continue;
      const editedSinceSeed =
        row && (!row.seededAt || row.updatedAt.getTime() > row.seededAt.getTime() + 1000);
      if (row && editedSinceSeed) {
        console.log(`· ${slug}: edited in the dashboard; not overwritten`);
        continue;
      }
    }

    const now = new Date();
    const values = {
      type: (data.type ?? "post") as "post" | "page",
      slug,
      title: String(data.title),
      excerpt: String(data.excerpt ?? ""),
      category: String(data.category ?? "general"),
      coverImage: data.coverImage ? String(data.coverImage) : null,
      coverImageAlt: String(data.coverImageAlt ?? ""),
      status: (data.status ?? "published") as "draft" | "published",
      focusKeyword: String(data.focusKeyword ?? ""),
      seoTitle: String(data.seoTitle ?? ""),
      metaDescription: String(data.metaDescription ?? ""),
      publishedAt: new Date(data.date),
      content: content.trim(),
      seededHash: hash,
      seededAt: now,
      updatedAt: now,
    };
    const [saved] = await db
      .insert(posts)
      .values(values)
      .onConflictDoUpdate({ target: posts.slug, set: values })
      .returning({ id: posts.id });

    const tagNames: string[] = Array.isArray(data.tags) ? data.tags.map(String) : [];
    await db.delete(postTags).where(eq(postTags.postId, saved.id));
    for (const name of tagNames) {
      const tagSlug = slugify(name);
      const [tag] = await db
        .insert(tags)
        .values({ slug: tagSlug, name })
        .onConflictDoUpdate({ target: tags.slug, set: { slug: tagSlug } })
        .returning({ id: tags.id });
      await db.insert(postTags).values({ postId: saved.id, tagId: tag.id }).onConflictDoNothing();
    }
    changed++;
    console.log(`✓ ${slug}`);
  }
  console.log(`${changed} of ${files.length} post files loaded.`);

  /* Recompute every stored SEO score (cheap, and keeps the list column honest). */
  const all = await db.select().from(posts);
  for (const p of all) {
    const primary = (k: string) => parseKeywords(k)[0]?.toLowerCase();
    const usedKeywords = all
      .filter((o) => o.id !== p.id && o.status !== "trash")
      .map((o) => primary(o.focusKeyword))
      .filter((k): k is string => Boolean(k));
    const { score } = analyzeSeo({ ...p, siteHost, usedKeywords });
    if (score !== p.seoScore) {
      await db.update(posts).set({ seoScore: score }).where(eq(posts.id, p.id));
    }
  }
  console.log(`SEO scores refreshed for ${all.length} posts.`);

  /* Media library: register the images that ship in public/uploads. */
  const uploadsDir = path.join(process.cwd(), "public/uploads");
  const files2 = (await walk(uploadsDir)).filter((f) => MIME[path.extname(f).toLowerCase()]);
  const urls = files2.map((f) => "/" + path.relative(path.join(process.cwd(), "public"), f).split(path.sep).join("/"));
  const known = new Set(
    urls.length
      ? (await db.select({ url: media.url }).from(media).where(inArray(media.url, urls))).map((r) => r.url)
      : [],
  );
  let added = 0;
  for (let i = 0; i < files2.length; i++) {
    if (known.has(urls[i])) continue;
    const s = await stat(files2[i]);
    await db.insert(media).values({
      filename: path.basename(files2[i]),
      url: urls[i],
      mimeType: MIME[path.extname(files2[i]).toLowerCase()],
      size: s.size,
      createdAt: s.mtime,
    });
    added++;
  }
  if (added) console.log(`Added ${added} images from public/uploads to the media library.`);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
