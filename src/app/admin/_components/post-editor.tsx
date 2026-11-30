"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { Markdown } from "@/components/markdown";
import { ProductBox } from "@/components/product-box";
import type { ProductView } from "@/lib/affiliate";
import { countWords, markdownToText, slugify } from "@/lib/seo";
import { autosavePost, postsAction, savePost, type SaveState } from "../actions";
import { Icon } from "./icons";
import { SeoPanel } from "./seo-panel";

export type EditorPost = {
  id: number;
  type: "post" | "page";
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImage: string | null;
  coverImageAlt: string;
  category: string;
  status: "draft" | "pending" | "published" | "trash";
  publishedAt: string;
  updatedAt: string;
  focusKeyword: string;
  seoTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  noindex: boolean;
  showToc: boolean;
  tags: string[];
};

export type MediaItem = { id: number; url: string; alt: string; filename: string };

type Props = {
  type: "post" | "page";
  post?: EditorPost;
  categories: { slug: string; name: string }[];
  popularTags: string[];
  media: MediaItem[];
  products: ProductView[];
  usedKeywords: string[];
  siteUrl: string;
  defaultCategory: string;
  canPublish: boolean;
  revisionCount: number;
  autosave?: { at: string; title: string } | null;
  savedNotice?: string;
};

type Modal = null | "media" | "featured" | "gallery" | "columns" | "button" | "product" | "embed" | "note" | "link" | "table";

