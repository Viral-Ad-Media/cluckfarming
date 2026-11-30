import { requireAdmin } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { saveSettings } from "../../settings-actions";
import { MessageNotice, PageTitle } from "../../_components/ui";

export const metadata = { title: "Reading Settings" };

export default async function ReadingSettings({ searchParams }: PageProps<"/admin/settings/reading">) {
  await requireAdmin();
  const [s, q] = await Promise.all([getSettings(), searchParams]);
  return (
    <>
      <PageTitle title="Reading Settings" />
      <MessageNotice message={q.message} />
      <form action={saveSettings}>
        <input type="hidden" name="_back" value="/admin/settings/reading" />
        <input type="hidden" name="_has_blog_public" value="1" />
        <table className="form-table">
          <tbody>
            <tr>
              <th><label htmlFor="posts_per_page">Blog pages show at most</label></th>
              <td><input id="posts_per_page" name="posts_per_page" type="number" min={1} max={100} className="small-text" defaultValue={s.posts_per_page} /> posts</td>
            </tr>
            <tr>
              <th>Search engine visibility</th>
              <td>
                <label>
                  <input type="checkbox" name="blog_public_off" defaultChecked={s.blog_public !== "1"} />
                  Discourage search engines from indexing this site
                </label>
                <p className="wpa-description">It is up to search engines to honor this request. Adds noindex to every page and blocks crawling in robots.txt.</p>
              </td>
            </tr>
          </tbody>
        </table>
        <p><button className="button-primary">Save Changes</button></p>
      </form>
    </>
  );
}
