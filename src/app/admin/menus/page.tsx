import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, posts } from "@/db/schema";
import { postUrl } from "@/lib/posts";
import { requireAdmin } from "@/lib/session";
import { getMenusAndWidgets } from "@/lib/settings";
import { PageTitle } from "../_components/ui";
import { MenuEditor } from "./menu-editor";

export const metadata = { title: "Menus" };

export default async function Menus() {
  await requireAdmin();
  const [menus, published, cats] = await Promise.all([
    getMenusAndWidgets(),
    db
      .select({ title: posts.title, slug: posts.slug, type: posts.type, publishedAt: posts.publishedAt })
      .from(posts)
      .where(and(eq(posts.status, "published")))
      .orderBy(desc(posts.publishedAt)),
    db.select({ name: categories.name, slug: categories.slug }).from(categories),
  ]);
  const sources = {
    Pages: published.filter((p) => p.type === "page").map((p) => ({ label: p.title, url: postUrl(p) })),
    Posts: published.filter((p) => p.type === "post").map((p) => ({ label: p.title, url: postUrl(p) })),
    Categories: [{ label: "All guides", url: "/blog" }, ...cats.map((c) => ({ label: c.name, url: `/category/${c.slug}` }))],
  };
  return (
    <>
      <PageTitle title="Menus" />
      <MenuEditor initial={{ header: menus.header, footer: menus.footer }} sources={sources} />
    </>
  );
}
