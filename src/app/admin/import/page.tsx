import { requireAdmin } from "@/lib/session";
import { importContent } from "../tools-actions";
import { MessageNotice, Notice, PageTitle, sp } from "../_components/ui";

export const metadata = { title: "Import" };

export default async function Import({ searchParams }: PageProps<"/admin/import">) {
  await requireAdmin();
  const q = await searchParams;
  const error = sp(q.error);
  return (
    <>
      <PageTitle title="Import" />
      <MessageNotice message={q.message} />
      {error && <Notice type="error">{error}</Notice>}
      <p>Bring posts and pages in from another site. Two kinds of file work:</p>
      <table className="widefat striped" style={{ maxWidth: 820, marginBottom: 20 }}>
        <thead><tr><th>Importer</th><th>Description</th></tr></thead>
        <tbody>
          <tr>
            <td><strong>WordPress</strong></td>
            <td>The .xml file from WordPress › Tools › Export. Posts, pages, categories, tags, featured images (linked from the old site) and Rank Math or Yoast keywords, titles and descriptions come across. Content is converted to the editor’s Markdown; shortcodes and scripts are removed.</td>
          </tr>
          <tr>
            <td><strong>CluckFarming</strong></td>
            <td>The .json file from Tools › Export on this site. Includes affiliate products and redirections.</td>
          </tr>
        </tbody>
      </table>
      <form action={importContent} className="postbox" style={{ maxWidth: 820 }}>
        <div className="inside">
          <p>
            <label htmlFor="import-file"><strong>Choose a file from your computer</strong> (maximum size: 3.5 MB)</label><br />
            <input id="import-file" type="file" name="file" accept=".xml,.json,application/xml,text/xml,application/json" required />
          </p>
          <p><label><input type="checkbox" name="keep_status" /> Keep each item’s status (published items go live right away)</label></p>
          <p><label><input type="checkbox" name="import_settings" /> Also import the site title, tagline and other settings from the file</label></p>
          <p className="wpa-description">Items whose URL slug already exists here are skipped, so importing the same file twice is safe. Without the first box, everything arrives as drafts for you to review.</p>
          <p><button className="button-primary">Upload file and import</button></p>
        </div>
      </form>
    </>
  );
}
