import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { affiliateProducts, categories, postTags, posts, redirects, settings, tags } from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { EXPORT_FORMAT } from "@/lib/transfer";

/** Tools > Export: downloads a JSON file that Tools > Import can read back. */
export async function GET(request: Request) {
  await requireAdmin();
  const what = new URL(request.url).searchParams.get("content") ?? "all";
  const all = what === "all";

  const rows = await db.select().from(posts).orderBy(asc(posts.id));
  const tagRows = await db.select({ postId: postTags.postId, name: tags.name }).from(postTags).innerJoin(tags, eq(postTags.tagId, tags.id));
  const exported = rows
    .filter((p) => p.status !== "trash" && (all || (what === "posts" && p.type === "post") || (what === "pages" && p.type === "page")))
    .map((p) => ({
      type: p.type,
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      content: p.content,
      status: p.status,
      publishedAt: p.publishedAt.toISOString(),
      category: p.category,
      tags: tagRows.filter((t) => t.postId === p.id).map((t) => t.name),
      coverImage: p.coverImage,
      coverImageAlt: p.coverImageAlt,
      focusKeyword: p.focusKeyword,
      seoTitle: p.seoTitle,
      metaDescription: p.metaDescription,
      canonicalUrl: p.canonicalUrl,
      noindex: p.noindex,
      showToc: p.showToc,
    }));

  const body = {
    format: EXPORT_FORMAT,
    version: 1,
    exportedAt: new Date().toISOString(),
    posts: exported,
    categories: all || what === "posts" ? await db.select({ slug: categories.slug, name: categories.name, description: categories.description }).from(categories) : [],
    tags: all || what === "posts" ? await db.select({ slug: tags.slug, name: tags.name, description: tags.description }).from(tags) : [],
    products:
      all || what === "products"
        ? await db
            .select({
              name: affiliateProducts.name,
              url: affiliateProducts.url,
              image: affiliateProducts.image,
              imageAlt: affiliateProducts.imageAlt,
              description: affiliateProducts.description,
              price: affiliateProducts.price,
              rating: affiliateProducts.rating,
              badge: affiliateProducts.badge,
              buttonText: affiliateProducts.buttonText,
              pros: affiliateProducts.pros,
              cons: affiliateProducts.cons,
              design: affiliateProducts.design,
            })
            .from(affiliateProducts)
            .orderBy(asc(affiliateProducts.id))
        : [],
    redirects:
      all || what === "redirects"
        ? await db.select({ source: redirects.source, destination: redirects.destination, code: redirects.code, enabled: redirects.enabled }).from(redirects)
        : [],
    settings: all ? Object.fromEntries((await db.select().from(settings)).filter((s) => s.key !== "admin_email").map((s) => [s.key, s.value])) : {},
  };

  const day = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="cluckfarming-${what}-${day}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
