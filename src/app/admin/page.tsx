import { and, avg, count, desc, eq, ne, sql } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { affiliateProducts, categories, media, posts, redirects, user } from "@/db/schema";
import { postUrl } from "@/lib/posts";
import { can } from "@/lib/roles";
import { requireEditor } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { quickDraft } from "./actions";
import { Icon } from "./_components/icons";
import { Notice, PageTitle, ScorePill, niceDate, sp } from "./_components/ui";

export const metadata = { title: "Dashboard" };

export default async function Dashboard({ searchParams }: PageProps<"/admin">) {
  const me = await requireEditor();
  const q = await searchParams;
  const s = await getSettings();
  const live = and(eq(posts.type, "post"), ne(posts.status, "trash"));

  const [
    [{ n: postCount }],
    [{ n: pageCount }],
    [{ n: catCount }],
    [{ n: mediaCount }],
    [{ n: productCount }],
    [{ n: redirectCount }],
    recent,
    drafts,
    [seo],
    weakest,
  ] = await Promise.all([
    db.select({ n: count() }).from(posts).where(and(eq(posts.type, "post"), eq(posts.status, "published"))),
    db.select({ n: count() }).from(posts).where(and(eq(posts.type, "page"), eq(posts.status, "published"))),
    db.select({ n: count() }).from(categories),
    db.select({ n: count() }).from(media),
    db.select({ n: count() }).from(affiliateProducts),
    db.select({ n: count() }).from(redirects),
    db
      .select({ id: posts.id, title: posts.title, slug: posts.slug, publishedAt: posts.publishedAt, type: posts.type })
      .from(posts)
      .where(and(eq(posts.status, "published"), eq(posts.type, "post")))
      .orderBy(desc(posts.publishedAt))
      .limit(5),
    db
      .select({ id: posts.id, title: posts.title, updatedAt: posts.updatedAt, author: user.name })
      .from(posts)
      .leftJoin(user, eq(user.id, posts.authorId))
      .where(and(eq(posts.type, "post"), sql`${posts.status} in ('draft','pending')`, can(me.role, "edit_others_posts") ? undefined : eq(posts.authorId, me.id)))
      .orderBy(desc(posts.updatedAt))
      .limit(4),
    db
      .select({
        avg: avg(posts.seoScore),
        good: sql<number>`count(*) filter (where ${posts.seoScore} >= 80 and ${posts.focusKeyword} <> '')`.mapWith(Number),
        ok: sql<number>`count(*) filter (where ${posts.seoScore} between 50 and 79 and ${posts.focusKeyword} <> '')`.mapWith(Number),
        bad: sql<number>`count(*) filter (where ${posts.seoScore} < 50 and ${posts.focusKeyword} <> '')`.mapWith(Number),
        nokw: sql<number>`count(*) filter (where ${posts.focusKeyword} = '')`.mapWith(Number),
      })
      .from(posts)
      .where(live),
    db
      .select({ id: posts.id, title: posts.title, seoScore: posts.seoScore, focusKeyword: posts.focusKeyword })
      .from(posts)
      .where(live)
      .orderBy(posts.seoScore)
      .limit(5),
  ]);
  const avgScore = Math.round(Number(seo.avg ?? 0));

  return (
    <>
      <PageTitle title="Dashboard" />
      {sp(q.denied) && <Notice type="error">Sorry, you are not allowed to access that page.</Notice>}
      {sp(q.drafted) && (
        <Notice>
          Draft saved. <Link href={`/admin/posts/${sp(q.drafted)}`}>Edit draft</Link>
        </Notice>
      )}

      <div className="welcome-panel">
        <h2>Welcome to {s.blogname}!</h2>
        <p>Write a guide, check its Rank Math score, add affiliate products and keep the site tidy, all from here.</p>
        <div className="welcome-panel-columns">
          <div>
            <h3>Author rich content</h3>
            <p><Link href="/admin/posts/new">Write your first blog post</Link></p>
            {can(me.role, "edit_pages") && <p><Link href="/admin/pages/new">Add an About page</Link></p>}
          </div>
          <div>
            <h3>Earn from your guides</h3>
            {can(me.role, "manage_products") ? (
              <p><Link href="/admin/products/new">Add an affiliate product</Link> and drop it into any post.</p>
            ) : (
              <p>Affiliate product boxes can be inserted from the editor toolbar.</p>
            )}
          </div>
          <div>
            <h3>Rank higher</h3>
            <p><Link href="/admin/seo">Open the Rank Math SEO dashboard</Link> to find posts that need work.</p>
            {can(me.role, "manage_options") && <p><Link href="/admin/menus">Manage menus</Link> and <Link href="/admin/widgets">widgets</Link></p>}
          </div>
        </div>
      </div>

      <div className="dashboard-widgets">
        <div>
          <div className="postbox">
            <div className="postbox-header"><h2>At a Glance</h2></div>
            <div className="inside">
              <ul className="at-a-glance">
                <li><Icon name="posts" /><Link href="/admin/posts">{postCount} Posts</Link></li>
                <li><Icon name="pages" /><Link href="/admin/pages">{pageCount} Pages</Link></li>
                <li><Icon name="posts" /><Link href="/admin/categories">{catCount} Categories</Link></li>
                <li><Icon name="media" /><Link href="/admin/media">{mediaCount} Media items</Link></li>
                <li><Icon name="products" /><Link href="/admin/products">{productCount} Affiliate products</Link></li>
                <li><Icon name="tools" /><Link href="/admin/seo/redirections">{redirectCount} Redirections</Link></li>
              </ul>
              <p style={{ marginBottom: 0, color: "#646970" }}>
                Search engines are {s.blog_public === "1" ? "allowed" : <strong style={{ color: "#b32d2e" }}>discouraged</strong>} to index this site.
              </p>
            </div>
          </div>

          <div className="postbox">
            <div className="postbox-header"><h2>Activity</h2></div>
            <div className="inside">
              <h3 style={{ marginTop: 0 }}>Recently Published</h3>
              <ul className="activity-list">
                {recent.map((p) => (
                  <li key={p.id}>
                    <span>{niceDate(p.publishedAt)}</span>
                    <span>
                      <Link href={`/admin/posts/${p.id}`}>{p.title}</Link>{" "}
                      <Link href={postUrl(p)} target="_blank" style={{ color: "#646970" }}>↗</Link>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div>
          <div className="postbox">
            <div className="postbox-header"><h2>Rank Math Overview</h2></div>
            <div className="inside">
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{ fontSize: 40, fontWeight: 300, color: "#1d2327" }}>
                  {avgScore}
                  <span style={{ fontSize: 16, color: "#646970" }}> / 100</span>
                </div>
                <div>
                  Average SEO score
                  <br />
                  <span style={{ color: "#10b981" }}>● {seo.good} good</span> · <span style={{ color: "#f59e0b" }}>● {seo.ok} ok</span> ·{" "}
                  <span style={{ color: "#ef4444" }}>● {seo.bad} poor</span> · {seo.nokw} without keyword
                </div>
              </div>
              <h3>Needs attention</h3>
              <ul className="activity-list">
                {weakest.map((p) => (
                  <li key={p.id} style={{ gridTemplateColumns: "90px 1fr" }}>
                    <ScorePill score={p.seoScore} keyword={p.focusKeyword} />
                    <Link href={`/admin/posts/${p.id}`}>{p.title}</Link>
                  </li>
                ))}
              </ul>
              <p style={{ marginBottom: 0 }}><Link href="/admin/seo">View all SEO scores →</Link></p>
            </div>
          </div>

          {can(me.role, "edit_posts") && (
            <div className="postbox">
              <div className="postbox-header"><h2>Quick Draft</h2></div>
              <div className="inside">
                <form action={quickDraft} style={{ display: "grid", gap: 10 }}>
                  <label>
                    Title
                    <input type="text" name="title" className="large-text" autoComplete="off" />
                  </label>
                  <label>
                    Content
                    <textarea name="content" rows={4} className="large-text" placeholder="What's on your mind?" />
                  </label>
                  <p style={{ margin: 0 }}><button className="button-primary">Save Draft</button></p>
                </form>
                {drafts.length > 0 && (
                  <>
                    <h3>Your Recent Drafts</h3>
                    <ul className="activity-list">
                      {drafts.map((d) => (
                        <li key={d.id}>
                          <span>{niceDate(d.updatedAt)}</span>
                          <Link href={`/admin/posts/${d.id}`}>{d.title}</Link>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
