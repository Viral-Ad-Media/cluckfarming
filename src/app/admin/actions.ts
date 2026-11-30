"use server";

import { and, desc, eq, inArray, ne } from "drizzle-orm";
import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { categories, postRevisions, postTags, posts, redirects, tags, type Post } from "@/db/schema";
import { auth } from "@/lib/auth";
import { POSTS_TAG, TAXONOMY_TAG, postUrl } from "@/lib/posts";
import { can } from "@/lib/roles";
import { analyzeSeo, parseKeywords, slugify } from "@/lib/seo";
import { requireEditor, type Editor } from "@/lib/session";

const siteHost = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "").hostname;
  } catch {
    return undefined;
  }
})();

const PostInput = z.object({
  type: z.enum(["post", "page"]),
  title: z.string().trim().min(1, "Add a title").max(200),
  slug: z.string().trim().toLowerCase().max(120),
  excerpt: z.string().trim().max(600),
  content: z.string(),
  coverImage: z
    .string()
    .trim()
    .refine((v) => v === "" || v.startsWith("/") || v.startsWith("https://"), "Featured image must be a /path or https:// URL")
    .transform((v) => v || null),
  coverImageAlt: z.string().trim().max(250),
  category: z.string().trim(),
  tags: z.string(),
  publishedAt: z.coerce.date(),
  focusKeyword: z.string().trim().max(300),
  seoTitle: z.string().trim().max(200),
  metaDescription: z.string().trim().max(400),
  canonicalUrl: z
    .string()
    .trim()
    .refine((v) => v === "" || /^https?:\/\//.test(v) || v.startsWith("/"), "Canonical URL must be a full URL or /path"),
  noindex: z.literal("on").optional(),
  showToc: z.literal("on").optional(),
});

export type SaveState = { error?: string; saved?: boolean };

function canEditPost(me: Editor, post: Pick<Post, "authorId" | "type">) {
  if (post.type === "page") return can(me.role, "edit_pages");
  return can(me.role, "edit_others_posts") || (can(me.role, "edit_posts") && post.authorId === me.id);
}

async function usedKeywords(excludeId: number | null) {
  const rows = await db
    .select({ id: posts.id, focusKeyword: posts.focusKeyword })
    .from(posts)
    .where(ne(posts.status, "trash"));
  return rows
    .filter((r) => r.id !== excludeId)
    .map((r) => parseKeywords(r.focusKeyword)[0])
    .filter((k): k is string => Boolean(k));
}

async function computeScore(p: { id: number | null } & Pick<Post, "title" | "seoTitle" | "metaDescription" | "excerpt" | "slug" | "content" | "focusKeyword" | "coverImage" | "coverImageAlt">) {
  return analyzeSeo({ ...p, siteHost, usedKeywords: await usedKeywords(p.id) }).score;
}

async function setPostTags(postId: number, csv: string) {
  const names = [...new Set(csv.split(",").map((t) => t.trim()).filter(Boolean))].slice(0, 30);
  await db.delete(postTags).where(eq(postTags.postId, postId));
  for (const name of names) {
    const slug = slugify(name);
    if (!slug) continue;
    const [tag] = await db
      .insert(tags)
      .values({ slug, name })
      .onConflictDoUpdate({ target: tags.slug, set: { slug } })
      .returning({ id: tags.id });
    await db.insert(postTags).values({ postId, tagId: tag.id }).onConflictDoNothing();
  }
}

export async function savePost(_prev: SaveState, form: FormData): Promise<SaveState> {
  const me = await requireEditor();
  const id = Number(form.get("id")) || null;
  const intent = String(form.get("intent") ?? "save");
  const parsed = PostInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues.map((i) => i.message).join(". ") };
  const input = parsed.data;

  const existing = id ? (await db.select().from(posts).where(eq(posts.id, id)).limit(1))[0] : null;
  if (id && !existing) return { error: "That post no longer exists." };
  if (existing && !canEditPost(me, existing)) return { error: "Sorry, you are not allowed to edit this item." };
  if (!existing && input.type === "page" && !can(me.role, "edit_pages")) return { error: "Sorry, you are not allowed to create pages." };
  if (!existing && !can(me.role, "edit_posts")) return { error: "Sorry, you are not allowed to create posts." };

  // Status from the button that was pressed, limited by role.
  const mayPublish = input.type === "page" ? can(me.role, "edit_pages") : can(me.role, "publish_posts");
  let status: Post["status"] = existing?.status === "trash" ? "draft" : existing?.status ?? "draft";
  if (intent === "publish") status = mayPublish ? "published" : "pending";
  else if (intent === "draft") status = "draft";
  else if (intent === "pending") status = "pending";
  else if (intent === "update" && existing?.status === "published" && !mayPublish) status = "pending";

  const slug = slugify(input.slug || input.title).slice(0, 100) || `post-${Date.now()}`;
  if (input.type === "page" && ["admin", "blog", "category", "tag", "sign-in", "media", "api", "reset-password", "preview", "uploads"].includes(slug)) {
    return { error: `"${slug}" is reserved. Choose another slug.` };
  }
  const values = {
    type: input.type,
    title: input.title,
    slug,
    excerpt: input.excerpt,
    content: input.content,
    coverImage: input.coverImage,
    coverImageAlt: input.coverImageAlt,
    category: input.category || "general",
    status,
    publishedAt: input.publishedAt,
    focusKeyword: parseKeywords(input.focusKeyword).join(", "),
    seoTitle: input.seoTitle,
    metaDescription: input.metaDescription,
    canonicalUrl: input.canonicalUrl,
    noindex: input.noindex === "on",
    showToc: input.showToc === "on",
    updatedAt: new Date(),
  };
  const seoScore = await computeScore({ ...values, id });

  let postId = id;
  try {
    if (existing) {
      await db.update(posts).set({ ...values, seoScore }).where(eq(posts.id, existing.id));
    } else {
      const [row] = await db
        .insert(posts)
        .values({ ...values, seoScore, authorId: me.id })
        .returning({ id: posts.id });
      postId = row.id;
    }
  } catch (e) {
    if (String((e as { cause?: unknown })?.cause ?? e).includes("posts_slug_unique")) {
      return { error: "Another post or page already uses that slug (permalink)." };
    }
    throw e;
  }
  if (input.type === "post") await setPostTags(postId!, input.tags);

  // Revision history: a snapshot of every save, and the autosave is now stale.
  await db.insert(postRevisions).values({
    postId: postId!,
    authorId: me.id,
    title: values.title,
    excerpt: values.excerpt,
    content: values.content,
  });
  await db
    .delete(postRevisions)
    .where(and(eq(postRevisions.postId, postId!), eq(postRevisions.autosave, true), eq(postRevisions.authorId, me.id)));

  // Like Rank Math: when a published URL changes, send the old one to the new one.
  if (existing?.status === "published" && status === "published") {
    const oldUrl = postUrl(existing);
    const newUrl = postUrl({ ...values });
    if (oldUrl !== newUrl) {
      await db
        .insert(redirects)
        .values({ source: oldUrl, destination: newUrl, code: 301 })
        .onConflictDoUpdate({ target: redirects.source, set: { destination: newUrl, enabled: true } });
      await db.delete(redirects).where(eq(redirects.source, newUrl));
    }
  }

  updateTag(POSTS_TAG);
  updateTag(TAXONOMY_TAG);
  redirect(`/admin/${input.type === "page" ? "pages" : "posts"}/${postId}?saved=${status}`);
}

