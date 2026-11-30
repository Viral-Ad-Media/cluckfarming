import "server-only";
import { XMLParser } from "fast-xml-parser";
import sanitizeHtml from "sanitize-html";
import TurndownService from "turndown";
import { slugify } from "./seo";

/** Format written by Tools > Export and read back by Tools > Import. */
export const EXPORT_FORMAT = "cluckfarming-export";

export type ImportedPost = {
  type: "post" | "page";
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  status: "draft" | "pending" | "published" | "trash";
  publishedAt: Date;
  category: string;
  tags: string[];
  coverImage: string | null;
  coverImageAlt: string;
  focusKeyword: string;
  seoTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  noindex: boolean;
  showToc: boolean;
};

export type ImportBundle = {
  source: "json" | "wordpress";
  posts: ImportedPost[];
  categories: { slug: string; name: string; description: string }[];
  tags: { slug: string; name: string; description: string }[];
  products: Record<string, unknown>[];
  redirects: { source: string; destination: string; code: number; enabled: boolean }[];
  settings: Record<string, string>;
};

const str = (v: unknown) => (v == null ? "" : typeof v === "object" ? String((v as Record<string, unknown>)["#text"] ?? "") : String(v));
const arr = <T,>(v: T | T[] | undefined): T[] => (v == null ? [] : Array.isArray(v) ? v : [v]);
const date = (v: unknown) => {
  const d = new Date(str(v));
  return Number.isNaN(d.getTime()) ? new Date() : d;
};
const status = (v: unknown): ImportedPost["status"] => {
  const s = str(v);
  if (s === "publish" || s === "published") return "published";
  if (s === "pending" || s === "trash") return s;
  return "draft";
};

/* ---------- Our own JSON export ---------- */

function fromJson(data: Record<string, unknown>): ImportBundle {
  if (data.format !== EXPORT_FORMAT) throw new Error("This JSON file isn't a CluckFarming export.");
  const posts = arr(data.posts as Record<string, unknown>[]).map((p) => ({
    type: p.type === "page" ? ("page" as const) : ("post" as const),
    slug: slugify(str(p.slug) || str(p.title)),
    title: str(p.title),
    excerpt: str(p.excerpt),
    content: str(p.content),
    status: status(p.status),
    publishedAt: date(p.publishedAt),
    category: str(p.category) || "general",
    tags: arr(p.tags as string[]).map(String),
    coverImage: p.coverImage ? str(p.coverImage) : null,
    coverImageAlt: str(p.coverImageAlt),
    focusKeyword: str(p.focusKeyword),
    seoTitle: str(p.seoTitle),
    metaDescription: str(p.metaDescription),
    canonicalUrl: str(p.canonicalUrl),
    noindex: Boolean(p.noindex),
    showToc: p.showToc !== false,
  }));
  const terms = (list: unknown) =>
    arr(list as Record<string, unknown>[]).map((t) => ({ slug: slugify(str(t.slug) || str(t.name)), name: str(t.name), description: str(t.description) }));
  return {
    source: "json",
    posts,
    categories: terms(data.categories),
    tags: terms(data.tags),
    products: arr(data.products as Record<string, unknown>[]),
    redirects: arr(data.redirects as Record<string, unknown>[]).map((r) => ({
      source: str(r.source),
      destination: str(r.destination),
      code: Number(r.code) || 301,
      enabled: r.enabled !== false,
    })),
    settings: Object.fromEntries(Object.entries((data.settings as Record<string, unknown>) ?? {}).map(([k, v]) => [k, str(v)])),
  };
}

/* ---------- WordPress eXtended RSS (WXR), from WordPress > Tools > Export ---------- */

const turndown = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced", bulletListMarker: "-" });
turndown.keep(["table", "thead", "tbody", "tr", "th", "td"] as never);

/** WordPress stores paragraphs as blank-line separated text (wpautop); add the <p> tags back. */
function autop(html: string) {
  if (/<p[\s>]/i.test(html)) return html;
  return html
    .split(/\n\s*\n/)
    .map((block) => (/^\s*<(h\d|ul|ol|table|blockquote|figure|div|pre|hr)/i.test(block) ? block : `<p>${block.trim().replace(/\n/g, "<br>")}</p>`))
    .join("\n");
}

