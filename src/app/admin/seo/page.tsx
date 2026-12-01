import { asc, ne } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { posts, redirects } from "@/db/schema";
import { can } from "@/lib/roles";
import { parseKeywords } from "@/lib/seo";
import { requireCap } from "@/lib/session";
import { rescoreAll } from "../actions";
import { MessageNotice, PageTitle, ScorePill } from "../_components/ui";

export const metadata = { title: "Rank Math SEO" };

export default async function SeoDashboard({ searchParams }: PageProps<"/admin/seo">) {
  const me = await requireCap("edit_posts");
  const q = await searchParams;
  const rows = await db
    .select({ id: posts.id, title: posts.title, type: posts.type, status: posts.status, focusKeyword: posts.focusKeyword, seoScore: posts.seoScore, noindex: posts.noindex })
    .from(posts)
    .where(ne(posts.status, "trash"))
    .orderBy(asc(posts.seoScore), asc(posts.title));
  const redirectCount = (await db.select({ id: redirects.id }).from(redirects)).length;

  const scored = rows.filter((r) => parseKeywords(r.focusKeyword).length);
  const good = scored.filter((r) => r.seoScore >= 80).length;
  const ok = scored.filter((r) => r.seoScore >= 50 && r.seoScore < 80).length;
  const bad = scored.length - good - ok;
  const missing = rows.length - scored.length;
  const avg = scored.length ? Math.round(scored.reduce((s, r) => s + r.seoScore, 0) / scored.length) : 0;
  const pct = (n: number) => (rows.length ? `${(n / rows.length) * 100}%` : "0%");

  return (
    <>
      <PageTitle title="Rank Math SEO Dashboard" />
      <MessageNotice message={q.message} />
      <div className="dashboard-widgets">
        <div className="postbox">
          <div className="postbox-header"><h2>SEO Overview</h2></div>
          <div className="inside">
            <p style={{ fontSize: 40, fontWeight: 600, margin: "4px 0" }}>
              {avg}<span style={{ fontSize: 16, color: "#646970" }}> / 100 average</span>
            </p>
            <div className="seo-dist" aria-hidden>
              <span style={{ width: pct(good), background: "#10b981" }} />
              <span style={{ width: pct(ok), background: "#f59e0b" }} />
              <span style={{ width: pct(bad), background: "#ef4444" }} />
              <span style={{ width: pct(missing), background: "#c3c4c7" }} />
            </div>
            <ul className="seo-legend">
              <li><b style={{ background: "#10b981" }} />Good (80+): {good}</li>
              <li><b style={{ background: "#f59e0b" }} />Needs work (50–79): {ok}</li>
              <li><b style={{ background: "#ef4444" }} />Poor (under 50): {bad}</li>
              <li><b style={{ background: "#c3c4c7" }} />No focus keyword: {missing}</li>
            </ul>
            {can(me.role, "edit_others_posts") && (
              <form action={rescoreAll}>
                <button className="button">Recalculate all scores</button>
              </form>
            )}
          </div>
        </div>
        <div className="postbox">
          <div className="postbox-header"><h2>Modules</h2></div>
          <div className="inside">
            <ul className="seo-modules">
              <li><strong>SEO Analysis</strong> — live 0–100 score and checklist in every post and page editor.</li>
              <li><strong>Sitemap</strong> — <a href="/sitemap.xml" target="_blank">/sitemap.xml</a> lists every published, indexable post and page.</li>
              <li><strong>Schema</strong> — BlogPosting structured data on every post.</li>
              {me.role === "administrator" && (
                <>
                  <li><strong>Titles &amp; Meta</strong> — <Link href="/admin/seo/titles">separator and homepage description</Link>.</li>
                  <li><strong>Redirections</strong> — <Link href="/admin/seo/redirections">{redirectCount} redirection{redirectCount === 1 ? "" : "s"}</Link>. Changing a post&apos;s URL adds one automatically.</li>
                </>
              )}
            </ul>
          </div>
        </div>
      </div>

      <h2 className="wpa-h2">Content scores</h2>
      <table className="widefat striped">
        <thead>
          <tr>
            <th>Title</th>
            <th className="hide-mobile">Type</th>
            <th>Focus keyword</th>
            <th>SEO</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>
                <strong><Link className="row-title" href={`/admin/${r.type === "page" ? "pages" : "posts"}/${r.id}`}>{r.title || "(no title)"}</Link></strong>
                {r.status !== "published" && <span className="post-state"> — {r.status === "pending" ? "Pending" : "Draft"}</span>}
                {r.noindex && <span className="post-state"> — noindex</span>}
              </td>
              <td className="hide-mobile">{r.type === "page" ? "Page" : "Post"}</td>
              <td>{parseKeywords(r.focusKeyword)[0] ?? <span style={{ color: "#b32d2e" }}>Not set</span>}</td>
              <td><ScorePill score={r.seoScore} keyword={r.focusKeyword} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
