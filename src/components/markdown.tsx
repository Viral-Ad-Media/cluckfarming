import type { ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkDirective from "remark-directive";
import remarkGfm from "remark-gfm";
import { ProductBox } from "@/components/product-box";
import type { ProductView } from "@/lib/affiliate";
import { embedSrc, rehypeHeadingIds, remarkBlocks } from "@/lib/blocks";

type BlockProps = { children?: ReactNode } & Record<string, unknown>;
const attr = (p: BlockProps, k: string) => (typeof p[`data-${k}`] === "string" ? (p[`data-${k}`] as string) : "");

const NOTE: Record<string, string> = {
  tip: "border-brand-green bg-brand-green/5",
  info: "border-sky-500 bg-sky-50",
  warning: "border-brand-orange bg-orange-50",
};

/**
 * Renders post Markdown and the content blocks (see lib/blocks.ts).
 * Raw HTML is ignored, so post bodies can't inject scripts. Works on the
 * server and inside the editor preview.
 */
export function Markdown({
  children,
  products = {},
}: {
  children: string;
  products?: Record<number, ProductView>;
}) {
  const components = {
    // eslint-disable-next-line @next/next/no-img-element
    img: ({ src, alt }) => <img src={typeof src === "string" ? src : ""} alt={alt ?? ""} loading="lazy" />,
    a: ({ href, title, children }) => {
      const external = href?.startsWith("http");
      const nofollow = /\b(nofollow|sponsored|ugc)\b/i.test(title ?? "");
      return (
        <a
          href={href}
          {...(external
            ? { target: "_blank", rel: `noopener noreferrer${nofollow ? " nofollow sponsored" : ""}` }
            : {})}
        >
          {children}
        </a>
      );
    },
    "cf-product": (p: BlockProps) => {
      const product = products[Number(attr(p, "id"))];
      if (!product) return null;
      const layout = attr(p, "layout");
      return (
        <ProductBox
          product={product}
          overrides={layout === "horizontal" || layout === "vertical" || layout === "compact" ? { layout } : undefined}
        />
      );
    },
    "cf-button": (p: BlockProps) => {
      const outline = attr(p, "style") === "outline";
      const align = attr(p, "align");
      const href = attr(p, "href") || "#";
      const external = href.startsWith("http");
      return (
        <div className={`not-prose my-6 ${align === "center" ? "text-center" : align === "right" ? "text-right" : ""}`}>
          <a
            href={/^(https?:\/\/|\/|#)/.test(href) ? href : "#"}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className={`inline-block rounded-full px-6 py-3 font-semibold transition ${
              outline
                ? "border-2 border-brand-green text-brand-green hover:bg-brand-green hover:text-white"
                : "bg-brand-orange text-white hover:bg-brand-orange-dark"
            }`}
          >
            {p.children}
          </a>
        </div>
      );
    },
    "cf-embed": (p: BlockProps) => {
      const src = embedSrc(attr(p, "url"));
      if (!src) return null;
      return (
        <div className="not-prose my-8 aspect-video overflow-hidden rounded-xl bg-black">
          <iframe
            src={src}
            title={attr(p, "title") || "Embedded video"}
            className="h-full w-full"
            loading="lazy"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
          />
        </div>
      );
    },
    "cf-gallery": (p: BlockProps) => {
      const cols = Math.min(4, Math.max(2, Number(attr(p, "columns")) || 3));
      const grid = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-4" }[cols];
      return <div className={`cf-gallery my-8 grid grid-cols-2 gap-3 ${grid}`}>{p.children}</div>;
    },
    "cf-columns": (p: BlockProps) => <div className="cf-columns my-6 grid gap-6 md:grid-flow-col md:auto-cols-fr">{p.children}</div>,
    "cf-column": (p: BlockProps) => <div className="cf-column min-w-0">{p.children}</div>,
    "cf-note": (p: BlockProps) => (
      <div className={`not-prose my-6 rounded-r-xl border-l-4 px-5 py-4 text-[0.95em] leading-relaxed [&_a]:underline [&_p+p]:mt-2 ${NOTE[attr(p, "type")] ?? NOTE.tip}`}>
        {p.children}
      </div>
    ),
  } as Components;

  return (
    <div className="prose prose-lg max-w-none prose-img:rounded-xl prose-a:font-medium">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkDirective, remarkBlocks]}
        rehypePlugins={[rehypeHeadingIds]}
        components={components}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
