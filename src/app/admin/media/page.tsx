import { and, count, desc, eq, ilike, like, or } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { media, user } from "@/db/schema";
import { requireCap } from "@/lib/session";
import { deleteMedia } from "../media-actions";
import { CheckAll } from "../_components/bulk-actions";
import { fileSize, mediaUrl } from "../_components/media-url";
import { MessageNotice, PageTitle, Pagination, niceDate, sp } from "../_components/ui";

export const metadata = { title: "Media Library" };
const PER = 60;

export default async function MediaLibrary({ searchParams }: PageProps<"/admin/media">) {
  await requireCap("upload_files");
  const q = await searchParams;
  const mode = sp(q.mode) === "list" ? "list" : "grid";
  const search = sp(q.s).trim();
  const kind = sp(q.type);
  const page = Math.max(1, Number(sp(q.paged)) || 1);
  const cond = and(
    search ? or(ilike(media.filename, `%${search}%`), ilike(media.alt, `%${search}%`)) : undefined,
    kind === "image" ? like(media.mimeType, "image/%") : kind === "pdf" ? eq(media.mimeType, "application/pdf") : undefined,
  );
  const [{ total }] = await db.select({ total: count() }).from(media).where(cond);
  const rows = await db
    .select({
      id: media.id,
      url: media.url,
      filename: media.filename,
      mimeType: media.mimeType,
      size: media.size,
      alt: media.alt,
      width: media.width,
      height: media.height,
      createdAt: media.createdAt,
      author: user.name,
    })
    .from(media)
    .leftJoin(user, eq(user.id, media.uploadedBy))
    .where(cond)
    .orderBy(desc(media.createdAt), desc(media.id))
    .limit(PER)
    .offset((page - 1) * PER);
  const link = (patch: Record<string, string | number>) => {
    const p = new URLSearchParams({ mode, ...(search ? { s: search } : {}), ...(kind ? { type: kind } : {}) });
    for (const [k, v] of Object.entries(patch)) p.set(k, String(v));
    return `/admin/media?${p}`;
  };

  return (
    <>
      <PageTitle title="Media Library" action={{ href: "/admin/media/new", label: "Add New Media File" }} />
      <MessageNotice message={q.message} />
      <form className="tablenav" action="/admin/media" style={{ background: "#fff", border: "1px solid #c3c4c7", padding: "8px 12px" }}>
        <div className="actions">
          <Link href={link({ mode: "list" })} className="button" aria-current={mode === "list"} title="List view">☰</Link>
          <Link href={link({ mode: "grid" })} className="button" aria-current={mode === "grid"} title="Grid view">▦</Link>
          <input type="hidden" name="mode" value={mode} />
          <select name="type" defaultValue={kind} aria-label="Filter by type">
            <option value="">All media items</option>
            <option value="image">Images</option>
            <option value="pdf">Documents</option>
          </select>
          <button className="button">Filter</button>
        </div>
        <input type="search" name="s" defaultValue={search} placeholder="Search media" aria-label="Search media" />
      </form>

      {mode === "grid" ? (
        <div className="media-grid">
          {rows.map((m) => (
            <Link key={m.id} href={`/admin/media/${m.id}`} title={m.filename}>
              {m.mimeType.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mediaUrl(m)} alt={m.alt} loading="lazy" />
              ) : (
                <span className="file">📄 {m.filename}</span>
              )}
            </Link>
          ))}
          {rows.length === 0 && <p>No media files found.</p>}
        </div>
      ) : (
        <form action={deleteMedia}>
          <div className="tablenav">
            <div className="actions">
              <select name="action" defaultValue="" aria-label="Bulk actions">
                <option value="">Bulk actions</option>
                <option value="delete">Delete permanently</option>
              </select>
              <button className="button">Apply</button>
            </div>
          </div>
          <table className="widefat striped">
            <thead>
              <tr>
                <td className="check-column"><CheckAll /></td>
                <th>File</th>
                <th className="hide-mobile">Author</th>
                <th className="hide-mobile">Size</th>
                <th className="hide-mobile">Date</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.id}>
                  <th className="check-column" scope="row"><input type="checkbox" name="ids" value={m.id} aria-label={`Select ${m.filename}`} /></th>
                  <td>
                    <div style={{ display: "flex", gap: 10 }}>
                      <span className="column-thumb">
                        {m.mimeType.startsWith("image/") && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={mediaUrl(m)} alt="" loading="lazy" />
                        )}
                      </span>
                      <div>
                        <strong><Link className="row-title" href={`/admin/media/${m.id}`}>{m.filename}</Link></strong>
                        <br />
                        <span style={{ color: "#646970" }}>{m.width && m.height ? `${m.width} × ${m.height}` : m.mimeType}</span>
                        <div className="row-actions">
                          <span><Link href={`/admin/media/${m.id}`}>Edit</Link></span>
                          <span className="delete"><button formAction={deleteMedia} name="rowaction" value={`delete:${m.id}`}>Delete Permanently</button></span>
                          <span><a href={mediaUrl(m)} target="_blank" rel="noreferrer">View</a></span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="hide-mobile">{m.author ?? "—"}</td>
                  <td className="hide-mobile">{fileSize(m.size)}</td>
                  <td className="hide-mobile">{niceDate(m.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </form>
      )}
      <div className="tablenav">
        <span />
        <Pagination page={page} pages={Math.max(1, Math.ceil(total / PER))} total={total} href={(p) => link({ paged: p })} />
      </div>
    </>
  );
}