function toLocalInput(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

function permalinkPrefix(type: "post" | "page", dateLocal: string) {
  if (type === "page") return "/";
  const [y, m, d] = dateLocal.slice(0, 10).split("-");
  return `/${y}/${m}/${d}/`;
}

export function PostEditor(props: Props) {
  const { post, type } = props;
  const [state, action, pending] = useActionState<SaveState, FormData>(savePost, {});
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(post));
  const [editingSlug, setEditingSlug] = useState(false);
  const [content, setContent] = useState(post?.content ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [category, setCategory] = useState(post?.category ?? props.defaultCategory);
  const [tagList, setTagList] = useState<string[]>(post?.tags ?? []);
  const [tagInput, setTagInput] = useState("");
  const [cover, setCover] = useState(post?.coverImage ?? "");
  const [coverAlt, setCoverAlt] = useState(post?.coverImageAlt ?? "");
  const [date, setDate] = useState(toLocalInput(post?.publishedAt ?? new Date().toISOString()));
  const [editingDate, setEditingDate] = useState(false);
  const [showToc, setShowToc] = useState(post?.showToc ?? true);
  const [focusKeyword, setFocusKeyword] = useState(post?.focusKeyword ?? "");
  const [seoTitle, setSeoTitle] = useState(post?.seoTitle ?? "");
  const [metaDescription, setMetaDescription] = useState(post?.metaDescription ?? "");
  const [canonicalUrl, setCanonicalUrl] = useState(post?.canonicalUrl ?? "");
  const [noindex, setNoindex] = useState(post?.noindex ?? false);
  const [tab, setTab] = useState<"text" | "preview">("text");
  const [modal, setModal] = useState<Modal>(null);
  const [dirty, setDirty] = useState(false);
  const [autosaveMsg, setAutosaveMsg] = useState("");
  const [backup, setBackup] = useState<{ title: string; content: string; excerpt: string } | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);

  const productMap = useMemo(() => Object.fromEntries(props.products.map((p) => [p.id, p])), [props.products]);
  const words = useMemo(() => countWords(markdownToText(content)), [content]);
  const status = post?.status ?? "draft";
  const published = status === "published";

  const touch = () => setDirty(true);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const onLeave = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [dirty]);

  // Autosave: to the server for existing posts, to this browser for new ones.
  const latest = useRef({ title, content, excerpt });
  useEffect(() => {
    latest.current = { title, content, excerpt };
  });
  useEffect(() => {
    if (!dirty) return;
    const t = setInterval(async () => {
      const data = latest.current;
      if (post) {
        const res = await autosavePost(post.id, data);
        if (res.ok && res.at) {
          setAutosaveMsg(`Draft saved at ${new Date(res.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}.`);
        }
      } else {
        try {
          localStorage.setItem(`wpa-backup-new-${type}`, JSON.stringify(data));
          setAutosaveMsg(`Backup saved in this browser at ${new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}.`);
        } catch {}
      }
    }, 60_000);
    return () => clearInterval(t);
  }, [dirty, post, type]);

  useEffect(() => {
    if (post) return;
    try {
      const raw = localStorage.getItem(`wpa-backup-new-${type}`);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setBackup(JSON.parse(raw));
    } catch {}
  }, [post, type]);

  function insert(before: string, after = "", placeholder = "") {
    const el = area.current;
    if (!el) {
      setContent((c) => c + before + placeholder + after);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || placeholder;
    const next = content.slice(0, start) + before + selected + after + content.slice(end);
    setContent(next);
    touch();
    requestAnimationFrame(() => {
      el.focus();
      el.selectionStart = start + before.length;
      el.selectionEnd = start + before.length + selected.length;
    });
  }
  /** Inserts a block on its own lines. */
  function insertBlock(text: string) {
    const el = area.current;
    const pos = el ? el.selectionEnd : content.length;
    const pre = content.slice(0, pos);
    const lead = pre === "" || pre.endsWith("\n\n") ? "" : pre.endsWith("\n") ? "\n" : "\n\n";
    insert(`${lead}${text}\n\n`);
    setModal(null);
  }

  function addTags(raw: string) {
    const next = [...tagList];
    for (const t of raw.split(",").map((s) => s.trim()).filter(Boolean)) {
      if (!next.some((x) => x.toLowerCase() === t.toLowerCase())) next.push(t);
    }
    setTagList(next);
    setTagInput("");
    touch();
  }

  const prefix = permalinkPrefix(type, date);
  const effectiveSlug = slug || slugify(title);
  const permalink = `${props.siteUrl}${prefix}${effectiveSlug}`;
  const listHref = `/admin/${type}s`;

  return (
    <form
      action={(fd) => {
        setDirty(false);
        try {
          localStorage.removeItem(`wpa-backup-new-${type}`);
        } catch {}
        action(fd);
      }}
      onChange={touch}
    >
      <input type="hidden" name="id" value={post?.id ?? ""} />
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="content" value={content} />
      <input type="hidden" name="slug" value={effectiveSlug} />
      <input type="hidden" name="category" value={category} />
      <input type="hidden" name="tags" value={tagList.join(",")} />
      <input type="hidden" name="coverImage" value={cover} />
      <input type="hidden" name="coverImageAlt" value={coverAlt} />
      <input type="hidden" name="publishedAt" value={`${date}:00Z`} />
      <input type="hidden" name="focusKeyword" value={focusKeyword} />
      <input type="hidden" name="seoTitle" value={seoTitle} />
      <input type="hidden" name="metaDescription" value={metaDescription} />
      <input type="hidden" name="canonicalUrl" value={canonicalUrl} />
      {noindex && <input type="hidden" name="noindex" value="on" />}
      {showToc && <input type="hidden" name="showToc" value="on" />}

      {props.savedNotice && !state.error && (
        <div className="notice notice-success">
          <p>
            {props.savedNotice}{" "}
            {published && <Link href={post ? `${prefix}${post.slug}` : "#"} target="_blank">View {type}</Link>}
          </p>
        </div>
      )}
      {state.error && (
        <div className="notice notice-error" role="alert">
          <p>{state.error}</p>
        </div>
      )}
      {props.autosave && post && (
        <div className="notice notice-warning">
          <p>
            There is an autosave of this {type} that is more recent than the version below.{" "}
            <Link href={`${listHref}/${post.id}/revisions`}>View the autosave</Link>
          </p>
        </div>
      )}
      {backup && !post && (
        <div className="notice notice-warning">
          <p>
            A backup of an unsaved {type} exists in this browser.{" "}
            <button
              type="button"
              className="button-link"
              onClick={() => {
                setTitle(backup.title);
                setContent(backup.content);
                setExcerpt(backup.excerpt);
                setBackup(null);
                touch();
              }}
            >
              Restore the backup
            </button>
          </p>
        </div>
      )}

      <div id="poststuff">
        <div style={{ minWidth: 0 }}>
          <div id="titlediv">
            <input
              name="title"
              value={title}
              placeholder="Add title"
              aria-label="Title"
              autoComplete="off"
              onChange={(e) => {
                setTitle(e.target.value);
                if (!slugTouched) setSlug(slugify(e.target.value).slice(0, 100));
              }}
            />
          </div>
          <div id="edit-slug-box">
            <strong>Permalink:</strong>
            {editingSlug ? (
              <>
                <span>{props.siteUrl}{prefix}</span>
                <input
                  type="text"
                  value={slug}
                  autoFocus
                  aria-label="URL slug"
                  onChange={(e) => {
                    setSlug(e.target.value);
                    setSlugTouched(true);
                  }}
                />
                <button type="button" className="button button-small" onClick={() => { setSlug(slugify(slug)); setEditingSlug(false); }}>OK</button>
              </>
            ) : (
              <>
                <a href={published ? permalink : undefined} target="_blank" rel="noreferrer">
                  {props.siteUrl}{prefix}<strong>{effectiveSlug}</strong>
                </a>
                <button type="button" className="button button-small" onClick={() => setEditingSlug(true)}>Edit</button>
              </>
            )}
          </div>

          <div className="wp-editor-wrap">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 6 }}>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button type="button" className="button" onClick={() => setModal("media")}>
                  <Icon name="media" className="" /> Add Media
                </button>
                <button type="button" className="button" onClick={() => setModal("product")}>
                  Add Affiliate Product
                </button>
              </div>
              <div className="wp-editor-tabs">
                <button type="button" className={`wp-switch-editor${tab === "preview" ? " active" : ""}`} onClick={() => setTab("preview")}>
                  Visual
                </button>
                <button type="button" className={`wp-switch-editor${tab === "text" ? " active" : ""}`} onClick={() => setTab("text")}>
                  Text
                </button>
              </div>
            </div>
            <div className="wp-editor-container">
              {tab === "text" ? (
                <>
                  <div className="wp-editor-toolbar" role="toolbar" aria-label="Formatting">
                    <button type="button" title="Bold" onClick={() => insert("**", "**", "bold text")}><b>B</b></button>
                    <button type="button" title="Italic" onClick={() => insert("_", "_", "italic text")}><i>I</i></button>
                    <button type="button" title="Heading 2" onClick={() => insert("\n## ", "\n", "Heading")}>H2</button>
                    <button type="button" title="Heading 3" onClick={() => insert("\n### ", "\n", "Subheading")}>H3</button>
                    <button type="button" title="Insert link" onClick={() => setModal("link")}>link</button>
                    <button type="button" title="Quote" onClick={() => insert("\n> ", "\n", "Quote")}>“ ”</button>
                    <button type="button" title="Bulleted list" onClick={() => insert("\n- ", "\n", "List item")}>• list</button>
                    <button type="button" title="Numbered list" onClick={() => insert("\n1. ", "\n", "List item")}>1. list</button>
                    <button type="button" title="Table" onClick={() => setModal("table")}>table</button>
                    <span className="sep" />
                    <button type="button" title="Image" onClick={() => setModal("media")}>img</button>
                    <button type="button" title="Gallery" onClick={() => setModal("gallery")}>gallery</button>
                    <button type="button" title="Columns" onClick={() => setModal("columns")}>columns</button>
                    <button type="button" title="Button" onClick={() => setModal("button")}>button</button>
                    <button type="button" title="Affiliate product" onClick={() => setModal("product")}>product</button>
                    <button type="button" title="YouTube or Vimeo video" onClick={() => setModal("embed")}>video</button>
                    <button type="button" title="Callout box" onClick={() => setModal("note")}>callout</button>
                  </div>
                  <textarea
                    ref={area}
                    className="wp-editor-area"
                    aria-label="Content (Markdown)"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    rows={28}
                  />
                </>
              ) : (
                <div className="wp-editor-preview">
                  <Markdown products={productMap}>{content || "_Nothing to preview yet._"}</Markdown>
                </div>
              )}
            </div>
            <div id="post-status-info">
              <span>Word count: {words}</span>
              <span>{autosaveMsg || (post ? `Last edited ${new Date(post.updatedAt).toLocaleString()}` : "")}</span>
            </div>
          </div>

          <div style={{ marginTop: 20 }}>
            <SeoPanel
              title={title}
              slug={effectiveSlug}
              permalink={permalink}
              content={content}
              excerpt={excerpt}
              coverImage={cover}
              coverImageAlt={coverAlt}
              focusKeyword={focusKeyword}
              setFocusKeyword={(v) => { setFocusKeyword(v); touch(); }}
              seoTitle={seoTitle}
              setSeoTitle={(v) => { setSeoTitle(v); touch(); }}
              metaDescription={metaDescription}
              setMetaDescription={(v) => { setMetaDescription(v); touch(); }}
              setSlug={(v) => { setSlug(v); setSlugTouched(true); touch(); }}
              canonicalUrl={canonicalUrl}
              setCanonicalUrl={(v) => { setCanonicalUrl(v); touch(); }}
              noindex={noindex}
              setNoindex={(v) => { setNoindex(v); touch(); }}
              usedKeywords={props.usedKeywords}
              siteUrl={props.siteUrl}
            />
          </div>

          <div className="postbox">
            <div className="postbox-header"><h2>Excerpt</h2></div>
            <div className="inside">
              <textarea
                name="excerpt"
                rows={3}
                className="large-text"
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                aria-label="Excerpt"
              />
              <p className="wpa-description">
                Excerpts are optional hand-crafted summaries of your content, shown on post cards and used as the meta description when none is set.
              </p>
            </div>
          </div>
        </div>

        {/* ---------- sidebar ---------- */}
        <div>
          <div className="postbox">
            <div className="postbox-header"><h2>Publish</h2></div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: 10, gap: 6 }}>
              {!published && (
                <button className="button" name="intent" value="draft" disabled={pending}>
                  {status === "pending" ? "Save as Pending" : "Save Draft"}
                </button>
              )}
              {post && (
                <Link className="button" href={published ? `${prefix}${post.slug}` : `/preview/${post.id}`} target="_blank">
                  {published ? "View" : "Preview"}
                </Link>
              )}
            </div>
            <div className="misc-pub-section">
              <Icon name="pin" />
              Status: <strong>{status === "published" ? "Published" : status === "pending" ? "Pending Review" : status === "trash" ? "Trash" : "Draft"}</strong>
            </div>
            <div className="misc-pub-section">
              <Icon name="eye" />
              Visibility: <strong>{noindex ? "Public (noindex)" : "Public"}</strong>
            </div>
            <div className="misc-pub-section">
              <Icon name="calendar" />
              {published ? "Published on:" : "Publish"} <strong>{editingDate ? "" : post ? new Date(`${date}:00Z`).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) : "immediately"}</strong>
              {editingDate ? (
                <input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Publish date" />
              ) : (
                <button type="button" className="button-link" onClick={() => setEditingDate(true)}>Edit</button>
              )}
            </div>
            {post && (
              <div className="misc-pub-section">
                <Icon name="revisions" />
                Revisions: <strong>{props.revisionCount}</strong>
                <Link href={`${listHref}/${post.id}/revisions`}>Browse</Link>
              </div>
            )}
            <div id="major-publishing-actions">
              {post && status !== "trash" ? (
                <button className="submitdelete" type="submit" formAction={postsAction} name="rowaction" value={`trash:${post.id}`} formNoValidate>
                  Move to Trash
                </button>
              ) : <span />}
              {props.canPublish ? (
                <button className="button-primary button-large" name="intent" value={published ? "update" : "publish"} disabled={pending}>
                  {pending ? "Saving…" : published ? "Update" : "Publish"}
                </button>
              ) : (
                <button className="button-primary button-large" name="intent" value="pending" disabled={pending}>
                  {pending ? "Saving…" : "Submit for Review"}
                </button>
              )}
            </div>
          </div>

          {type === "post" && (
            <div className="postbox">
              <div className="postbox-header"><h2>Categories</h2></div>
              <div className="inside">
                <ul className="categorychecklist" style={{ margin: 0 }}>
                  {props.categories.map((c) => (
                    <li key={c.slug}>
                      <label>
                        <input type="radio" name="category_choice" checked={category === c.slug} onChange={() => { setCategory(c.slug); touch(); }} />
                        {c.name}
                      </label>
                    </li>
                  ))}
                </ul>
                <p style={{ marginBottom: 0 }}>
                  <Link href="/admin/categories" target="_blank">+ Add New Category</Link>
                </p>
              </div>
            </div>
          )}

          {type === "post" && (
            <div className="postbox">
              <div className="postbox-header"><h2>Tags</h2></div>
              <div className="inside">
                <div style={{ display: "flex", gap: 4 }}>
                  <input
                    type="text"
                    value={tagInput}
                    list="tag-suggestions"
                    aria-label="Add new tag"
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addTags(tagInput);
                      }
                    }}
                    style={{ flex: 1, minWidth: 0 }}
                  />
                  <button type="button" className="button" onClick={() => addTags(tagInput)}>Add</button>
                </div>
                <datalist id="tag-suggestions">
                  {props.popularTags.map((t) => <option key={t} value={t} />)}
                </datalist>
                <p className="wpa-description">Separate tags with commas</p>
                <div className="tagchecklist">
                  {tagList.map((t) => (
                    <span key={t}>
                      <button type="button" aria-label={`Remove tag: ${t}`} onClick={() => { setTagList(tagList.filter((x) => x !== t)); touch(); }}>⊗</button>
                      {t}
                    </span>
                  ))}
                </div>
                {props.popularTags.length > 0 && (
                  <details style={{ marginTop: 10 }}>
                    <summary className="button-link" style={{ textDecoration: "underline", cursor: "pointer" }}>Choose from the most used tags</summary>
                    <p style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                      {props.popularTags.slice(0, 30).map((t) => (
                        <button key={t} type="button" className="button-link" onClick={() => addTags(t)}>{t}</button>
                      ))}
                    </p>
                  </details>
                )}
              </div>
            </div>
          )}

          <div className="postbox">
            <div className="postbox-header"><h2>Featured image</h2></div>
            <div className="inside">
              {cover ? (
                <>
                  <button type="button" onClick={() => setModal("featured")} style={{ padding: 0, border: 0, background: "none", cursor: "pointer", width: "100%" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={cover} alt={coverAlt} style={{ width: "100%", height: "auto", display: "block" }} />
                  </button>
                  <label style={{ display: "block", marginTop: 8 }}>
                    Alt text
                    <input type="text" value={coverAlt} onChange={(e) => setCoverAlt(e.target.value)} className="large-text" />
                  </label>
                  <p style={{ marginBottom: 0 }}>
                    <button type="button" className="button-link-delete" onClick={() => { setCover(""); setCoverAlt(""); touch(); }}>
                      Remove featured image
                    </button>
                  </p>
                </>
              ) : (
                <button type="button" className="button-link" onClick={() => setModal("featured")}>Set featured image</button>
              )}
            </div>
          </div>

          <div className="postbox">
            <div className="postbox-header"><h2>Table of Contents</h2></div>
            <div className="inside">
              <label>
                <input type="checkbox" checked={showToc} onChange={(e) => { setShowToc(e.target.checked); touch(); }} />
                Show a table of contents
              </label>
              <p className="wpa-description">Built from the H2 and H3 headings; shown when there are at least 3.</p>
            </div>
          </div>
        </div>
      </div>

      {modal && (
        <InsertModal
          kind={modal}
          media={props.media}
          products={props.products}
          onClose={() => setModal(null)}
          onFeatured={(m) => {
            setCover(m.url);
            if (!coverAlt) setCoverAlt(m.alt);
            setModal(null);
            touch();
          }}
          onInsert={insertBlock}
          onInline={(t) => { insert(t); setModal(null); }}
        />
      )}
    </form>
  );
}

