import { requireAdmin } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { saveSettings } from "../../settings-actions";
import { MessageNotice, PageTitle } from "../../_components/ui";

export const metadata = { title: "Titles & Meta" };

const SEPARATORS = ["|", "-", "–", "—", "·", "•", "»", "/", ":"];

export default async function TitlesMeta({ searchParams }: PageProps<"/admin/seo/titles">) {
  await requireAdmin();
  const [s, q] = await Promise.all([getSettings(), searchParams]);
  return (
    <>
      <PageTitle title="Titles & Meta" />
      <MessageNotice message={q.message} />
      <p className="wpa-description">
        These defaults apply when a post or page has no SEO title or meta description of its own. Set those per post in the Rank Math box of the editor.
      </p>
      <form action={saveSettings}>
        <input type="hidden" name="_back" value="/admin/seo/titles" />
        <table className="form-table">
          <tbody>
            <tr>
              <th>Title separator</th>
              <td>
                <fieldset className="sep-choices">
                  {SEPARATORS.map((sep) => (
                    <label key={sep}>
                      <input type="radio" name="title_separator" value={sep} defaultChecked={s.title_separator === sep} />
                      <span>{sep}</span>
                    </label>
                  ))}
                </fieldset>
                <p className="wpa-description">
                  Browser tabs and search results show titles like “Post title {s.title_separator} {s.blogname}”.
                </p>
              </td>
            </tr>
            <tr>
              <th><label htmlFor="home_meta_description">Homepage meta description</label></th>
              <td>
                <textarea id="home_meta_description" name="home_meta_description" rows={3} className="large-text" maxLength={300} defaultValue={s.home_meta_description} />
                <p className="wpa-description">Shown under the homepage in search results. Aim for 120–160 characters.</p>
              </td>
            </tr>
          </tbody>
        </table>
        <p><button className="button-primary">Save Changes</button></p>
      </form>
    </>
  );
}
