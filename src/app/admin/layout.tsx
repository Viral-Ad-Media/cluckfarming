import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { and, count, eq } from "drizzle-orm";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { can } from "@/lib/roles";
import { requireEditor } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { Icon } from "./_components/icons";
import { AdminMenu, type MenuEntry } from "./_components/menu";
import { AdminShell, MobileMenuToggle } from "./_components/shell";
import { signOut } from "./actions";
import "./admin.css";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: { default: `Dashboard ‹ ${s.blogname}`, template: `%s ‹ ${s.blogname}` },
    robots: { index: false, follow: false },
  };
}

async function Chrome() {
  const me = await requireEditor();
  const s = await getSettings();
  const [{ pending }] = await db
    .select({ pending: count() })
    .from(posts)
    .where(and(eq(posts.status, "pending"), eq(posts.type, "post")));

  const items: MenuEntry[] = [
    { label: "Dashboard", href: "/admin", icon: "dashboard", sub: [{ label: "Home", href: "/admin" }] },
    { sep: true },
  ];
  if (can(me.role, "edit_posts")) {
    items.push({
      label: "Posts",
      href: "/admin/posts",
      icon: "posts",
      badge: can(me.role, "edit_others_posts") ? pending : 0,
      sub: [
        { label: "All Posts", href: "/admin/posts" },
        { label: "Add New Post", href: "/admin/posts/new" },
        ...(can(me.role, "manage_categories")
          ? [
              { label: "Categories", href: "/admin/categories" },
              { label: "Tags", href: "/admin/tags" },
            ]
          : []),
      ],
    });
  }
  if (can(me.role, "upload_files")) {
    items.push({
      label: "Media",
      href: "/admin/media",
      icon: "media",
      sub: [
        { label: "Library", href: "/admin/media" },
        { label: "Add New Media File", href: "/admin/media/new" },
      ],
    });
  }
  if (can(me.role, "edit_pages")) {
    items.push({
      label: "Pages",
      href: "/admin/pages",
      icon: "pages",
      sub: [
        { label: "All Pages", href: "/admin/pages" },
        { label: "Add New Page", href: "/admin/pages/new" },
      ],
    });
  }
  if (can(me.role, "manage_products")) {
    items.push({
      label: "Affiliate Products",
      href: "/admin/products",
      icon: "products",
      sub: [
        { label: "All Products", href: "/admin/products" },
        { label: "Add New Product", href: "/admin/products/new" },
      ],
    });
  }
  items.push({ sep: true });
  if (can(me.role, "manage_options")) {
    items.push({
      label: "Appearance",
      href: "/admin/menus",
      icon: "appearance",
      match: ["/admin/widgets"],
      sub: [
        { label: "Menus", href: "/admin/menus" },
        { label: "Widgets", href: "/admin/widgets" },
      ],
    });
  }
  items.push(
    can(me.role, "list_users")
      ? {
          label: "Users",
          href: "/admin/users",
          icon: "users",
          match: ["/admin/profile"],
          sub: [
            { label: "All Users", href: "/admin/users" },
            { label: "Add New User", href: "/admin/users/new" },
            { label: "Profile", href: "/admin/profile" },
          ],
        }
      : { label: "Profile", href: "/admin/profile", icon: "users" },
  );
  if (can(me.role, "manage_options")) {
    items.push(
      {
        label: "Tools",
        href: "/admin/tools",
        icon: "tools",
        match: ["/admin/import", "/admin/export"],
        sub: [
          { label: "Available Tools", href: "/admin/tools" },
          { label: "Import", href: "/admin/import" },
          { label: "Export", href: "/admin/export" },
        ],
      },
      {
        label: "Settings",
        href: "/admin/settings",
        icon: "settings",
        sub: [
          { label: "General", href: "/admin/settings" },
          { label: "Reading", href: "/admin/settings/reading" },
        ],
      },
    );
  }
  if (can(me.role, "edit_posts")) {
    items.push({
      label: "Rank Math SEO",
      href: "/admin/seo",
      icon: "seo",
      sub: [
        { label: "Dashboard", href: "/admin/seo" },
        ...(can(me.role, "manage_options")
          ? [
              { label: "Titles & Meta", href: "/admin/seo/titles" },
              { label: "Redirections", href: "/admin/seo/redirections" },
            ]
          : []),
      ],
    });
  }

  const initials = (me.name || me.email).slice(0, 1).toUpperCase();
  return (
    <>
      <div className="wpa-bar" role="navigation" aria-label="Toolbar">
        <div className="wpa-bar-left">
          <MobileMenuToggle />
          <div className="wpa-bar-group">
            <Link href="/" target="_blank">
              <Icon name="home" />
              <span className="wpa-bar-label">{s.blogname}</span>
            </Link>
            <div className="wpa-bar-drop">
              <Link href="/" target="_blank">Visit Site</Link>
            </div>
          </div>
          {can(me.role, "edit_posts") && (
            <div className="wpa-bar-group">
              <Link href="/admin/posts/new">
                <Icon name="plus" />
                <span className="wpa-bar-label">New</span>
              </Link>
              <div className="wpa-bar-drop">
                <Link href="/admin/posts/new">Post</Link>
                {can(me.role, "upload_files") && <Link href="/admin/media/new">Media</Link>}
                {can(me.role, "edit_pages") && <Link href="/admin/pages/new">Page</Link>}
                {can(me.role, "manage_products") && <Link href="/admin/products/new">Affiliate Product</Link>}
                {can(me.role, "list_users") && <Link href="/admin/users/new">User</Link>}
              </div>
            </div>
          )}
        </div>
        <div className="wpa-bar-right">
          <div className="wpa-bar-group">
            <Link href="/admin/profile">
              <span className="wpa-bar-label">Howdy, {me.name || me.email}</span>
              <span className="wpa-bar-avatar">{initials}</span>
            </Link>
            <div className="wpa-bar-drop">
              <Link href="/admin/profile">Edit Profile</Link>
              <form action={signOut}>
                <button type="submit">Log Out</button>
              </form>
            </div>
          </div>
        </div>
      </div>
      <AdminMenu items={items} />
    </>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <AdminShell>
      <Suspense fallback={<div className="wpa-bar" />}>
        <Chrome />
      </Suspense>
      <div className="wpa-content">
        <div className="wpa-wrap">
          <Suspense fallback={<p style={{ padding: 20 }}>Loading…</p>}>{children}</Suspense>
        </div>
      </div>
    </AdminShell>
  );
}
