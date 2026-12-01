"use server";

import { and, eq, isNull, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { media } from "@/db/schema";
import { requireCap } from "@/lib/session";

/** Uploads go in 3 MB pieces so files of any size up to MAX_SIZE get past request-size limits. */
const MAX_SIZE = 50 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif", "application/pdf"];

function cleanName(name: string) {
  return name.replace(/[^\w.\-]+/g, "-").replace(/-+/g, "-").slice(-120) || "file";
}

export async function startUpload(meta: { filename: string; mimeType: string; size: number; width?: number; height?: number; replaceId?: number }) {
  const me = await requireCap("upload_files");
  if (!ALLOWED.includes(meta.mimeType)) return { error: `${meta.mimeType || "This file type"} is not allowed. Upload JPEG, PNG, WebP, GIF, AVIF or PDF.` };
  if (!(meta.size > 0) || meta.size > MAX_SIZE) return { error: "Files must be smaller than 50 MB." };
  const filename = cleanName(meta.filename);
  if (meta.replaceId) {
    // Replacing a file (crop/rotate): new name, so the old cached URL is never served for the new image.
    await db
      .update(media)
      .set({ data: Buffer.alloc(0), url: null, filename, mimeType: meta.mimeType, size: meta.size, width: meta.width ?? null, height: meta.height ?? null })
      .where(eq(media.id, meta.replaceId));
    return { id: meta.replaceId };
  }
  const [row] = await db
    .insert(media)
    .values({
      filename,
      mimeType: meta.mimeType,
      size: meta.size,
      width: meta.width ?? null,
      height: meta.height ?? null,
      alt: meta.filename.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").slice(0, 120),
      data: Buffer.alloc(0),
      uploadedBy: me.id,
    })
    .returning({ id: media.id });
  return { id: row.id };
}

export async function uploadChunk(form: FormData) {
  await requireCap("upload_files");
  const id = Number(form.get("id"));
  const chunk = form.get("chunk");
  if (!id || !(chunk instanceof Blob)) return { error: "Bad upload." };
  const buf = Buffer.from(await chunk.arrayBuffer());
  const [row] = await db
    .update(media)
    .set({ data: sql`coalesce(${media.data}, ''::bytea) || ${buf}` })
    .where(and(eq(media.id, id), isNull(media.url), sql`coalesce(octet_length(${media.data}), 0) + ${buf.length} <= ${MAX_SIZE}`))
    .returning({ id: media.id });
  return row ? { ok: true } : { error: "Upload failed." };
}

export async function updateMedia(form: FormData) {
  await requireCap("upload_files");
  const id = Number(form.get("id"));
  await db
    .update(media)
    .set({
      alt: String(form.get("alt") ?? "").trim().slice(0, 250),
      caption: String(form.get("caption") ?? "").trim().slice(0, 1000),
    })
    .where(eq(media.id, id));
  redirect(`/admin/media/${id}?message=${encodeURIComponent("Media file updated.")}`);
}

export async function deleteMedia(form: FormData) {
  await requireCap("upload_files");
  const [rowAction, rowId] = String(form.get("rowaction") ?? "").split(":");
  const ids = (rowAction ? [Number(rowId)] : form.getAll("ids").map(Number)).filter((n) => n > 0);
  for (const id of ids) await db.delete(media).where(eq(media.id, id));
  redirect(`/admin/media?message=${encodeURIComponent(`${ids.length} media file${ids.length === 1 ? "" : "s"} permanently deleted.`)}`);
}