/* ---------- insert dialogs ---------- */

function InsertModal({
  kind,
  media,
  products,
  onClose,
  onFeatured,
  onInsert,
  onInline,
}: {
  kind: Exclude<Modal, null>;
  media: MediaItem[];
  products: ProductView[];
  onClose: () => void;
  onFeatured: (m: MediaItem) => void;
  onInsert: (text: string) => void;
  onInline: (text: string) => void;
}) {
  const [selected, setSelected] = useState<MediaItem[]>([]);
  const [alt, setAlt] = useState("");
  const [cols, setCols] = useState(3);
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [style, setStyle] = useState("solid");
  const [align, setAlign] = useState("left");
  const [productId, setProductId] = useState<number>(products[0]?.id ?? 0);
  const [layout, setLayout] = useState("");
  const [noteType, setNoteType] = useState("tip");
  const [rows, setRows] = useState(3);
  const [nofollow, setNofollow] = useState(false);

  const titles: Record<string, string> = {
    media: "Add Media",
    featured: "Featured image",
    gallery: "Create gallery",
    columns: "Insert columns",
    button: "Insert button",
    product: "Insert affiliate product",
    embed: "Embed a video",
    note: "Insert callout box",
    link: "Insert link",
    table: "Insert table",
  };
  const multi = kind === "gallery";
  const pick = (m: MediaItem) => {
    if (multi) setSelected((s) => (s.some((x) => x.id === m.id) ? s.filter((x) => x.id !== m.id) : [...s, m]));
    else {
      setSelected([m]);
      setAlt(m.alt);
    }
  };
  const esc = (s: string) => s.replace(/[[\]]/g, "");
  const product = products.find((p) => p.id === productId);

  let body: React.ReactNode = null;
  let confirm: { label: string; run: () => void; disabled?: boolean } | null = null;

  if (kind === "media" || kind === "featured" || kind === "gallery") {
    body = (
      <>
        {media.length === 0 && (
          <p>
            No images yet. <Link href="/admin/media/new" target="_blank">Upload files</Link>
          </p>
        )}
        <div className="media-picker">
          {media.map((m) => (
            <button
              type="button"
              key={m.id}
              className={selected.some((s) => s.id === m.id) ? "selected" : undefined}
              onClick={() => pick(m)}
              title={m.filename}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.url} alt={m.alt} loading="lazy" />
            </button>
          ))}
        </div>
        <p>
          <Link href="/admin/media/new" target="_blank">Upload new files</Link> (opens in a new tab; reopen this dialog afterwards)
        </p>
        {kind === "media" && selected[0] && (
          <label style={{ display: "block" }}>
            Alt text <input type="text" className="large-text" value={alt} onChange={(e) => setAlt(e.target.value)} />
          </label>
        )}
        {kind === "gallery" && (
          <label>
            Columns{" "}
            <select value={cols} onChange={(e) => setCols(Number(e.target.value))}>
              {[2, 3, 4].map((n) => <option key={n}>{n}</option>)}
            </select>{" "}
            {selected.length} selected
          </label>
        )}
      </>
    );
    confirm =
      kind === "featured"
        ? { label: "Set featured image", run: () => selected[0] && onFeatured(selected[0]), disabled: !selected[0] }
        : kind === "media"
          ? { label: "Insert into post", run: () => selected[0] && onInsert(`![${esc(alt)}](${selected[0].url})`), disabled: !selected[0] }
          : {
              label: "Insert gallery",
              run: () => onInsert(`:::gallery{columns=${cols}}\n${selected.map((m) => `![${esc(m.alt)}](${m.url})`).join("\n")}\n:::`),
              disabled: selected.length < 2,
            };
  } else if (kind === "columns") {
    body = (
      <label>
        Number of columns{" "}
        <select value={cols} onChange={(e) => setCols(Number(e.target.value))}>
          {[2, 3, 4].map((n) => <option key={n}>{n}</option>)}
        </select>
      </label>
    );
    confirm = {
      label: "Insert",
      run: () =>
        onInsert(`::::columns\n${Array.from({ length: cols }, (_, i) => `:::column\n### Column ${i + 1}\nText for column ${i + 1}.\n:::`).join("\n")}\n::::`),
    };
  } else if (kind === "button") {
    body = (
      <div style={{ display: "grid", gap: 10 }}>
        <label>Button text <input type="text" className="large-text" value={text} onChange={(e) => setText(e.target.value)} /></label>
        <label>Link URL <input type="url" className="large-text" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://… or /path" /></label>
        <label>Style <select value={style} onChange={(e) => setStyle(e.target.value)}><option value="solid">Filled</option><option value="outline">Outline</option></select></label>
        <label>Alignment <select value={align} onChange={(e) => setAlign(e.target.value)}><option>left</option><option>center</option><option>right</option></select></label>
      </div>
    );
    confirm = {
      label: "Insert button",
      run: () => onInsert(`::button[${esc(text || "Learn more")}]{href="${url.replace(/"/g, "")}" style=${style} align=${align}}`),
      disabled: !url,
    };
  } else if (kind === "product") {
    body =
      products.length === 0 ? (
        <p>
          No affiliate products yet. <Link href="/admin/products/new" target="_blank">Add a product</Link>
        </p>
      ) : (
        <div style={{ display: "grid", gap: 10 }}>
          <label>
            Product{" "}
            <select value={productId} onChange={(e) => setProductId(Number(e.target.value))}>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label>
            Layout{" "}
            <select value={layout} onChange={(e) => setLayout(e.target.value)}>
              <option value="">Product&apos;s own design</option>
              <option value="horizontal">Horizontal card</option>
              <option value="vertical">Vertical card</option>
              <option value="compact">Compact</option>
            </select>
          </label>
          {product && (
            <ProductBox
              product={product}
              overrides={layout ? { layout: layout as "horizontal" | "vertical" | "compact" } : undefined}
            />
          )}
        </div>
      );
    confirm = {
      label: "Insert product",
      run: () => onInsert(`::product{id=${productId}${layout ? ` layout=${layout}` : ""}}`),
      disabled: !productId,
    };
  } else if (kind === "embed") {
    body = (
      <label>
        YouTube or Vimeo URL <input type="url" className="large-text" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" />
      </label>
    );
    confirm = { label: "Embed", run: () => onInsert(`::embed{url="${url.replace(/"/g, "")}"}`), disabled: !url };
  } else if (kind === "note") {
    body = (
      <label>
        Type{" "}
        <select value={noteType} onChange={(e) => setNoteType(e.target.value)}>
          <option value="tip">Tip (green)</option>
          <option value="info">Info (blue)</option>
          <option value="warning">Warning (orange)</option>
        </select>
      </label>
    );
    confirm = { label: "Insert", run: () => onInsert(`:::note{type=${noteType}}\n**Tip:** Write your note here.\n:::`) };
  } else if (kind === "link") {
    body = (
      <div style={{ display: "grid", gap: 10 }}>
        <label>URL <input type="text" className="large-text" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://… or /2022/04/29/post-slug" /></label>
        <label>Link text <input type="text" className="large-text" value={text} onChange={(e) => setText(e.target.value)} /></label>
        <label><input type="checkbox" checked={nofollow} onChange={(e) => setNofollow(e.target.checked)} /> Add rel=&quot;nofollow&quot; (paid or untrusted links)</label>
      </div>
    );
    confirm = {
      label: "Add Link",
      run: () => onInline(`[${esc(text || url)}](${url.replace(/[()\s]/g, "")}${nofollow ? ' "nofollow"' : ""})`),
      disabled: !url,
    };
  } else if (kind === "table") {
    body = (
      <div style={{ display: "flex", gap: 10 }}>
        <label>Columns <input type="number" min={2} max={6} className="small-text" value={cols} onChange={(e) => setCols(Number(e.target.value))} /></label>
        <label>Rows <input type="number" min={1} max={20} className="small-text" value={rows} onChange={(e) => setRows(Number(e.target.value))} /></label>
      </div>
    );
    confirm = {
      label: "Insert table",
      run: () => {
        const c = Math.min(6, Math.max(2, cols));
        const head = `| ${Array.from({ length: c }, (_, i) => `Heading ${i + 1}`).join(" | ")} |`;
        const sep = `| ${Array.from({ length: c }, () => "---").join(" | ")} |`;
        const body = Array.from({ length: Math.min(20, Math.max(1, rows)) }, () => `| ${Array.from({ length: c }, () => "  ").join(" | ")} |`);
        onInsert([head, sep, ...body].join("\n"));
      },
    };
  }

  return (
    <div className="wpa-modal-back" onClick={onClose}>
      <div className="wpa-modal" role="dialog" aria-modal="true" aria-label={titles[kind]} onClick={(e) => e.stopPropagation()}>
        <div className="wpa-modal-head">
          <h2>{titles[kind]}</h2>
          <button type="button" onClick={onClose} aria-label="Close dialog">×</button>
        </div>
        <div className="wpa-modal-body">{body}</div>
        <div className="wpa-modal-foot">
          <button type="button" className="button" onClick={onClose}>Cancel</button>
          {confirm && (
            <button type="button" className="button-primary" disabled={confirm.disabled} onClick={confirm.run}>
              {confirm.label}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
