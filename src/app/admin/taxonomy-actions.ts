"use server";

import { eq, inArray } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { categories, posts, tags } from "@/db/schema";
import { POSTS_TAG, TAXONOMY_TAG } from "@/lib/posts";
import { slugify } from "@/lib/seo";
import { requireCap } from "@/lib/session";
import { getSettings } from "@/lib/settings";

type Tax = "categories" | "tags";
const table = (t: Tax) => (t === "categories" ? categories : tags);

function done(tax: Tax, message: string, extra = "") {
  updateTag(TAXONOMY_TAG);
  updateTag(POSTS_TAG);
  redirect(`/admin/${tax}?message=${encodeURIComponent(message)}${extra}`);
}

export async function saveTerm(form: FormData) {
  await requireCap("manage_categories");
  const tax: Tax = form.get("taxonomy") === "tags" ? "tags" : "categories";
  const id = Number(form.get("id")) || null;
  const name = String(form.get("name") ?? "").trim().slice(0, 100);
  const slug = slugify(String(form.get("slug") ?? "") || name).slice(0, 100);
  const description = String(form.get("description") ?? "").trim().slice(0, 1000);
  if (!name || !slug) redirect(`/admin/${tax}${id ? `/${id}` : ""}?error=${encodeURIComponent("A name is required.")}`);
  const t = table(tax);
  const [clash] = await db.select({ id: t.id }).from(t).where(eq(t.slug, slug)).limit(1);
  if (clash && clash.id !== id) {
    redirect(`/admin/${tax}${id ? `/${id}` : ""}?error=${encodeURIComponent(`The slug “${slug}” is already in use.`)}`);
  }
  if (id) {
    const [old] = await db.select().from(t).where(eq(t.id, id)).limit(1);
    await db.update(t).set({ name, slug, description }).where(eq(t.id, id));
    // Posts store their category by slug, so follow a renamed slug.
    if (tax === "categories" && old && old.slug !== slug) {
      await db.update(posts).set({ category: slug }).where(eq(posts.category, old.slug));
    }
    done(tax, `${tax === "categories" ? "Category" : "Tag"} updated.`);
  }
  await db.insert(t).values({ name, slug, description });
  done(tax, `${tax === "categories" ? "Category" : "Tag"} added.`);
}

export async function deleteTerms(form: FormData) {
  await requireCap("manage_categories");
  const tax: Tax = form.get("taxonomy") === "tags" ? "tags" : "categories";
  const [rowAction, rowId] = String(form.get("rowaction") ?? "").split(":");
  const ids = (rowAction ? [Number(rowId)] : form.getAll("ids").map(Number)).filter((n) => n > 0);
  if (!rowAction && form.get("action") !== "delete") redirect(`/admin/${tax}`);
  if (!ids.length) redirect(`/admin/${tax}`);
  if (tax === "categories") {
    const { default_category } = await getSettings();
    const doomed = await db.select().from(categories).where(inArray(categories.id, ids));
    const keep = doomed.filter((c) => c.slug === default_category);
    const del = doomed.filter((c) => c.slug !== default_category);
    if (del.length) {
      // Like WordPress: posts in a deleted category move to the default one.
      await db.update(posts).set({ category: default_category }).where(inArray(posts.category, del.map((c) => c.slug)));
      await db.delete(categories).where(inArray(categories.id, del.map((c) => c.id)));
    }
    done("categories", `${del.length} deleted.${keep.length ? " The default category can't be deleted." : ""}`);
  }
  await db.delete(tags).where(inArray(tags.id, ids));
  done("tags", `${ids.length} deleted.`);
}

/** Bulk "merge into": move posts of the selected tags/categories into another term. */
export async function mergeTerms(form: FormData) {
  await requireCap("manage_categories");
  const tax: Tax = form.get("taxonomy") === "tags" ? "tags" : "categories";
  const ids = form.getAll("ids").map(Number).filter((n) => n > 0);
  const target = Number(form.get("merge_into")) || 0;
  if (!ids.length || !target) redirect(`/admin/${tax}`);
  const from = ids.filter((i) => i !== target);
  if (tax === "categories") {
    const rows = await db.select().from(categories).where(inArray(categories.id, [...from, target]));
    const to = rows.find((r) => r.id === target);
    const fromSlugs = rows.filter((r) => r.id !== target).map((r) => r.slug);
    if (to && fromSlugs.length) {
      await db.update(posts).set({ category: to.slug }).where(inArray(posts.category, fromSlugs));
      await db.delete(categories).where(inArray(categories.id, from));
    }
  } else {
    const { postTags } = await import("@/db/schema");
    const links = await db.select().from(postTags).where(inArray(postTags.tagId, from));
    if (links.length) {
      await db.insert(postTags).values(links.map((l) => ({ postId: l.postId, tagId: target }))).onConflictDoNothing();
    }
    await db.delete(tags).where(inArray(tags.id, from));
  }
  done(tax, `${from.length} merged.`);
}
