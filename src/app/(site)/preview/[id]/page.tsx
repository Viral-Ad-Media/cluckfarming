import { and, asc, eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Markdown } from "@/components/markdown";
import { TableOfContents } from "@/components/toc";
import { db } from "@/db";
import { categories, posts } from "@/db/schema";
import { productIdsIn } from "@/lib/affiliate";
import { extractToc } from "@/lib/blocks";
import { getProductsByIds } from "@/lib/products";
import { can } from "@/lib/roles";
import { requireEditor } from "@/lib/session";

export const metadata = { title: "Preview", robots: { index: false, follow: false } };

/** Draft preview for signed-in editors. */
async function Preview({ params }: { params: PageProps<"/preview/[id]">["params"] }) {
  const me = await requireEditor();
  const { id } = await params;
  const [row] = await db
    .select({ post: posts, categoryName: categories.name })
    .from(posts)
    .leftJoin(categories, and(eq(categories.slug, posts.category)))
    .where(eq(posts.id, Number(id) || 0))
    .orderBy(asc(posts.id))
    .limit(1);
  if (!row) notFound();
  const post = row.post;
  if (!can(me.role, "edit_others_posts") && post.authorId !== me.id) redirect("/admin?denied=1");
  const products = await getProductsByIds(productIdsIn(post.content));
  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <p className="mb-6 rounded-lg bg-brand-orange/10 px-4 py-2 text-sm text-brand-orange-dark">
        Preview of a {post.status} {post.type}. Only signed-in editors can see this page.
      </p>
      {row.categoryName && post.type === "post" && (
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-orange">{row.categoryName}</p>
      )}
      <h1 className="mt-2 font-serif text-3xl font-bold leading-tight sm:text-4xl">{post.title}</h1>
      {post.coverImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.coverImage} alt={post.coverImageAlt} className="my-8 aspect-[16/9] w-full rounded-2xl object-cover" />
      )}
      {post.showToc && <TableOfContents items={extractToc(post.content)} />}
      <Markdown products={products}>{post.content}</Markdown>
    </article>
  );
}

export default function PreviewPage({ params }: PageProps<"/preview/[id]">) {
  return (
    <Suspense fallback={<div className="mx-auto h-[60vh] max-w-3xl animate-pulse px-4 py-12" />}>
      <Preview params={params} />
    </Suspense>
  );
}
