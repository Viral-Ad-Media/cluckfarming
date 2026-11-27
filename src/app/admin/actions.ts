"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { auth } from "@/lib/auth";
import { CATEGORIES, POSTS_TAG } from "@/lib/posts";
import { requireEditor } from "@/lib/session";

const PostInput = z.object({
  title: z.string().trim().min(3, "Title is too short").max(200),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug can only use a-z, 0-9 and dashes"),
  excerpt: z.string().trim().max(400),
  content: z.string().min(1, "Write something first"),
  coverImage: z
    .string()
    .trim()
    .refine((v) => v === "" || v.startsWith("/") || v.startsWith("https://"), "Use a /uploads/… path or https:// URL")
    .transform((v) => v || null),
  category: z.enum(Object.keys(CATEGORIES) as [string, ...string[]]),
  status: z.enum(["draft", "published"]),
  publishedAt: z.coerce.date(),
});

export type SaveState = { error?: string; saved?: boolean };

export async function savePost(_prev: SaveState, form: FormData): Promise<SaveState> {
  await requireEditor();
  const id = Number(form.get("id")) || null;
  const parsed = PostInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    return { error: parsed.error.issues.map((i) => i.message).join(". ") };
  }
  const data = { ...parsed.data, updatedAt: new Date() };

  let newId = id;
  try {
    if (id) {
      await db.update(posts).set(data).where(eq(posts.id, id));
    } else {
      const [row] = await db.insert(posts).values(data).returning({ id: posts.id });
      newId = row.id;
    }
  } catch (e) {
    if (String((e as { cause?: unknown })?.cause ?? e).includes("posts_slug_unique")) {
      return { error: "Another post already uses that slug." };
    }
    throw e;
  }
  updateTag(POSTS_TAG);
  // The form remounts with the fresh row, so the "Saved" flag rides on the URL.
  redirect(`/admin/posts/${newId}?saved=1`);
}

export async function deletePost(form: FormData) {
  await requireEditor();
  const id = Number(form.get("id"));
  if (id) await db.delete(posts).where(eq(posts.id, id));
  updateTag(POSTS_TAG);
  redirect("/admin");
}

export async function signOut() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/sign-in");
}
