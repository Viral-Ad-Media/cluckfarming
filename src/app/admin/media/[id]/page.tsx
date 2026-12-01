import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { media, user } from "@/db/schema";
import { requireCap } from "@/lib/session";
import { deleteMedia, updateMedia } from "../../media-actions";
import { ImageEditor } from "../../_components/image-editor";
import { fileSize, mediaUrl } from "../../_components/media-url";
import { MessageNotice, PageTitle, niceDate } from "../../_components/ui";

export const metadata = { title: "Edit Media" };
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");

export default async function EditMedia({ params, searchParams }: PageProps<"/admin/media/[id]">) {
  await requireCap("upload_files");
  const { id } = await params;
  const q = await searchParams;
  const [m] = await db
    .select({
      id: media.id,
      url: media.url,
      filename: media.filename,
      mimeType: media.mimeType,
      size: media.size,
      width: media.width,
      height: media.height,
      alt: media.alt,
      caption: media.caption,
      createdAt: media.createdAt,
      author: user.name,
    })
    .from(media)
    .leftJoin(user, eq(user.id, media.uploadedBy))
    .where(eq(media.id, Number(id) || 0))
    .limit(1);
  if (!m) notFound();
  const src = mediaUrl(m);
  const isImage = m.mimeType.startsWith("image/") && m.mimeType !== "image/gif";

  return (
    <>
      <PageTitle title="Edit Media" action={{ href: "/admin/media/new", label: "Add New Media File" }} />
      <MessageNotice message={q.message} />
      <div id="poststuff">
        <div style={{ minWidth: 0 }}>
          <div className="postbox">
            <div className="inside" style={{ textAlign: "center" }}>
              {m.mimeType.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src} alt={m.alt} style={{ maxWidth: "100%", maxHeight: 520 }} />
              ) : (
                <p><a href={src} target="_blank" rel="noreferrer">📄 {m.filename}</a></p>
              )}
            </div>
          </div>
          {isImage && <ImageEditor id={m.id} src={src} filename={m.filename} mimeType={m.mimeType} />}
          <form action={updateMedia} className="postbox" style={{ marginTop: 20 }}>
            <input type="hidden" name="id" value={m.id} />
            <div className="inside">
              <p>
                <label><strong>Alternative Text</strong><br />
                  <input name="alt" type="text" className="large-text" defaultValue={m.alt} />
                </label>
                <span className="wpa-description">Describe the purpose of the image. Include the focus keyword when it fits naturally (it counts for SEO).</span>
              </p>
              <p>
                <label><strong>Caption</strong><br />
                  <textarea name="caption" rows={3} className="large-text" defaultValue={m.caption} />
                </label>
              </p>
              <button className="button-primary">Update</button>
            </div>
          </form>
        </div>
        <div>
          <div className="postbox">
            <div className="postbox-header"><h2>Save</h2></div>
            <div className="inside">
              <p>Uploaded on: <strong>{niceDate(m.createdAt)}</strong></p>
              {m.author && <p>Uploaded by: <strong>{m.author}</strong></p>}
              <p>File name: <strong>{m.filename}</strong></p>
              <p>File type: <strong>{m.mimeType}</strong></p>
              <p>File size: <strong>{fileSize(m.size)}</strong></p>
              {m.width && m.height && <p>Dimensions: <strong>{m.width} × {m.height} pixels</strong></p>}
              <p>
                File URL:
                <input type="text" readOnly value={`${siteUrl}${src}`} className="large-text" style={{ fontSize: 12 }} />
              </p>
            </div>
            <div id="major-publishing-actions">
              <form action={deleteMedia}>
                <button className="submitdelete" name="rowaction" value={`delete:${m.id}`}>Delete permanently</button>
              </form>
              <Link className="button" href="/admin/media">Back to Library</Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
