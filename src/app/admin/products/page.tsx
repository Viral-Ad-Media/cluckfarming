import { asc, ilike } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { affiliateProducts, posts } from "@/db/schema";
import { safeUrl } from "@/lib/affiliate";
import { requireCap } from "@/lib/session";
import { deleteProducts } from "../product-actions";
import { CheckAll } from "../_components/bulk-actions";
import { MessageNotice, PageTitle, sp } from "../_components/ui";

export const metadata = { title: "Affiliate Products" };

export default async function Products({ searchParams }: PageProps<"/admin/products">) {
  await requireCap("manage_products");
  const q = await searchParams;
  const search = sp(q.s).trim();
  const rows = await db
    .select()
    .from(affiliateProducts)
    .where(search ? ilike(affiliateProducts.name, `%${search}%`) : undefined)
    .orderBy(asc(affiliateProducts.name));
  // Which posts use each product.
  const usage = await db.select({ id: posts.id, title: posts.title, content: posts.content }).from(posts);
  const usedIn = (id: number) => usage.filter((p) => new RegExp(`::product\\{[^}]*\\bid\\s*=\\s*"?${id}\\b`).test(p.content));

  return (
    <>
      <PageTitle title="Affiliate Products" action={{ href: "/admin/products/new", label: "Add New Product" }} />
      <MessageNotice message={q.message} />
      <form className="search-box" action="/admin/products">
        <input type="search" name="s" defaultValue={search} aria-label="Search products" />
        <button className="button">Search Products</button>
      </form>
      <form action={deleteProducts}>
        <div className="tablenav">
          <div className="actions">
            <select name="action" defaultValue="" aria-label="Bulk actions">
              <option value="">Bulk actions</option>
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
              <th style={{ width: 70 }}>Image</th>
              <th>Name</th>
              <th className="hide-mobile">Price</th>
              <th className="hide-mobile">Used in</th>
              <th className="hide-mobile">Shortcode</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr className="no-items"><td colSpan={6}>No affiliate products yet. <Link href="/admin/products/new">Add your first product</Link>.</td></tr>
            )}
            {rows.map((r) => {
              const used = usedIn(r.id);
              return (
                <tr key={r.id}>
                  <th className="check-column" scope="row"><input type="checkbox" name="ids" value={r.id} aria-label={`Select ${r.name}`} /></th>
                  <td className="column-thumb">
                    {r.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.image} alt="" />
                    )}
                  </td>
                  <td>
                    <strong><Link className="row-title" href={`/admin/products/${r.id}`}>{r.name}</Link></strong>
                    {r.badge && <span className="post-state"> — {r.badge}</span>}
                    <div className="row-actions">
                      <span><Link href={`/admin/products/${r.id}`}>Edit</Link></span>
                      <span><a href={safeUrl(r.url)} target="_blank" rel="noreferrer">Visit link</a></span>
                      <span className="delete"><button formAction={deleteProducts} name="rowaction" value={`delete:${r.id}`}>Delete</button></span>
                    </div>
                  </td>
                  <td className="hide-mobile">{r.price || "—"}</td>
                  <td className="hide-mobile">
                    {used.length
                      ? used.map((u, i) => (
                          <span key={u.id}>{i > 0 && ", "}<Link href={`/admin/posts/${u.id}`}>{u.title}</Link></span>
                        ))
                      : "—"}
                  </td>
                  <td className="hide-mobile"><code>::product{`{id=${r.id}}`}</code></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </form>
    </>
  );
}
