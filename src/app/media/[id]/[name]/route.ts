import { eq } from "drizzle-orm";
import { db } from "@/db";
import { media } from "@/db/schema";

/** Serves files uploaded through Media > Add New (stored in the database). */
export async function GET(_req: Request, ctx: RouteContext<"/media/[id]/[name]">) {
  const { id } = await ctx.params;
  const [row] = await db
    .select({ data: media.data, mimeType: media.mimeType, filename: media.filename })
    .from(media)
    .where(eq(media.id, Number(id) || 0))
    .limit(1);
  if (!row?.data) return new Response("Not found", { status: 404 });
  const body = new Uint8Array(row.data);
  return new Response(body, {
    headers: {
      "Content-Type": row.mimeType,
      "Content-Length": String(body.byteLength),
      // The URL changes whenever the file is replaced (crop/rotate), so it can be cached for good.
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Disposition": `inline; filename="${row.filename.replace(/"/g, "")}"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
