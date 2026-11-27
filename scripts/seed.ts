/**
 * Loads every Markdown file in content/posts into the database.
 * Safe to re-run: posts are matched by slug and updated in place.
 *
 *   npm run db:seed
 *
 * With --if-empty (used by `npm run build`), nothing happens unless the posts
 * table is empty, so editor changes and deletions are never undone by a deploy.
 */
import { config } from "dotenv";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";

config({ path: ".env.local" });
config();

const ifEmpty = process.argv.includes("--if-empty");

async function main() {
  if (!process.env.DATABASE_URL) {
    console.warn("DATABASE_URL is not set; skipping seed.");
    process.exit(0);
  }
  const { db } = await import("../src/db");
  const { posts } = await import("../src/db/schema");

  if (ifEmpty) {
    const [existing] = await db.select({ id: posts.id }).from(posts).limit(1);
    if (existing) {
      console.log("Posts already exist; skipping seed.");
      process.exit(0);
    }
  }

  const dir = path.join(process.cwd(), "content/posts");
  const files = (await readdir(dir)).filter((f) => f.endsWith(".md"));

  for (const file of files) {
    const { data, content } = matter(await readFile(path.join(dir, file), "utf8"));
    const row = {
      slug: String(data.slug ?? file.replace(/\.md$/, "")),
      title: String(data.title),
      excerpt: String(data.excerpt ?? ""),
      category: String(data.category ?? "general"),
      coverImage: data.coverImage ? String(data.coverImage) : null,
      status: (data.status ?? "published") as "draft" | "published",
      publishedAt: new Date(data.date),
      content: content.trim(),
      updatedAt: new Date(),
    };
    await db
      .insert(posts)
      .values(row)
      .onConflictDoUpdate({ target: posts.slug, set: row });
    console.log(`✓ ${row.slug}`);
  }
  console.log(`Seeded ${files.length} posts.`);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
