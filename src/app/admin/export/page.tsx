import { requireAdmin } from "@/lib/session";
import { PageTitle } from "../_components/ui";

export const metadata = { title: "Export" };

const CHOICES = [
  ["all", "All content", "Posts, pages, categories, tags, affiliate products, redirections and settings. Media files are not included."],
  ["posts", "Posts", "Posts with their categories and tags."],
  ["pages", "Pages", ""],
  ["products", "Affiliate Products", ""],
  ["redirects", "Redirections", ""],
] as const;

export default async function Export() {
  await requireAdmin();
  return (
    <>
      <PageTitle title="Export" />
      <p>When you click the button below, a JSON file is downloaded to your computer.</p>
      <p>It holds your content in a form that <strong>Tools › Import</strong> on this site (or a copy of it) can read back, so you can keep a backup or move content between sites.</p>
      <h2 className="wpa-h2">Choose what to export</h2>
      <form method="get" action="/admin/export/download">
        <fieldset>
          {CHOICES.map(([value, label, help], i) => (
            <p key={value}>
              <label><input type="radio" name="content" value={value} defaultChecked={i === 0} /> {label}</label>
              {help && <span className="wpa-description" style={{ display: "block", marginLeft: 24 }}>{help}</span>}
            </p>
          ))}
        </fieldset>
        <p><button className="button-primary">Download Export File</button></p>
      </form>
    </>
  );
}
