import { asc, count, eq, ilike, or } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { posts, user } from "@/db/schema";
import { ROLES } from "@/lib/roles";
import { requireCap } from "@/lib/session";
import { MessageNotice, Notice, PageTitle, sp } from "../_components/ui";

export const metadata = { title: "Users" };

export default async function Users({ searchParams }: PageProps<"/admin/users">) {
  const me = await requireCap("list_users");
  const q = await searchParams;
  const role = sp(q.role);
  const search = sp(q.s).trim();
  const all = await db
    .select({ id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt, n: count(posts.id) })
    .from(user)
    .leftJoin(posts, eq(posts.authorId, user.id))
    .where(search ? or(ilike(user.name, `%${search}%`), ilike(user.email, `%${search}%`)) : undefined)
    .groupBy(user.id)
    .orderBy(asc(user.name));
  const rows = role ? all.filter((u) => u.role === role) : all;
  return (
    <>
      <PageTitle title="Users" action={{ href: "/admin/users/new", label: "Add New User" }} />
      <MessageNotice message={q.message} />
      {sp(q.error) && <Notice type="error">{sp(q.error)}</Notice>}
      <ul className="subsubsub">
        <li><Link href="/admin/users" className={!role ? "current" : undefined}>All <span className="count">({all.length})</span></Link></li>
        {Object.entries(ROLES)
          .filter(([k]) => all.some((u) => u.role === k))
          .map(([k, v]) => (
            <li key={k}>
              <Link href={`/admin/users?role=${k}`} className={role === k ? "current" : undefined}>
                {v} <span className="count">({all.filter((u) => u.role === k).length})</span>
              </Link>
            </li>
          ))}
      </ul>
      <form className="search-box" action="/admin/users">
        <input type="search" name="s" defaultValue={search} aria-label="Search users" />
        <button className="button">Search Users</button>
      </form>
      <table className="widefat striped" style={{ marginTop: 40 }}>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Role</th>
            <th className="hide-mobile">Posts</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((u) => (
            <tr key={u.id}>
              <td>
                <strong>
                  <Link className="row-title" href={u.id === me.id ? "/admin/profile" : `/admin/users/${u.id}`}>{u.name}</Link>
                </strong>
                <div className="row-actions">
                  <span><Link href={u.id === me.id ? "/admin/profile" : `/admin/users/${u.id}`}>Edit</Link></span>
                </div>
              </td>
              <td><a href={`mailto:${u.email}`}>{u.email}</a></td>
              <td>{ROLES[u.role as keyof typeof ROLES] ?? u.role}</td>
              <td className="hide-mobile"><Link href={`/admin/posts?author=${u.id}`}>{u.n}</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="card">
        <h2>Roles</h2>
        <p>
          <strong>Administrator</strong>: everything. <strong>Editor</strong>: all posts, pages, categories, media and products.{" "}
          <strong>Author</strong>: writes and publishes their own posts. <strong>Contributor</strong>: writes posts and submits them for review.{" "}
          <strong>Subscriber</strong>: can only edit their profile.
        </p>
      </div>
    </>
  );
}
