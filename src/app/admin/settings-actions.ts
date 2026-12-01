"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { redirects, settings } from "@/db/schema";
import { eq, inArray } from "drizzle-orm";
import { POSTS_TAG } from "@/lib/posts";
import { requireAdmin } from "@/lib/session";
import { DEFAULT_SETTINGS, SETTINGS_TAG, type SettingKey } from "@/lib/settings";
import { safeHref, WIDGET_TYPES, type MenuItem, type Widget } from "@/lib/site-layout";

async function put(key: SettingKey, value: string) {
  await db.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value } });
}

/** Saves the fields of one settings screen. Only known keys are accepted. */
export async function saveSettings(form: FormData) {
  await requireAdmin();
  const back = String(form.get("_back") ?? "/admin/settings");
  for (const [key, raw] of form.entries()) {
    if (key.startsWith("_") || !(key in DEFAULT_SETTINGS) || key.startsWith("menu_") || key.startsWith("widgets_")) continue;
    let value = String(raw).trim().slice(0, 2000);
    if (key === "posts_per_page") value = String(Math.min(100, Math.max(1, Number(value) || 12)));
    await put(key as SettingKey, value);
  }
  // Unchecked checkboxes are not sent at all.
  if (form.has("_has_blog_public")) await put("blog_public", form.get("blog_public_off") === "on" ? "0" : "1");
  updateTag(SETTINGS_TAG);
  updateTag(POSTS_TAG);
  redirect(`${back.startsWith("/admin") ? back : "/admin/settings"}?message=${encodeURIComponent("Settings saved.")}`);
}

function cleanMenu(items: unknown, depth = 0): MenuItem[] {
  if (!Array.isArray(items)) return [];
  return items
    .slice(0, 40)
    .map((i) => {
      const it = i as Partial<MenuItem>;
      const label = String(it.label ?? "").trim().slice(0, 60);
      const url = safeHref(String(it.url ?? ""));
      return { label, url, ...(depth === 0 && Array.isArray(it.children) && it.children.length ? { children: cleanMenu(it.children, 1) } : {}) };
    })
    .filter((i) => i.label);
}

export async function saveMenus(json: { header: unknown; footer: unknown }) {
  await requireAdmin();
  await put("menu_header", JSON.stringify(cleanMenu(json.header)));
  await put("menu_footer", JSON.stringify(cleanMenu(json.footer)));
  updateTag(SETTINGS_TAG);
  return { ok: true };
}

function cleanWidgets(items: unknown): Widget[] {
  if (!Array.isArray(items)) return [];
  return items
    .slice(0, 20)
    .filter((w) => w && typeof w === "object" && (w as Widget).type in WIDGET_TYPES)
    .map((w) => {
      const x = w as Widget & Record<string, unknown>;
      const title = String(x.title ?? "").slice(0, 100);
      switch (x.type) {
        case "text":
          return { type: "text", title, content: String(x.content ?? "").slice(0, 5000) };
        case "recent_posts":
          return { type: "recent_posts", title, count: Math.min(10, Math.max(1, Number(x.count) || 5)) };
        case "product":
          return { type: "product", title, productId: Number(x.productId) || 0 };
        default:
          return { type: x.type, title } as Widget;
      }
    });
}

export async function saveWidgets(json: { sidebar: unknown; footer: unknown }) {
  await requireAdmin();
  await put("widgets_sidebar", JSON.stringify(cleanWidgets(json.sidebar)));
  await put("widgets_footer", JSON.stringify(cleanWidgets(json.footer)));
  updateTag(SETTINGS_TAG);
  updateTag(POSTS_TAG);
  return { ok: true };
}

/* ---------- Redirections ---------- */

function normPath(p: string) {
  let s = p.trim();
  try {
    if (/^https?:\/\//i.test(s)) s = new URL(s).pathname;
  } catch {}
  if (!s.startsWith("/")) s = "/" + s;
  return s.replace(/\/+$/, "") || "/";
}

export async function saveRedirect(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id")) || null;
  const source = normPath(String(form.get("source") ?? ""));
  const code = [301, 302, 307, 410].includes(Number(form.get("code"))) ? Number(form.get("code")) : 301;
  const destination = code === 410 ? "" : safeHref(String(form.get("destination") ?? "/"));
  const back = (k: string, m: string) => redirect(`/admin/seo/redirections?${k}=${encodeURIComponent(m)}`);
  if (source === "/" || source.startsWith("/admin") || source.startsWith("/api")) back("error", "That source URL can't be redirected.");
  if (code !== 410 && (!destination || destination === "#")) back("error", "Enter a destination URL.");
  if (normPath(destination) === source) back("error", "Source and destination are the same.");
  try {
    if (id) await db.update(redirects).set({ source, destination, code }).where(eq(redirects.id, id));
    else await db.insert(redirects).values({ source, destination, code });
  } catch {
    back("error", `A redirection for ${source} already exists.`);
  }
  back("message", "Redirection saved. It takes effect within 30 seconds.");
}

export async function redirectsAction(form: FormData) {
  await requireAdmin();
  const [rowAction, rowId] = String(form.get("rowaction") ?? "").split(":");
  const action = rowAction || String(form.get("action") ?? "");
  const ids = (rowAction ? [Number(rowId)] : form.getAll("ids").map(Number)).filter((n) => n > 0);
  if (ids.length) {
    if (action === "delete") await db.delete(redirects).where(inArray(redirects.id, ids));
    if (action === "activate" || action === "deactivate")
      await db.update(redirects).set({ enabled: action === "activate" }).where(inArray(redirects.id, ids));
    if (action === "reset") await db.update(redirects).set({ hits: 0, lastHitAt: null }).where(inArray(redirects.id, ids));
  }
  redirect(`/admin/seo/redirections?message=${encodeURIComponent(`${ids.length} redirection(s) updated.`)}`);
}
