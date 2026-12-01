import { asc, count, eq, ilike } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { categories, postTags, posts, tags } from "@/db/schema";
import { requireCap } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { deleteTerms, mergeTerms, saveTerm } from "../taxonomy-actions";
import { CheckAll } from "./bulk-actions";
import { MessageNotice, Notice, PageTitle, sp } from "./ui";

type Tax = "categories" | "tags";
type Search = Record<string, string | string[] | undefined>;

async function termRows(tax: Tax, search: string) {
  if (tax === "categories") {
    return db
      .select({ id: categories.id, name: categories.name, slug: categories.slug, description: categories.description, n: count(posts.id) })
      .from(categories)
      .leftJoin(posts, eq(posts.category, categories.slug))
      .where(search ? ilike(categories.name, `%${search}%`) : undefined)
      .groupBy(categories.id)
      .orderBy(asc(categories.name));
  }
  return db
    .select({ id: tags.id, name: tags.name, slug: tags.slug, description: tags.description, n: count(postTags.postId) })
    .from(tags)
    .leftJoin(postTags, eq(postTags.tagId, tags.id))
    .where(search ? ilike(tags.name, `%${search}%`) : undefined)
    .groupBy(tags.id)
    .orderBy(asc(tags.name));
}

export async function TermsScreen({ tax, searchParams }: { tax: Tax; searchParams: Promise<Search> }) {
  await requireCap("manage_categories");
  const q = await searchParams;
  const search = sp(q.s).trim();
  const rows = await termRows(tax, search);
  const { default_category } = await getSettings();
  const single = tax === "categories" ? "Category" : "Tag";
  const title = tax === "categories" ? "Categories" : "Tags";

  return (
    <>
      <PageTitle title={title} />
      <MessageNotice message={q.message} />
      {sp(q.error) && <Notice type="error">{sp(q.error)}</Notice>}
      <form className="search-box" action={`/admin/${tax}`}>
        <input type="search" name="s" defaultValue={search} aria-label={`Search ${title}`} />
        <button className="button">Search {title}</button>
      </form>
      <div className="col-wrap" style={{ clear: "both", paddingTop: 10 }}>
        <div className="form-wrap">
          <h2>Add New {single}</h2>
          <form action={saveTerm}>
            <input type="hidden" name="taxonomy" value={tax} />
            <div className="form-field">
              <label htmlFor="tag-name">Name</label>
              <input id="tag-name" name="name" type="text" required />
              <p>The name is how it appears on your site.</p>
            </div>
            <div className="form-field">
              <label htmlFor="tag-slug">Slug</label>
              <input id="tag-slug" name="slug" type="text" />
              <p>The “slug” is the URL-friendly version of the name. It is usually all lowercase and contains only letters, numbers, and hyphens.</p>
            </div>
            <div className="form-field">
              <label htmlFor="tag-description">Description</label>
              <textarea id="tag-description" name="description" rows={5} />
              <p>{tax === "categories" ? "Shown at the top of the category page and used as its meta description." : "The description is not prominent by default."}</p>
            </div>
            <button className="button-primary">Add New {single}</button>
          </form>
        </div>
        <div>
          <form action={deleteTerms}>
            <input type="hidden" name="taxonomy" value={tax} />
            <div className="tablenav">
              <div className="actions">
                <select name="action" aria-label="Bulk actions" defaultValue="">
                  <option value="">Bulk actions</option>
                  <option value="delete">Delete</option>
                </select>
                <button className="button">Apply</button>
                <select name="merge_into" aria-label={`Merge into ${single.toLowerCase()}`} defaultValue="">
                  <option value="">Merge selected into…</option>
                  {rows.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
                <button className="button" formAction={mergeTerms}>Merge</button>
              </div>
              <span>{rows.length} items</span>
            </div>
            <table className="widefat striped">
              <thead>
                <tr>
                  <td className="check-column"><CheckAll /></td>
                  <th>Name</th>
                  <th className="hide-mobile">Description</th>
                  <th>Slug</th>
                  <th style={{ width: 70 }}>Count</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <tr className="no-items"><td colSpan={5}>No {title.toLowerCase()} found.</td></tr>
                )}
                {rows.map((r) => (
                  <tr key={r.id}>
                    <th className="check-column" scope="row">
                      {r.slug !== default_category || tax === "tags" ? <input type="checkbox" name="ids" value={r.id} aria-label={`Select ${r.name}`} /> : null}
                    </th>
                    <td>
                      <strong><Link className="row-title" href={`/admin/${tax}/${r.id}`}>{r.name}</Link></strong>
                      {tax === "categories" && r.slug === default_category && <span className="post-state"> — Default</span>}
                      <div className="row-actions">
                        <span><Link href={`/admin/${tax}/${r.id}`}>Edit</Link></span>
                        {(tax === "tags" || r.slug !== default_category) && (
                          <span className="delete"><button formAction={deleteTerms} name="rowaction" value={`delete:${r.id}`}>Delete</button></span>
                        )}
                        <span><Link href={`/${tax === "categories" ? "category" : "tag"}/${r.slug}`} target="_blank">View</Link></span>
                      </div>
                    </td>
                    <td className="hide-mobile">{r.description || <span aria-hidden>—</span>}</td>
                    <td>{r.slug}</td>
                    <td>
                      <Link href={`/admin/posts?${tax === "categories" ? "cat" : "tag"}=${r.slug}`}>{r.n}</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </form>
          {tax === "categories" && (
            <p className="wpa-description">
              Deleting a category does not delete its posts. They move to the default category, which can be changed in Settings › General.
            </p>
          )}
        </div>
      </div>
    </>
  );
}

export async function EditTermScreen({ tax, id, searchParams }: { tax: Tax; id: number; searchParams: Promise<Search> }) {
  await requireCap("manage_categories");
  const q = await searchParams;
  const t = tax === "categories" ? categories : tags;
  const [term] = await db.select().from(t).where(eq(t.id, id)).limit(1);
  if (!term) notFound();
  const single = tax === "categories" ? "Category" : "Tag";
  return (
    <>
      <PageTitle title={`Edit ${single}`} />
      {sp(q.error) && <Notice type="error">{sp(q.error)}</Notice>}
      <form action={saveTerm}>
        <input type="hidden" name="taxonomy" value={tax} />
        <input type="hidden" name="id" value={term.id} />
        <table className="form-table">
          <tbody>
            <tr>
              <th><label htmlFor="name">Name</label></th>
              <td><input id="name" name="name" className="regular-text" defaultValue={term.name} required /></td>
            </tr>
            <tr>
              <th><label htmlFor="slug">Slug</label></th>
              <td>
                <input id="slug" name="slug" className="regular-text" defaultValue={term.slug} />
                <p className="wpa-description">Changing the slug changes the archive URL.</p>
              </td>
            </tr>
            <tr>
              <th><label htmlFor="description">Description</label></th>
              <td><textarea id="description" name="description" rows={5} className="large-text" defaultValue={term.description} /></td>
            </tr>
          </tbody>
        </table>
        <p style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <button className="button-primary">Update</button>
          <Link href={`/admin/${tax}`}>Back to {tax === "categories" ? "Categories" : "Tags"}</Link>
        </p>
      </form>
    </>
  );
}
