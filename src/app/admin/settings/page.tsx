import { asc } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { saveSettings } from "../settings-actions";
import { MessageNotice, PageTitle } from "../_components/ui";

export const metadata = { title: "General Settings" };
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";

export default async function GeneralSettings({ searchParams }: PageProps<"/admin/settings">) {
  await requireAdmin();
  const [s, cats, q] = await Promise.all([getSettings(), db.select().from(categories).orderBy(asc(categories.name)), searchParams]);
  return (
    <>
      <PageTitle title="General Settings" />
      <MessageNotice message={q.message} />
      <form action={saveSettings}>
        <input type="hidden" name="_back" value="/admin/settings" />
        <table className="form-table">
          <tbody>
            <tr>
              <th><label htmlFor="blogname">Site Title</label></th>
              <td><input id="blogname" name="blogname" className="regular-text" defaultValue={s.blogname} /></td>
            </tr>
            <tr>
              <th><label htmlFor="blogdescription">Tagline</label></th>
              <td>
                <input id="blogdescription" name="blogdescription" className="regular-text" defaultValue={s.blogdescription} />
                <p className="wpa-description">In a few words, explain what this site is about.</p>
              </td>
            </tr>
            <tr>
              <th>Site Address (URL)</th>
              <td>
                <input className="regular-text" value={siteUrl} readOnly disabled />
                <p className="wpa-description">Set with the NEXT_PUBLIC_SITE_URL environment variable on the host.</p>
              </td>
            </tr>
            <tr>
              <th><label htmlFor="admin_email">Administration Email Address</label></th>
              <td>
                <input id="admin_email" name="admin_email" type="email" className="regular-text" defaultValue={s.admin_email} />
                <p className="wpa-description">Used for site notices. Who may create an account is controlled by Users › Add New and the ADMIN_EMAILS environment variable.</p>
              </td>
            </tr>
            <tr>
              <th><label htmlFor="default_category">Default Post Category</label></th>
              <td>
                <select id="default_category" name="default_category" defaultValue={s.default_category}>
                  {cats.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                </select>
              </td>
            </tr>
          </tbody>
        </table>
        <p><button className="button-primary">Save Changes</button></p>
      </form>
    </>
  );
}
