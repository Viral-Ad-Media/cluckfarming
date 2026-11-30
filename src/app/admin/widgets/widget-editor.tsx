"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { WIDGET_TYPES, type Widget } from "@/lib/site-layout";
import { saveWidgets } from "../settings-actions";

type Area = "sidebar" | "footer";
type Keyed = Widget & { key: number };

const AREAS: Record<Area, { name: string; help: string }> = {
  sidebar: { name: "Blog Sidebar", help: "Shown beside every blog post, under the table of contents." },
  footer: { name: "Footer", help: "Shown in columns above the footer links on every page." },
};

const DESCRIPTIONS: Record<Widget["type"], string> = {
  text: "Text or Markdown, such as an about blurb or a disclosure.",
  recent_posts: "Your site’s most recent posts.",
  categories: "A list of post categories.",
  tags: "A cloud of your most used tags.",
  product: "One affiliate product box, with image and button.",
};

let nextKey = 1;
const withKeys = (ws: Widget[]): Keyed[] => ws.map((w) => ({ ...w, key: nextKey++ }));
const strip = (ws: Keyed[]): Widget[] =>
  ws.map((w) => {
    const copy: Partial<Keyed> = { ...w };
    delete copy.key;
    return copy as Widget;
  });

function blank(type: Widget["type"], productId: number): Widget {
  switch (type) {
    case "text":
      return { type, title: "", content: "" };
    case "recent_posts":
      return { type, title: "Recent posts", count: 5 };
    case "product":
      return { type, title: "Our pick", productId };
    case "categories":
      return { type, title: "Categories" };
    case "tags":
      return { type, title: "Tags" };
  }
}

/** Appearance > Widgets: add, configure, reorder and remove widgets in the two widget areas. */
export function WidgetEditor({ initial, products }: { initial: Record<Area, Widget[]>; products: { id: number; name: string }[] }) {
  const [areas, setAreas] = useState<Record<Area, Keyed[]>>(() => ({ sidebar: withKeys(initial.sidebar), footer: withKeys(initial.footer) }));
  const [open, setOpen] = useState<number | null>(null);
  const [target, setTarget] = useState<Area>("sidebar");
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const set = (area: Area, list: Keyed[]) => {
    setSaved(null);
    setAreas({ ...areas, [area]: list });
  };
  const patch = (area: Area, key: number, p: Partial<Widget>) =>
    set(area, areas[area].map((w) => (w.key === key ? ({ ...w, ...p } as Keyed) : w)));
  const move = (area: Area, i: number, dir: -1 | 1) => {
    const list = [...areas[area]];
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    set(area, list);
  };
  const add = (type: Widget["type"]) => {
    const w = { ...blank(type, products[0]?.id ?? 0), key: nextKey++ } as Keyed;
    set(target, [...areas[target], w]);
    setOpen(w.key);
  };

  function save() {
    start(async () => {
      await saveWidgets({ sidebar: strip(areas.sidebar), footer: strip(areas.footer) });
      setSaved("Widgets saved.");
    });
  }

  return (
    <>
      {saved && <div className="notice notice-success" role="status"><p>{saved}</p></div>}
      <div className="widgets-screen">
        <div className="widgets-available">
          <h2>Available Widgets</h2>
          <p className="wpa-description">
            Add to:{" "}
            <select value={target} onChange={(e) => setTarget(e.target.value as Area)} aria-label="Widget area">
              {Object.entries(AREAS).map(([k, a]) => <option key={k} value={k}>{a.name}</option>)}
            </select>
          </p>
          {(Object.keys(WIDGET_TYPES) as Widget["type"][]).map((t) => (
            <div key={t} className="widget-tpl">
              <div>
                <strong>{WIDGET_TYPES[t]}</strong>
                <p className="wpa-description">{DESCRIPTIONS[t]}</p>
              </div>
              <button type="button" className="button" onClick={() => add(t)} disabled={t === "product" && products.length === 0}>Add</button>
            </div>
          ))}
          {products.length === 0 && (
            <p className="wpa-description">Add an <Link href="/admin/products/new">affiliate product</Link> to use the product widget.</p>
          )}
        </div>
        <div className="widgets-areas">
          {(Object.keys(AREAS) as Area[]).map((area) => (
            <div key={area} className="postbox">
              <div className="postbox-header"><h2>{AREAS[area].name}</h2></div>
              <div className="inside">
                <p className="wpa-description">{AREAS[area].help}</p>
                {areas[area].length === 0 && <p className="widget-empty">No widgets. This area is hidden on the site.</p>}
                {areas[area].map((w, i) => (
                  <div key={w.key} className="widget">
                    <div className="widget-top">
                      <strong>{WIDGET_TYPES[w.type]}{w.title ? `: ${w.title}` : ""}</strong>
                      <span className="item-controls">
                        <button type="button" aria-label="Move up" onClick={() => move(area, i, -1)} disabled={i === 0}>↑</button>
                        <button type="button" aria-label="Move down" onClick={() => move(area, i, 1)} disabled={i === areas[area].length - 1}>↓</button>
                        <button type="button" aria-expanded={open === w.key} aria-label="Edit widget" onClick={() => setOpen(open === w.key ? null : w.key)}>▾</button>
                      </span>
                    </div>
                    {open === w.key && (
                      <div className="widget-inside">
                        <p><label>Title<br /><input className="widefat" value={w.title} onChange={(e) => patch(area, w.key, { title: e.target.value })} /></label></p>
                        {w.type === "text" && (
                          <p>
                            <label>Content (Markdown)<br />
                              <textarea className="widefat" rows={6} value={w.content} onChange={(e) => patch(area, w.key, { content: e.target.value } as Partial<Widget>)} />
                            </label>
                          </p>
                        )}
                        {w.type === "recent_posts" && (
                          <p>
                            <label>Number of posts to show{" "}
                              <input type="number" min={1} max={10} className="small-text" value={w.count} onChange={(e) => patch(area, w.key, { count: Number(e.target.value) } as Partial<Widget>)} />
                            </label>
                          </p>
                        )}
                        {w.type === "product" && (
                          <p>
                            <label>Product<br />
                              <select value={w.productId} onChange={(e) => patch(area, w.key, { productId: Number(e.target.value) } as Partial<Widget>)}>
                                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                              </select>
                            </label>
                          </p>
                        )}
                        <p>
                          <button type="button" className="button-link-delete" onClick={() => set(area, areas[area].filter((x) => x.key !== w.key))}>Delete</button>
                          {" | "}
                          <button type="button" className="button-link" onClick={() => setOpen(null)}>Done</button>
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
          <p><button type="button" className="button-primary" onClick={save} disabled={pending}>{pending ? "Saving…" : "Save Widgets"}</button></p>
        </div>
      </div>
    </>
  );
}
