/**
 * Content blocks for post Markdown, written as directives:
 *
 *   ::product{id=3 layout=vertical}             affiliate product box
 *   ::button[Shop feeders]{href="/x" style=outline align=center}
 *   ::embed{url="https://www.youtube.com/watch?v=…"}   YouTube / Vimeo
 *   :::gallery{columns=3}  …images…  :::
 *   ::::columns  :::column … ::: :::column … :::  ::::
 *   :::note{type=tip}  …  :::                    callout (tip, info, warning)
 *
 * remarkBlocks turns them into custom elements that the Markdown component
 * renders. Anything else that looks like a directive is put back as text.
 */
import type { Root } from "mdast";
import { visit } from "unist-util-visit";
import { slugify } from "./seo";

type DirectiveNode = {
  type: "containerDirective" | "leafDirective" | "textDirective";
  name: string;
  attributes?: Record<string, string | null | undefined> | null;
  children: unknown[];
  data?: Record<string, unknown>;
};

const BLOCKS: Record<string, DirectiveNode["type"][]> = {
  product: ["leafDirective"],
  button: ["leafDirective"],
  embed: ["leafDirective"],
  gallery: ["containerDirective"],
  columns: ["containerDirective"],
  column: ["containerDirective"],
  note: ["containerDirective"],
};

export function remarkBlocks() {
  return (tree: Root) => {
    visit(tree, (node, index, parent) => {
      const n = node as unknown as DirectiveNode;
      if (n.type !== "containerDirective" && n.type !== "leafDirective" && n.type !== "textDirective") return;
      if (!BLOCKS[n.name]?.includes(n.type)) {
        // Not one of ours (e.g. "ratio 2:a"): restore it as plain text.
        if (parent && typeof index === "number") {
          const prefix = n.type === "textDirective" ? ":" : n.type === "leafDirective" ? "::" : ":::";
          const replacement = { type: "text", value: prefix + n.name } as never;
          (parent.children as unknown[]).splice(index, 1, replacement, ...(n.children as never[]));
        }
        return;
      }
      const attrs = Object.fromEntries(
        Object.entries(n.attributes ?? {}).map(([k, v]) => [`data-${k.toLowerCase()}`, String(v ?? "")]),
      );
      n.data = { ...(n.data ?? {}), hName: `cf-${n.name}`, hProperties: attrs };
    });
  };
}

/** Gives h2/h3 headings stable ids so the table of contents can link to them. */
export function rehypeHeadingIds() {
  return (tree: unknown) => {
    const seen = new Map<string, number>();
    visit(tree as Root, "element" as never, (node: { tagName: string; properties?: Record<string, unknown>; children?: unknown[] }) => {
      if (node.tagName !== "h2" && node.tagName !== "h3") return;
      const text = hastText(node);
      node.properties = { ...(node.properties ?? {}), id: uniqueId(slugify(text) || "section", seen) };
    });
  };
}

function hastText(node: unknown): string {
  const n = node as { type?: string; value?: string; children?: unknown[] };
  if (n.type === "text") return n.value ?? "";
  return (n.children ?? []).map(hastText).join("");
}

function uniqueId(base: string, seen: Map<string, number>) {
  const count = seen.get(base) ?? 0;
  seen.set(base, count + 1);
  return count ? `${base}-${count}` : base;
}

export type TocItem = { id: string; text: string; level: 2 | 3 };

/** Table of contents from the Markdown headings, with the same ids as rehypeHeadingIds. */
export function extractToc(markdown: string): TocItem[] {
  const seen = new Map<string, number>();
  const out: TocItem[] = [];
  const body = markdown.replace(/```[\s\S]*?```/g, "");
  for (const m of body.matchAll(/^\s{0,3}(#{2,3})\s+(.+?)\s*#*\s*$/gm)) {
    const text = m[2]
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/[*_`~]/g, "")
      .trim();
    out.push({ id: uniqueId(slugify(text) || "section", seen), text, level: m[1].length as 2 | 3 });
  }
  return out;
}

/** YouTube / Vimeo URL → embeddable player URL, or null for anything else. */
export function embedSrc(url: string): string | null {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be") return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1).replace(/[^\w-]/g, "")}`;
    if (host === "youtube.com") {
      const id = u.searchParams.get("v") ?? u.pathname.match(/\/(?:embed|shorts)\/([\w-]+)/)?.[1];
      return id ? `https://www.youtube-nocookie.com/embed/${id.replace(/[^\w-]/g, "")}` : null;
    }
    if (host === "vimeo.com") {
      const id = u.pathname.match(/\/(\d+)/)?.[1];
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}