/** Autosave (every minute while editing): one revision per user per post. */
export async function autosavePost(id: number, data: { title: string; excerpt: string; content: string }) {
  const me = await requireEditor();
  const [post] = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  if (!post || !canEditPost(me, post)) return { ok: false };
  if (post.title === data.title && post.content === data.content && post.excerpt === data.excerpt) return { ok: true, at: null };
  await db
    .delete(postRevisions)
    .where(and(eq(postRevisions.postId, id), eq(postRevisions.autosave, true), eq(postRevisions.authorId, me.id)));
  const [row] = await db
    .insert(postRevisions)
    .values({ postId: id, authorId: me.id, autosave: true, title: data.title.slice(0, 200), excerpt: data.excerpt, content: data.content })
    .returning({ at: postRevisions.createdAt });
  return { ok: true, at: row.at.toISOString() };
}

export async function restoreRevision(form: FormData) {
  const me = await requireEditor();
  const revId = Number(form.get("revision"));
  const [rev] = await db.select().from(postRevisions).where(eq(postRevisions.id, revId)).limit(1);
  if (!rev) redirect("/admin/posts");
  const [post] = await db.select().from(posts).where(eq(posts.id, rev.postId)).limit(1);
  if (!post || !canEditPost(me, post)) redirect("/admin?denied=1");
  // Keep the current version in history before replacing it.
  await db.insert(postRevisions).values({ postId: post.id, authorId: me.id, title: post.title, excerpt: post.excerpt, content: post.content });
  const next = { ...post, title: rev.title, excerpt: rev.excerpt, content: rev.content };
  await db
    .update(posts)
    .set({ title: rev.title, excerpt: rev.excerpt, content: rev.content, updatedAt: new Date(), seoScore: await computeScore(next) })
    .where(eq(posts.id, post.id));
  if (rev.autosave) await db.delete(postRevisions).where(eq(postRevisions.id, rev.id));
  updateTag(POSTS_TAG);
  redirect(`/admin/${post.type === "page" ? "pages" : "posts"}/${post.id}?saved=restored`);
}

async function editableIds(me: Editor, ids: number[]) {
  if (!ids.length) return [];
  const rows = await db.select({ id: posts.id, authorId: posts.authorId, type: posts.type }).from(posts).where(inArray(posts.id, ids));
  return rows.filter((r) => canEditPost(me, r)).map((r) => r.id);
}

