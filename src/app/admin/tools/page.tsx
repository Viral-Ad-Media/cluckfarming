import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { PageTitle } from "../_components/ui";

export const metadata = { title: "Tools" };

export default async function Tools() {
  await requireAdmin();
  return (
    <>
      <PageTitle title="Tools" />
      <div className="tool-cards">
        <div className="card">
          <h2>Import</h2>
          <p>Move posts and pages in from a WordPress site, or restore a CluckFarming export.</p>
          <p><Link className="button" href="/admin/import">Run Importer</Link></p>
        </div>
        <div className="card">
          <h2>Export</h2>
          <p>Download your content as a file you can keep as a backup or import elsewhere.</p>
          <p><Link className="button" href="/admin/export">Export content</Link></p>
        </div>
        <div className="card">
          <h2>Redirections</h2>
          <p>Send old URLs to new ones so links and search rankings keep working.</p>
          <p><Link className="button" href="/admin/seo/redirections">Manage redirections</Link></p>
        </div>
        <div className="card">
          <h2>Categories and Tags Converter</h2>
          <p>Merge or reassign terms in bulk from the Categories and Tags screens using Bulk actions.</p>
          <p><Link className="button" href="/admin/tags">Go to Tags</Link></p>
        </div>
      </div>
    </>
  );
}
