/** Menus and widgets (Appearance > Menus / Widgets). Stored as JSON in settings. */

export type MenuItem = { label: string; url: string; children?: MenuItem[] };

export type Widget =
  | { type: "text"; title: string; content: string }
  | { type: "recent_posts"; title: string; count: number }
  | { type: "categories"; title: string }
  | { type: "tags"; title: string }
  | { type: "product"; title: string; productId: number };

export const WIDGET_TYPES: Record<Widget["type"], string> = {
  text: "Text",
  recent_posts: "Recent Posts",
  categories: "Categories",
  tags: "Tag Cloud",
  product: "Affiliate Product",
};

export const DEFAULT_HEADER_MENU: MenuItem[] = [
  { label: "All guides", url: "/blog" },
  { label: "Breeds", url: "/category/breeds" },
  { label: "Feed", url: "/category/feed" },
  { label: "Coops", url: "/category/housing" },
  { label: "Farming", url: "/category/poultry-farming" },
];

export const DEFAULT_FOOTER_MENU: MenuItem[] = [
  { label: "Guides", url: "/blog" },
  { label: "Sitemap", url: "/sitemap.xml" },
];

export const DEFAULT_SIDEBAR: Widget[] = [
  { type: "recent_posts", title: "Latest guides", count: 5 },
  { type: "categories", title: "Topics" },
];

export const DEFAULT_FOOTER_WIDGETS: Widget[] = [];

export function parseJson<T>(json: string | undefined, fallback: T): T {
  if (!json) return fallback;
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? (v as T) : fallback;
  } catch {
    return fallback;
  }
}

/** Only site paths and http(s) URLs are allowed in menus. */
export function safeHref(url: string) {
  return /^(https?:\/\/|\/|#)/i.test(url.trim()) ? url.trim() : "#";
}