/** Row actions and bulk actions on the Posts / Pages lists. */
export async function postsAction(form: FormData) {
  const me = await requireEditor();
  const type = form.get("type") === "page" ? "page" : "post";
  // A row link ("trash:12") wins over the bulk dropdown.
  const [rowAction, rowId] = String(form.get("rowaction") ?? "").split(":");
  const action = rowAction || String(form.get("action") ?? "");
  const back = String(form.get("back") || `/admin/${type}s`);
  const ids = await editableIds(
    me,
    (rowAction ? [Number(rowId)] : form.getAll("post").map(Number)).filter((n) => n > 0),
  );
  let message = "";

  if (ids.length) {
    if (action === "trash") {
      await db.update(posts).set({ status: "trash", updatedAt: new Date() }).where(inArray(posts.id, ids));
      message = `${ids.length} ${ids.length === 1 ? "item" : "items"} moved to the Trash.`;
    } else if (action === "untrash") {
      await db.update(posts).set({ status: "draft", updatedAt: new Date() }).where(inArray(posts.id, ids));
      message = `${ids.length} restored from the Trash.`;
    } else if (action === "delete") {
      await db.delete(posts).where(and(inArray(posts.id, ids), eq(posts.status, "trash")));
      message = `${ids.length} permanently deleted.`;
    } else if ((action === "publish" || action === "draft") && (action === "draft" || can(me.role, type === "page" ? "edit_pages" : "publish_posts"))) {
      await db.update(posts).set({ status: action === "publish" ? "published" : "draft", updatedAt: new Date() }).where(inArray(posts.id, ids));
      message = `${ids.length} updated.`;
    } else if (action === "edit") {
      // Bulk edit: category and tags.
      const category = String(form.get("bulk_category") ?? "");
      const addTags = String(form.get("bulk_tags") ?? "").split(",").map((t) => t.trim()).filter(Boolean);
      const removeTag = Number(form.get("bulk_remove_tag")) || 0;
      if (category) await db.update(posts).set({ category, updatedAt: new Date() }).where(inArray(posts.id, ids));
      for (const name of addTags) {
        const slug = slugify(name);
        const [tag] = await db.insert(tags).values({ slug, name }).onConflictDoUpdate({ target: tags.slug, set: { slug } }).returning({ id: tags.id });
        await db.insert(postTags).values(ids.map((postId) => ({ postId, tagId: tag.id }))).onConflictDoNothing();
      }
      if (removeTag) await db.delete(postTags).where(and(inArray(postTags.postId, ids), eq(postTags.tagId, removeTag)));
      message = `${ids.length} ${ids.length === 1 ? "post" : "posts"} updated.`;
    }
    updateTag(POSTS_TAG);
    updateTag(TAXONOMY_TAG);
  }
  const url = new URL(back.startsWith("/admin") ? back : "/admin", "http://x");
  if (message) url.searchParams.set("message", message);
  redirect(url.pathname + url.search);
}

export async function emptyTrash(form: FormData) {
  const me = await requireEditor();
  const type = form.get("type") === "page" ? "page" : "post";
  const trashed = await db.select({ id: posts.id }).from(posts).where(and(eq(posts.status, "trash"), eq(posts.type, type)));
  const ids = await editableIds(me, trashed.map((t) => t.id));
  if (ids.length) await db.delete(posts).where(inArray(posts.id, ids));
  redirect(`/admin/${type}s?post_status=trash&message=${encodeURIComponent(`${ids.length} permanently deleted.`)}`);
}

/** Dashboard "Quick Draft". */
export async function quickDraft(form: FormData) {
  const me = await requireEditor();
  if (!can(me.role, "edit_posts")) redirect("/admin?denied=1");
  const title = String(form.get("title") ?? "").trim() || "(no title)";
  const content = String(form.get("content") ?? "");
  const [cat] = await db.select({ slug: categories.slug }).from(categories).limit(1);
  const [row] = await db
    .insert(posts)
    .values({ title, content, slug: `${slugify(title).slice(0, 80) || "draft"}-${Date.now().toString(36)}`, status: "draft", authorId: me.id, category: cat?.slug ?? "general" })
    .returning({ id: posts.id });
  redirect(`/admin?drafted=${row.id}`);
}

export async function signOut() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/sign-in?loggedout=true");
}

/** Recompute all stored SEO scores (Rank Math dashboard button). */
export async function rescoreAll() {
  const me = await requireEditor();
  if (!can(me.role, "edit_others_posts")) redirect("/admin?denied=1");
  const all = await db.select().from(posts).orderBy(desc(posts.id));
  for (const p of all) {
    const score = await computeScore(p);
    if (score !== p.seoScore) await db.update(posts).set({ seoScore: score }).where(eq(posts.id, p.id));
  }
  redirect("/admin/seo?message=" + encodeURIComponent("SEO scores recalculated."));
}

