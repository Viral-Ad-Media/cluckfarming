import { desc, like } from "drizzle-orm";
import { db } from "@/db";
import { media } from "@/db/schema";
import { mediaUrl } from "./media-url";

export async function imageOptions() {
  const rows = await db
    .select({ id: media.id, url: media.url, alt: media.alt, filename: media.filename })
    .from(media)
    .where(like(media.mimeType, "image/%"))
    .orderBy(desc(media.createdAt))
    .limit(300);
  return rows.map((m) => ({ ...m, url: mediaUrl(m) }));
}
