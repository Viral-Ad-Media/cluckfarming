import Link from "next/link";
import { Markdown } from "@/components/markdown";
import { ProductBox } from "@/components/product-box";
import { db } from "@/db";
import { postTags, tags } from "@/db/schema";
import { getCategories, getPublishedPosts, postUrl } from "@/lib/posts";
import { getProductsByIds } from "@/lib/products";
import type { Widget } from "@/lib/site-layout";
import { count, desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

async function tagCloud() {
  "use cache";
  cacheTag("taxonomy");
  cacheTag("posts");
  cacheLife("hours");
  return db
    .select({ slug: tags.slug, name: tags.name, n: count(postTags.postId) })
    .from(tags)
    .innerJoin(postTags, eq(postTags.tagId, tags.id))
    .groupBy(tags.id)
    .orderBy(desc(count(postTags.postId)))
    .limit(30);
}

async function WidgetBody({ w }: { w: Widget }) {
  switch (w.type) {
    case "text":
      return <div className="text-sm [&_.prose]:prose-sm"><Markdown>{w.content}</Markdown></div>;
    case "recent_posts": {
      const posts = (await getPublishedPosts()).slice(0, Math.min(10, Math.max(1, w.count || 5)));
      return (
        <ul className="space-y-3 text-sm">
          {posts.map((p) => (
            <li key={p.id}>
              <Link href={postUrl(p)} className="font-medium leading-snug hover:text-brand-green">{p.title}</Link>
            </li>
          ))}
        </ul>
      );
    }
    case "categories": {
      const cats = await getCategories();
      return (
        <ul className="space-y-2 text-sm">
          {cats.map((c) => (
            <li key={c.slug}>
              <Link href={`/category/${c.slug}`} className="hover:text-brand-green">{c.name}</Link>
            </li>
          ))}
        </ul>
      );
    }
    case "tags": {
      const all = await tagCloud();
      return (
        <div className="flex flex-wrap gap-2">
          {all.map((t) => (
            <Link key={t.slug} href={`/tag/${t.slug}`} className="rounded-full bg-black/5 px-3 py-1 text-xs hover:bg-brand-green hover:text-white">
              {t.name}
            </Link>
          ))}
        </div>
      );
    }
    case "product": {
      const product = (await getProductsByIds([w.productId]))[w.productId];
      return product ? <ProductBox product={product} overrides={{ layout: "vertical", showProsCons: false }} /> : null;
    }
  }
}

export function WidgetArea({ widgets, className = "" }: { widgets: Widget[]; className?: string }) {
  if (!widgets.length) return null;
  return (
    <div className={className}>
      {widgets.map((w, i) => (
        <section key={i} className="rounded-xl bg-white p-5 ring-1 ring-black/5">
          {w.title && <h2 className="mb-3 font-serif text-lg font-bold">{w.title}</h2>}
          <WidgetBody w={w} />
        </section>
      ))}
    </div>
  );
}
