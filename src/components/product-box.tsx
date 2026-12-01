import { parseDesign, safeUrl, type AffiliateDesign, type ProductView } from "@/lib/affiliate";

function Stars({ rating, color }: { rating: number; color: string }) {
  const value = rating / 10;
  return (
    <span className="inline-flex items-center gap-1 text-sm" aria-label={`Rated ${value} out of 5`}>
      <span aria-hidden className="tracking-tight">
        {[1, 2, 3, 4, 5].map((i) => (
          <span key={i} style={{ color: value >= i - 0.25 ? color : "#d1d5db" }}>
            {value >= i - 0.25 ? "★" : value >= i - 0.75 ? "⯪" : "★"}
          </span>
        ))}
      </span>
      <span className="text-xs text-gray-500">{value.toFixed(1)}</span>
    </span>
  );
}

const IMG = { small: 120, medium: 200, large: 280 } as const;

/**
 * The affiliate product box shown inside posts (and previewed in the admin).
 * Links use rel="sponsored nofollow", as search engines ask for paid links.
 */
export function ProductBox({ product, overrides }: { product: ProductView; overrides?: Partial<AffiliateDesign> }) {
  const d = parseDesign(product.design, overrides);
  const href = safeUrl(product.url);
  const rel = "sponsored nofollow noopener";
  const pros = product.pros.split("\n").map((s) => s.trim()).filter(Boolean);
  const cons = product.cons.split("\n").map((s) => s.trim()).filter(Boolean);
  const horizontal = d.layout !== "vertical";
  const compact = d.layout === "compact";
  const size = compact ? 96 : IMG[d.imageSize];
  const button =
    d.buttonStyle === "solid"
      ? { background: d.accent, color: "#fff", border: `2px solid ${d.accent}` }
      : { background: "transparent", color: d.accent, border: `2px solid ${d.accent}` };

  return (
    <aside
      className="not-prose relative my-8 overflow-hidden font-sans"
      style={{
        background: d.background,
        border: `1px solid ${d.border}`,
        borderRadius: d.radius,
        boxShadow: d.shadow ? "0 10px 30px -12px rgba(0,0,0,.18)" : undefined,
      }}
    >
      {d.showBadge && product.badge && (
        <span
          className="absolute left-0 top-4 z-10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white"
          style={{ background: d.accent, borderRadius: `0 ${d.radius}px ${d.radius}px 0` }}
        >
          {product.badge}
        </span>
      )}
      <div className={`flex gap-5 p-5 ${horizontal ? "flex-col sm:flex-row sm:items-center" : "flex-col items-center text-center"}`}>
        {product.image && (
          <a href={href} target="_blank" rel={rel} className="mx-auto shrink-0 sm:mx-0" style={{ width: size }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.image}
              alt={product.imageAlt || product.name}
              loading="lazy"
              className="h-auto w-full object-contain transition hover:scale-[1.03]"
              style={{ maxHeight: size, borderRadius: Math.max(0, d.radius - 6) }}
            />
          </a>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <p className={`font-serif font-bold leading-snug text-gray-900 ${compact ? "text-base" : "text-xl"}`}>
            <a href={href} target="_blank" rel={rel} className="hover:underline">{product.name}</a>
          </p>
          <div className={`flex flex-wrap items-center gap-3 ${horizontal ? "" : "justify-center"}`}>
            {d.showRating && product.rating > 0 && <Stars rating={product.rating} color={d.accent} />}
            {d.showPrice && product.price && <span className="text-lg font-bold text-gray-900">{product.price}</span>}
          </div>
          {!compact && product.description && <p className="text-sm leading-relaxed text-gray-600">{product.description}</p>}
          {!compact && d.showProsCons && (pros.length > 0 || cons.length > 0) && (
            <div className="grid gap-3 text-left text-sm sm:grid-cols-2">
              {pros.length > 0 && (
                <ul className="space-y-1">
                  {pros.map((p) => (
                    <li key={p} className="flex gap-2"><span className="font-bold text-green-600">✓</span>{p}</li>
                  ))}
                </ul>
              )}
              {cons.length > 0 && (
                <ul className="space-y-1">
                  {cons.map((c) => (
                    <li key={c} className="flex gap-2"><span className="font-bold text-red-500">✕</span>{c}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <div className={`mt-1 ${horizontal ? "" : "flex justify-center"}`}>
            <a
              href={href}
              target="_blank"
              rel={rel}
              className="inline-block px-5 py-2.5 text-sm font-bold no-underline transition hover:opacity-90"
              style={{ ...button, borderRadius: Math.min(999, d.radius * 3) }}
            >
              {product.buttonText || "Check price"} →
            </a>
          </div>
        </div>
      </div>
    </aside>
  );
}
