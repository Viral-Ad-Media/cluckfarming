import { and, asc, count, desc, eq, isNotNull, like, ne } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { db } from "@/db";
import { affiliateProducts, categories, media, postRevisions, postTags, posts, tags } from "@/db/schema";
import { can } from "@/lib/roles";
import { parseKeywords } from "@/lib/seo";
import { requireCap } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { productColumns } from "@/lib/products";
import { PostEditor, type EditorPost } from "./post-editor";
import { PageTitle } from "./ui";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

const SAVED: Record<string, string> = {
  published: "Published.",
  draft: "Draft saved.",
  pending: "Submitted for review.",
  restored: "Revision restored.",
};

export async function EditorPage({
  type,
  id,
  searchParams,
}: {
  type: "post" | "page";
  id?: number;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const me = await requireCap(type === "page" ? "edit_pages" : "edit_posts");
  const q = await searchParams;
  let post: EditorPost | undefined;
  let revisionCount = 0;
  let autosave: { at: string; title: string } | null = null;

  if (id) {
    const [row] = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
    if (!row || row.type !== type) notFound();
    if (type === "post" && !can(me.role, "edit_others_posts") && row.authorId !== me.id) redirect("/admin?denied=1");
    const tagRows = await db
      .select({ name: tags.name })
      .from(postTags)
      .innerJoin(tags, eq(tags.id, postTags.tagId))
      .where(eq(postTags.postId, id))
      .orderBy(asc(tags.name));
    post = {
      ...row,
      publishedAt: row.publishedAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      tags: tagRows.map((t) => t.name),
    };
    [{ n: revisionCount }] = await db
      .select({ n: count() })
      .from(postRevisions)
      .where(and(eq(postRevisions.postId, id), eq(postRevisions.autosave, false)));
    const [auto] = await db
      .select({ at: postRevisions.createdAt, title: postRevisions.title, content: postRevisions.content })
      .from(postRevisions)
      .where(and(eq(postRevisions.postId, id), eq(postRevisions.autosave, true), eq(postRevisions.authorId, me.id)))
      .orderBy(desc(postRevisions.createdAt))
      .limit(1);
    if (auto && auto.at > row.updatedAt && auto.content !== row.content) autosave = { at: auto.at.toISOString(), title: auto.title };
  }

  const [cats, popular, mediaRows, products, keywordRows, settings] = await Promise.all([
    db.select({ slug: categories.slug, name: categories.name }).from(categories).orderBy(asc(categories.name)),
    db
      .select({ name: tags.name, n: count(postTags.postId) })
      .from(tags)
      .leftJoin(postTags, eq(postTags.tagId, tags.id))
      .groupBy(tags.id)
      .orderBy(desc(count(postTags.postId)))
      .limit(60),
    db
      .select({ id: media.id, url: media.url, alt: media.alt, filename: media.filename, hasData: isNotNull(media.data) })
      .from(media)
      .where(like(media.mimeType, "image/%"))
      .orderBy(desc(media.createdAt))
      .limit(300),
    db.select(productColumns).from(affiliateProducts).orderBy(asc(affiliateProducts.name)),
    db
      .select({ focusKeyword: posts.focusKeyword })
      .from(posts)
      .where(and(ne(posts.status, "trash"), id ? ne(posts.id, id) : undefined)),
    getSettings(),
  ]);

  const label = type === "page" ? "Page" : "Post";
  return (
    <>
      <PageTitle
        title={id ? `Edit ${label}` : `Add New ${label}`}
        action={id ? { href: `/admin/${type}s/new`, label: `Add New ${label}` } : undefined}
      />
      <PostEditor
        key={post?.updatedAt ?? "new"}
        type={type}
        post={post}
        categories={cats}
        popularTags={popular.map((t) => t.name)}
        media={mediaRows.map((m) => ({
          id: m.id,
          alt: m.alt,
          filename: m.filename,
          url: m.url ?? `/media/${m.id}/${encodeURIComponent(m.filename)}`,
        }))}
        products={products}
        usedKeywords={keywordRows.map((k) => parseKeywords(k.focusKeyword)[0]).filter((k): k is string => Boolean(k))}
        siteUrl={siteUrl}
        defaultCategory={settings.default_category}
        canPublish={can(me.role, type === "page" ? "edit_pages" : "publish_posts")}
        revisionCount={revisionCount}
        autosave={autosave}
        savedNotice={SAVED[typeof q.saved === "string" ? q.saved : ""]}
      />
    </>
  );
}