/** WordPress HTML (classic or block editor) to the Markdown our editor uses. Scripts, iframes and styles are dropped. */
export function wpHtmlToMarkdown(html: string) {
  const withoutBlocks = html.replace(/<!--\s*\/?wp:[\s\S]*?-->/g, "");
  const clean = sanitizeHtml(autop(withoutBlocks), {
    allowedTags: ["p", "br", "h1", "h2", "h3", "h4", "h5", "h6", "strong", "b", "em", "i", "a", "ul", "ol", "li", "blockquote", "img", "figure", "figcaption", "code", "pre", "hr", "table", "thead", "tbody", "tr", "th", "td"],
    allowedAttributes: { a: ["href", "title", "rel"], img: ["src", "alt", "title"] },
    allowedSchemes: ["http", "https", "mailto"],
  });
  // Shortcodes such as [caption] or [gallery] have no meaning here.
  return turndown
    .turndown(clean)
    .replace(/\[\/?(caption|gallery|embed|video|audio)[^\]]*\]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function fromWxr(xml: string): ImportBundle {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@",
    cdataPropName: false,
    processEntities: true,
    htmlEntities: true,
    isArray: (name) => ["item", "category", "wp:postmeta", "wp:category", "wp:tag"].includes(name),
  });
  const doc = parser.parse(xml);
  const channel = doc?.rss?.channel;
  if (!channel) throw new Error("This XML file isn't a WordPress export (WXR).");
  const items: Record<string, unknown>[] = arr(channel.item);

  // Featured images point at attachment items by id.
  const attachments = new Map<string, { url: string; alt: string }>();
  for (const it of items) {
    if (str(it["wp:post_type"]) !== "attachment") continue;
    const meta = arr(it["wp:postmeta"] as Record<string, unknown>[]);
    const alt = str(meta.find((m) => str(m["wp:meta_key"]) === "_wp_attachment_image_alt")?.["wp:meta_value"]);
    attachments.set(str(it["wp:post_id"]), { url: str(it["wp:attachment_url"]), alt });
  }

  const posts: ImportedPost[] = [];
  for (const it of items) {
    const type = str(it["wp:post_type"]);
    if (type !== "post" && type !== "page") continue;
    const wpStatus = str(it["wp:status"]);
    if (wpStatus === "auto-draft" || wpStatus === "inherit") continue;
    const meta = Object.fromEntries(
      arr(it["wp:postmeta"] as Record<string, unknown>[]).map((m) => [str(m["wp:meta_key"]), str(m["wp:meta_value"])]),
    );
    const cats = arr(it.category as Record<string, unknown>[]);
    const thumb = attachments.get(meta._thumbnail_id ?? "");
    const title = str(it.title);
    posts.push({
      type,
      slug: slugify(decodeURIComponent(str(it["wp:post_name"])) || title),
      title,
      excerpt: sanitizeHtml(str(it["excerpt:encoded"]), { allowedTags: [] }).trim(),
      content: wpHtmlToMarkdown(str(it["content:encoded"])),
      status: wpStatus === "private" ? "draft" : status(wpStatus),
      publishedAt: date(str(it["wp:post_date_gmt"]) && str(it["wp:post_date_gmt"]) !== "0000-00-00 00:00:00" ? `${str(it["wp:post_date_gmt"])}Z` : it["wp:post_date"]),
      category: str(cats.find((c) => c["@domain"] === "category")?.["@nicename"]) || "general",
      tags: cats.filter((c) => c["@domain"] === "post_tag").map((c) => str(c)),
      coverImage: thumb?.url || null,
      coverImageAlt: thumb?.alt ?? "",
      focusKeyword: meta.rank_math_focus_keyword ?? meta._yoast_wpseo_focuskw ?? "",
      seoTitle: (meta.rank_math_title ?? meta._yoast_wpseo_title ?? "").replace(/%[a-z_]+%/g, "").trim(),
      metaDescription: (meta.rank_math_description ?? meta._yoast_wpseo_metadesc ?? "").replace(/%[a-z_]+%/g, "").trim(),
      canonicalUrl: meta.rank_math_canonical_url ?? "",
      noindex: (meta.rank_math_robots ?? "").includes("noindex"),
      showToc: true,
    });
  }

  const categories = arr(channel["wp:category"] as Record<string, unknown>[]).map((c) => ({
    slug: slugify(decodeURIComponent(str(c["wp:category_nicename"]))),
    name: str(c["wp:cat_name"]),
    description: str(c["wp:category_description"]),
  }));
  const tags = arr(channel["wp:tag"] as Record<string, unknown>[]).map((t) => ({
    slug: slugify(decodeURIComponent(str(t["wp:tag_slug"]))),
    name: str(t["wp:tag_name"]),
    description: str(t["wp:tag_description"]),
  }));
  // Categories used by posts but missing from the header list.
  for (const p of posts) {
    if (p.type === "post" && !categories.some((c) => c.slug === p.category)) {
      categories.push({ slug: p.category, name: p.category.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase()), description: "" });
    }
  }
  const settings: Record<string, string> = {};
  if (str(channel.title)) settings.blogname = str(channel.title);
  if (str(channel.description)) settings.blogdescription = str(channel.description);

  return { source: "wordpress", posts, categories: categories.filter((c) => c.slug), tags: tags.filter((t) => t.slug), products: [], redirects: [], settings };
}

export function parseImport(filename: string, text: string): ImportBundle {
  const trimmed = text.trimStart();
  if (trimmed.startsWith("{")) {
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error("The JSON file couldn't be read.");
    }
    return fromJson(data as Record<string, unknown>);
  }
  if (trimmed.startsWith("<") || /\.xml$/i.test(filename)) return fromWxr(text);
  throw new Error("Upload a CluckFarming .json export or a WordPress .xml export file.");
}
