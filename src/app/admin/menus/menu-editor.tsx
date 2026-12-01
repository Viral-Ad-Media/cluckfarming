"use client";

import { useState, useTransition } from "react";
import type { MenuItem } from "@/lib/site-layout";
import { saveMenus } from "../settings-actions";

type Location = "header" | "footer";
type Flat = MenuItem & { depth: 0 | 1; key: number };
type Source = { label: string; url: string };

let nextKey = 1;
const flatten = (items: MenuItem[]): Flat[] =>
  items.flatMap((i) => [
    { label: i.label, url: i.url, depth: 0 as const, key: nextKey++ },
    ...(i.children ?? []).map((c) => ({ label: c.label, url: c.url, depth: 1 as const, key: nextKey++ })),
  ]);
const nest = (flat: Flat[]): MenuItem[] => {
  const out: MenuItem[] = [];
  for (const f of flat) {
    const item = { label: f.label, url: f.url };
    if (f.depth === 1 && out.length) (out[out.length - 1].children ??= []).push(item);
    else out.push(item);
  }
  return out;
};

const LOCATIONS: Record<Location, string> = { header: "Primary Menu (header)", footer: "Footer Menu" };

/** Appearance > Menus: add pages, posts, categories or custom links; reorder, nest one level, rename. */
export function MenuEditor({ initial, sources }: { initial: Record<Location, MenuItem[]>; sources: Record<string, Source[]> }) {
  const [loc, setLoc] = useState<Location>("header");
  const [menus, setMenus] = useState<Record<Location, Flat[]>>(() => ({ header: flatten(initial.header), footer: flatten(initial.footer) }));
  const [open, setOpen] = useState<number | null>(null);
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [custom, setCustom] = useState({ label: "", url: "https://" });
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const items = menus[loc];

  const set = (next: Flat[]) => {
    setSaved(null);
    setMenus({ ...menus, [loc]: next });
  };
  const update = (i: number, patch: Partial<Flat>) => set(items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    if (next[0].depth === 1) next[0] = { ...next[0], depth: 0 };
    set(next);
  };
  const remove = (i: number) => {
    const next = items.filter((_, j) => j !== i);
    // Children of a removed top-level item move up a level.
    if (items[i].depth === 0) for (let j = i; j < next.length && next[j].depth === 1; j++) next[j] = { ...next[j], depth: 0 };
    set(next);
  };
  const add = (list: Source[]) => {
    set([...items, ...list.map((s) => ({ ...s, depth: 0 as const, key: nextKey++ }))]);
    setPicked({});
  };

  function save() {
    start(async () => {
      await saveMenus({ header: nest(menus.header), footer: nest(menus.footer) });
      setSaved("Menus saved. The site shows the new menus right away.");
    });
  }

  return (
    <>
      {saved && <div className="notice notice-success" role="status"><p>{saved}</p></div>}
      <div className="manage-menus">
        <label htmlFor="menu-loc">Select a menu to edit:</label>{" "}
        <select id="menu-loc" value={loc} onChange={(e) => { setLoc(e.target.value as Location); setOpen(null); }}>
          {Object.entries(LOCATIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <div className="nav-menus">
        <div className="nav-menus-side">
          <h2>Add menu items</h2>
          {Object.entries(sources).map(([name, list]) => (
            <details key={name} className="accordion" open={name === "Pages" && list.length > 0}>
              <summary>{name}</summary>
              <div className="accordion-body">
                {list.length === 0 && <p className="wpa-description">Nothing published yet.</p>}
                <ul className="menu-checklist">
                  {list.map((s) => {
                    const id = `${name}:${s.url}`;
                    return (
                      <li key={id}>
                        <label><input type="checkbox" checked={!!picked[id]} onChange={(e) => setPicked({ ...picked, [id]: e.target.checked })} /> {s.label}</label>
                      </li>
                    );
                  })}
                </ul>
                <p style={{ textAlign: "right" }}>
                  <button type="button" className="button" onClick={() => add(list.filter((s) => picked[`${name}:${s.url}`]))}>Add to Menu</button>
                </p>
              </div>
            </details>
          ))}
          <details className="accordion">
            <summary>Custom Links</summary>
            <div className="accordion-body">
              <p><label>URL<br /><input className="widefat" value={custom.url} onChange={(e) => setCustom({ ...custom, url: e.target.value })} /></label></p>
              <p><label>Link Text<br /><input className="widefat" value={custom.label} onChange={(e) => setCustom({ ...custom, label: e.target.value })} /></label></p>
              <p style={{ textAlign: "right" }}>
                <button
                  type="button"
                  className="button"
                  disabled={!custom.label.trim() || !/^(https?:\/\/.+|\/)/.test(custom.url.trim())}
                  onClick={() => { add([{ label: custom.label.trim(), url: custom.url.trim() }]); setCustom({ label: "", url: "https://" }); }}
                >
                  Add to Menu
                </button>
              </p>
            </div>
          </details>
        </div>

        <div className="menu-edit postbox">
          <div className="postbox-header">
            <h2>{LOCATIONS[loc]}</h2>
            <button type="button" className="button-primary" style={{ margin: 6 }} onClick={save} disabled={pending}>{pending ? "Saving…" : "Save Menu"}</button>
          </div>
          <div className="inside">
            <p className="wpa-description">Use the arrows to reorder items. “Make sub-item” nests a link under the one above it, shown as a dropdown in the header.</p>
            {items.length === 0 && <p>This menu is empty. Add items from the column on the left.</p>}
            <ul className="menu-items">
              {items.map((it, i) => (
                <li key={it.key} className={`menu-item depth-${it.depth}`}>
                  <div className="menu-item-bar">
                    <strong>{it.label || "(no label)"}</strong>
                    <span className="item-controls">
                      <span className="item-type">{it.depth ? "sub item" : it.url.startsWith("http") ? "Custom Link" : "Link"}</span>
                      <button type="button" aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
                      <button type="button" aria-label="Move down" onClick={() => move(i, 1)} disabled={i === items.length - 1}>↓</button>
                      <button type="button" aria-expanded={open === it.key} aria-label={`Edit ${it.label}`} onClick={() => setOpen(open === it.key ? null : it.key)}>▾</button>
                    </span>
                  </div>
                  {open === it.key && (
                    <div className="menu-item-settings">
                      <p><label>Navigation Label<br /><input className="widefat" value={it.label} onChange={(e) => update(i, { label: e.target.value })} /></label></p>
                      <p><label>URL<br /><input className="widefat" value={it.url} onChange={(e) => update(i, { url: e.target.value })} /></label></p>
                      <p>
                        {it.depth === 0 && i > 0 && items[i - 1] && (
                          <button type="button" className="button-link" onClick={() => update(i, { depth: 1 })}>Make sub-item</button>
                        )}
                        {it.depth === 1 && <button type="button" className="button-link" onClick={() => update(i, { depth: 0 })}>Make top-level item</button>}
                        {" | "}
                        <button type="button" className="button-link-delete" onClick={() => remove(i)}>Remove</button>
                      </p>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
