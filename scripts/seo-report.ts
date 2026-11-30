/**
 * Prints the Rank Math-style score of every file in content/posts, with the
 * checks that are not yet green. Run: npx tsx scripts/seo-report.ts [slug]
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import { analyzeSeo, parseKeywords } from "../src/lib/seo";

async function main() {
  const only = process.argv[2];
  const dir = path.join(process.cwd(), "content/posts");
  const files = (await readdir(dir)).filter((f) => f.endsWith(".md")).sort();
  const docs = await Promise.all(files.map(async (f) => ({ f, ...matter(await readFile(path.join(dir, f), "utf8")) })));
  const keywords = docs.map((d) => parseKeywords(String(d.data.focusKeyword ?? ""))[0]?.toLowerCase());
  for (const [i, d] of docs.entries()) {
    const slug = String(d.data.slug ?? d.f.replace(/\.md$/, ""));
    if (only && slug !== only) continue;
    const r = analyzeSeo({
      title: String(d.data.title),
      seoTitle: String(d.data.seoTitle ?? ""),
      metaDescription: String(d.data.metaDescription ?? ""),
      excerpt: String(d.data.excerpt ?? ""),
      slug,
      content: d.content,
      focusKeyword: String(d.data.focusKeyword ?? ""),
      coverImage: d.data.coverImage ?? null,
      coverImageAlt: String(d.data.coverImageAlt ?? ""),
      siteHost: "cluckfarming.com",
      usedKeywords: keywords.filter((k, j) => j !== i && k) as string[],
    });
    console.log(`${String(r.score).padStart(3)}  ${slug}  (${r.stats.words} words, kw "${r.primaryKeyword}")`);
    for (const c of r.checks.filter((c) => c.status !== "good")) console.log(`       ${c.status === "ok" ? "!" : "x"} ${c.message}`);
  }
}
main();
