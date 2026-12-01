import type { TocItem } from "@/lib/blocks";

export function TableOfContents({ items }: { items: TocItem[] }) {
  if (items.length < 3) return null;
  return (
    <details open className="not-prose my-8 rounded-xl border border-brand-green/25 bg-brand-green/5 px-5 py-4">
      <summary className="cursor-pointer font-serif text-lg font-bold text-ink">Table of contents</summary>
      <ol className="mt-3 space-y-1.5 text-[0.95rem]">
        {items.map((h) => (
          <li key={h.id} className={h.level === 3 ? "ml-5 list-[circle]" : "ml-5 list-decimal"}>
            <a href={`#${h.id}`} className="text-brand-green-dark hover:underline">{h.text}</a>
          </li>
        ))}
      </ol>
    </details>
  );
}
