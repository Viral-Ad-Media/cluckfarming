import { and, asc, count, desc, eq, ilike, inArray, ne, or, sql, type SQL } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { categories, postTags, posts, tags, user } from "@/db/schema";
import { postUrl } from "@/lib/posts";
import { can } from "@/lib/roles";
import { requireCap } from "@/lib/session";
import { emptyTrash, postsAction } from "../actions";
import { BulkActions, CheckAll } from "./bulk-actions";
import { MessageNotice, PageTitle, Pagination, ScorePill, sp, wpDate } from "./ui";

const PER_PAGE = 20;
const STATUS_LABEL = { published: "Published", draft: "Drafts", pending: "Pending", trash: "Trash" } as const;

type Search = Record<string, string | string[] | undefined>;

export async function PostsList({ type, searchParams }: { type: "post" | "page"; searchParams: Promise<Search> }) {
  const me = await requireCap(type === "page" ? "edit_pages" : "edit_posts");
  const q = await searchParams;
  const status = sp(q.post_status);
  const search = sp(q.s).trim();
  const cat = sp(q.cat);
  const tag = sp(q.tag);
  const seo = sp(q.seo);
  const author = sp(q.author);
  const page = Math.max(1, Number(sp(q.paged)) || 1);
  const orderby = sp(q.orderby) || "date";
  const order = sp(q.order) === "asc" ? "asc" : "desc";
  const base = `/admin/${type}s`;

  const own = !can(me.role, "edit_others_posts") && type === "post";
  const scope: SQL[] = [eq(posts.type, type)];
  if (own) scope.push(eq(posts.authorId, me.id));

  const counts = await db
    .select({ status: posts.status, n: count() })
    .from(posts)
    .where(and(...scope))
    .groupBy(posts.status);
  const countOf = (s: string) => counts.find((c) => c.status === s)?.n ?? 0;
  const allCount = counts.filter((c) => c.status !== "trash").reduce((a, c) => a + c.n, 0);

  const where: SQL[] = [...scope];
  where.push(status ? eq(posts.status, status as "draft") : ne(posts.status, "trash"));
  if (search) where.push(or(ilike(posts.title, `%${search}%`), ilike(posts.content, `%${search}%`))!);
  if (cat) where.push(eq(posts.category, cat));
  if (author) where.push(eq(posts.authorId, author));
  if (seo === "good") where.push(sql`${posts.seoScore} >= 80 and ${posts.focusKeyword} <> ''`);
  if (seo === "ok") where.push(sql`${posts.seoScore} between 50 and 79 and ${posts.focusKeyword} <> ''`);
  if (seo === "bad") where.push(sql`${posts.seoScore} < 50 and ${posts.focusKeyword} <> ''`);
  if (seo === "nokw") where.push(eq(posts.focusKeyword, ""));
  if (tag) {
    where.push(
      inArray(
        posts.id,
        db.select({ id: postTags.postId }).from(postTags).innerJoin(tags, eq(tags.id, postTags.tagId)).where(eq(tags.slug, tag)),
      ),
    );
  }

  const sortCol = orderby === "title" ? posts.title : orderby === "seo" ? posts.seoScore : posts.publishedAt;
  const [{ total }] = await db.select({ total: count() }).from(posts).where(and(...where));
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const rows = await db
    .select({
      id: posts.id,
      type: posts.type,
      title: posts.title,
      slug: posts.slug,
      status: posts.status,
      category: posts.category,
      categoryName: categories.name,
      publishedAt: posts.publishedAt,
      updatedAt: posts.updatedAt,
      authorId: posts.authorId,
      authorName: user.name,
      seoScore: posts.seoScore,
      focusKeyword: posts.focusKeyword,
    })
    .from(posts)
    .leftJoin(categories, eq(categories.slug, posts.category))
    .leftJoin(user, eq(user.id, posts.authorId))
    .where(and(...where))
    .orderBy(order === "asc" ? asc(sortCol) : desc(sortCol), desc(posts.id))
    .limit(PER_PAGE)
    .offset((page - 1) * PER_PAGE);

  const ids = rows.map((r) => r.id);
  const tagRows = ids.length
    ? await db
        .select({ postId: postTags.postId, name: tags.name, slug: tags.slug })
        .from(postTags)
        .innerJoin(tags, eq(tags.id, postTags.tagId))
        .where(inArray(postTags.postId, ids))
    : [];
  const allCats = type === "post" ? await db.select({ slug: categories.slug, name: categories.name }).from(categories).orderBy(asc(categories.name)) : [];
  const allTags = type === "post" ? await db.select({ id: tags.id, name: tags.name }).from(tags).orderBy(asc(tags.name)) : [];

  const link = (patch: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    const merged = { post_status: status, s: search, cat, tag, seo, author, orderby: sp(q.orderby), order: sp(q.order), paged: undefined, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v !== undefined && v !== "" && !(k === "paged" && String(v) === "1")) p.set(k, String(v));
    const s = p.toString();
    return s ? `${base}?${s}` : base;
  };
  const sortLink = (col: string) => link({ orderby: col, order: orderby === col && order === "desc" ? "asc" : "desc" });
  const arrow = (col: string) => (orderby === col ? (order === "asc" ? " ▲" : " ▼") : "");
  const back = link({ paged: page });
  const trashView = status === "trash";
  const label = type === "page" ? "Pages" : "Posts";

  const bulkOptions = trashView
    ? [
        { value: "untrash", label: "Restore" },
        { value: "delete", label: "Delete permanently" },
      ]
    : [
        ...(type === "post" && can(me.role, "manage_categories") ? [{ value: "edit", label: "Edit" }] : []),
        ...(can(me.role, type === "page" ? "edit_pages" : "publish_posts") ? [{ value: "publish", label: "Publish" }] : []),
        { value: "draft", label: "Set to draft" },
        { value: "trash", label: "Move to Trash" },
      ];

  return (
    <>
      <PageTitle title={label} action={{ href: `${base}/new`, label: type === "page" ? "Add New Page" : "Add New Post" }} />
      <MessageNotice message={q.message} />
      <ul className="subsubsub">
        <li>
          <Link href={base} className={!status ? "current" : undefined}>
            All <span className="count">({allCount})</span>
          </Link>
        </li>
        {(["published", "draft", "pending", "trash"] as const)
          .filter((s) => countOf(s) > 0)
          .map((s) => (
            <li key={s}>
              <Link href={`${base}?post_status=${s}`} className={status === s ? "current" : undefined}>
                {STATUS_LABEL[s]} <span className="count">({countOf(s)})</span>
              </Link>
            </li>
          ))}
      </ul>
      <form className="search-box" action={base}>
        {status && <input type="hidden" name="post_status" value={status} />}
        <input type="search" name="s" defaultValue={search} aria-label={`Search ${label}`} />
        <button className="button">Search {label}</button>
      </form>

      <form action={postsAction}>
        <input type="hidden" name="type" value={type} />
        <input type="hidden" name="back" value={back} />
        <div className="tablenav">
          <div className="actions">
            <BulkActions options={bulkOptions} categories={allCats} tags={allTags} />
          </div>
          <div className="actions">
            {type === "post" && (
              <FilterSelect name="cat" value={cat} label="All Categories" options={allCats.map((c) => ({ value: c.slug, label: c.name }))} />
            )}
            <FilterSelect
              name="seo"
              value={seo}
              label="All SEO Scores"
              options={[
                { value: "good", label: "Good (80–100)" },
                { value: "ok", label: "OK (50–79)" },
                { value: "bad", label: "Bad (0–49)" },
                { value: "nokw", label: "No focus keyword" },
              ]}
            />
            <button className="button" formAction={base} formMethod="get" type="submit" name="filter_action" value="1">
              Filter
            </button>
            {trashView && countOf("trash") > 0 && (
              <button className="button" formAction={emptyTrash}>Empty Trash</button>
            )}
          </div>
          <Pagination page={page} pages={pages} total={total} href={(p) => link({ paged: p })} />
        </div>

        <table className="widefat striped">
          <thead>
            <tr>
              <td className="check-column"><CheckAll /></td>
              <th scope="col"><Link href={sortLink("title")}>Title{arrow("title")}</Link></th>
              <th scope="col" className="hide-mobile">Author</th>
              {type === "post" && <th scope="col" className="hide-mobile">Categories</th>}
              {type === "post" && <th scope="col" className="hide-mobile">Tags</th>}
              <th scope="col"><Link href={sortLink("seo")}>SEO Details{arrow("seo")}</Link></th>
              <th scope="col" className="hide-mobile"><Link href={sortLink("date")}>Date{arrow("date")}</Link></th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr className="no-items">
                <td colSpan={7}>No {label.toLowerCase()} found{trashView ? " in Trash" : ""}.</td>
              </tr>
            )}
            {rows.map((p) => {
              const editHref = `${base}/${p.id}`;
              const rowTags = tagRows.filter((t) => t.postId === p.id);
              return (
                <tr key={p.id}>
                  <th scope="row" className="check-column">
                    <input type="checkbox" name="post" value={p.id} aria-label={`Select ${p.title}`} />
                  </th>
                  <td>
                    <strong>
                      {trashView ? (
                        <span className="row-title">{p.title}</span>
                      ) : (
                        <Link href={editHref} className="row-title">{p.title || "(no title)"}</Link>
                      )}
                      {!status && p.status !== "published" && (
                        <span className="post-state"> — {p.status === "draft" ? "Draft" : "Pending"}</span>
                      )}
                    </strong>
                    <div className="row-actions">
                      {trashView ? (
                        <>
                          <span><button formAction={postsAction} name="rowaction" value={`untrash:${p.id}`}>Restore</button></span>
                          <span className="delete"><button formAction={postsAction} name="rowaction" value={`delete:${p.id}`}>Delete Permanently</button></span>
                        </>
                      ) : (
                        <>
                          <span><Link href={editHref}>Edit</Link></span>
                          <span><Link href={`${editHref}/revisions`}>Revisions</Link></span>
                          <span className="trash"><button formAction={postsAction} name="rowaction" value={`trash:${p.id}`}>Trash</button></span>
                          <span>
                            {p.status === "published" ? (
                              <Link href={postUrl(p)} target="_blank">View</Link>
                            ) : (
                              <Link href={`/preview/${p.id}`} target="_blank">Preview</Link>
                            )}
                          </span>
                        </>
                      )}
                    </div>
                  </td>
                  <td className="hide-mobile">
                    {p.authorId ? <Link href={link({ author: p.authorId })}>{p.authorName}</Link> : "—"}
                  </td>
                  {type === "post" && (
                    <td className="hide-mobile">
                      <Link href={link({ cat: p.category })}>{p.categoryName ?? p.category}</Link>
                    </td>
                  )}
                  {type === "post" && (
                    <td className="hide-mobile">
                      {rowTags.length
                        ? rowTags.map((t, i) => (
                            <span key={t.slug}>
                              {i > 0 && ", "}
                              <Link href={link({ tag: t.slug })}>{t.name}</Link>
                            </span>
                          ))
                        : "—"}
                    </td>
                  )}
                  <td>
                    <ScorePill score={p.seoScore} keyword={p.focusKeyword} />
                    {p.focusKeyword && (
                      <div style={{ marginTop: 4, fontSize: 12 }}>
                        <strong>Keyword:</strong> {p.focusKeyword.split(",")[0]}
                      </div>
                    )}
                  </td>
                  <td className="hide-mobile">
                    {p.status === "published" ? "Published" : p.status === "trash" ? "Trashed" : "Last Modified"}
                    <br />
                    {wpDate(p.status === "published" ? p.publishedAt : p.updatedAt)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="tablenav">
          <span />
          <Pagination page={page} pages={pages} total={total} href={(p) => link({ paged: p })} />
        </div>
      </form>
    </>
  );
}

function FilterSelect({ name, value, label, options }: { name: string; value: string; label: string; options: { value: string; label: string }[] }) {
  return (
    <select name={name} defaultValue={value} aria-label={label}>
      <option value="">{label}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}
