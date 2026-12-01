import { desc, eq, ilike, or } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { redirects } from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { redirectsAction, saveRedirect } from "../../settings-actions";
import { CheckAll } from "../../_components/bulk-actions";
import { MessageNotice, niceDate, Notice, PageTitle, sp } from "../../_components/ui";

export const metadata = { title: "Redirections" };

const CODES: Record<number, string> = {
  301: "301 Permanent Move",
  302: "302 Temporary Move",
  307: "307 Temporary Redirect",
  410: "410 Content Deleted",
};

export default async function Redirections({ searchParams }: PageProps<"/admin/seo/redirections">) {
  await requireAdmin();
  const q = await searchParams;
  const search = sp(q.s).trim();
  const editId = Number(sp(q.edit)) || 0;
  const rows = await db
    .select()
    .from(redirects)
    .where(search ? or(ilike(redirects.source, `%${search}%`), ilike(redirects.destination, `%${search}%`)) : undefined)
    .orderBy(desc(redirects.createdAt));
  const editing = editId ? (await db.select().from(redirects).where(eq(redirects.id, editId)).limit(1))[0] : undefined;
  const error = sp(q.error);

  return (
    <>
      <PageTitle title="Redirections" />
      <MessageNotice message={q.message} />
      {error && <Notice type="error">{error}</Notice>}

      <div className="postbox" style={{ maxWidth: 900 }}>
        <div className="postbox-header"><h2>{editing ? "Edit redirection" : "Add new redirection"}</h2></div>
        <div className="inside">
          <form action={saveRedirect} key={editing?.id ?? "new"}>
            {editing && <input type="hidden" name="id" value={editing.id} />}
            <table className="form-table">
              <tbody>
                <tr>
                  <th><label htmlFor="source">Source URL</label></th>
                  <td>
                    <input id="source" name="source" required className="regular-text" placeholder="/old-post-url" defaultValue={editing?.source} />
                    <p className="wpa-description">The old path on this site, for example /old-post-url.</p>
                  </td>
                </tr>
                <tr>
                  <th><label htmlFor="destination">Destination URL</label></th>
                  <td>
                    <input id="destination" name="destination" className="regular-text" placeholder="/2024/05/01/new-post" defaultValue={editing?.destination} />
                    <p className="wpa-description">A path on this site or a full https:// address. Leave empty for 410.</p>
                  </td>
                </tr>
                <tr>
                  <th>Redirection type</th>
                  <td>
                    {Object.entries(CODES).map(([code, label]) => (
                      <label key={code} style={{ display: "block", marginBottom: 4 }}>
                        <input type="radio" name="code" value={code} defaultChecked={(editing?.code ?? 301) === Number(code)} /> {label}
                      </label>
                    ))}
                  </td>
                </tr>
              </tbody>
            </table>
            <p>
              <button className="button-primary">{editing ? "Update Redirection" : "Add Redirection"}</button>{" "}
              {editing && <Link className="button" href="/admin/seo/redirections">Cancel</Link>}
            </p>
          </form>
        </div>
      </div>

      <form className="search-box" action="/admin/seo/redirections">
        <input type="search" name="s" defaultValue={search} aria-label="Search redirections" />
        <button className="button">Search</button>
      </form>
      <form action={redirectsAction}>
        <div className="tablenav">
          <div className="actions">
            <select name="action" defaultValue="" aria-label="Bulk actions">
              <option value="">Bulk actions</option>
              <option value="activate">Activate</option>
              <option value="deactivate">Deactivate</option>
              <option value="reset">Reset hits</option>
              <option value="delete">Delete</option>
            </select>
            <button className="button">Apply</button>
          </div>
          <span>{rows.length} items</span>
        </div>
        <table className="widefat striped">
          <thead>
            <tr>
              <td className="check-column"><CheckAll /></td>
              <th>From</th>
              <th>To</th>
              <th className="hide-mobile">Type</th>
              <th className="hide-mobile">Hits</th>
              <th className="hide-mobile">Last accessed</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr className="no-items"><td colSpan={6}>No redirections yet. When you change a published post&apos;s URL, one is added here for you.</td></tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className={r.enabled ? "" : "inactive"}>
                <th className="check-column" scope="row"><input type="checkbox" name="ids" value={r.id} aria-label={`Select ${r.source}`} /></th>
                <td>
                  <strong><Link className="row-title" href={`/admin/seo/redirections?edit=${r.id}`}>{r.source}</Link></strong>
                  {!r.enabled && <span className="post-state"> — Inactive</span>}
                  <div className="row-actions">
                    <span><Link href={`/admin/seo/redirections?edit=${r.id}`}>Edit</Link></span>
                    <span>
                      <button formAction={redirectsAction} name="rowaction" value={`${r.enabled ? "deactivate" : "activate"}:${r.id}`}>
                        {r.enabled ? "Deactivate" : "Activate"}
                      </button>
                    </span>
                    <span className="delete"><button formAction={redirectsAction} name="rowaction" value={`delete:${r.id}`}>Delete</button></span>
                  </div>
                </td>
                <td style={{ wordBreak: "break-all" }}>{r.code === 410 ? <em>Gone</em> : r.destination}</td>
                <td className="hide-mobile">{r.code}</td>
                <td className="hide-mobile">{r.hits}</td>
                <td className="hide-mobile">{r.lastHitAt ? niceDate(r.lastHitAt) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </form>
    </>
  );
}
