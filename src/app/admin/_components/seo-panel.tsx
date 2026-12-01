"use client";

import { useMemo, useState } from "react";
import { analyzeSeo, parseKeywords, scoreBand, slugify, type SeoGroup } from "@/lib/seo";

type Props = {
  title: string;
  slug: string;
  permalink: string;
  content: string;
  excerpt: string;
  coverImage: string;
  coverImageAlt: string;
  focusKeyword: string;
  setFocusKeyword: (v: string) => void;
  seoTitle: string;
  setSeoTitle: (v: string) => void;
  metaDescription: string;
  setMetaDescription: (v: string) => void;
  setSlug: (v: string) => void;
  canonicalUrl: string;
  setCanonicalUrl: (v: string) => void;
  noindex: boolean;
  setNoindex: (v: boolean) => void;
  usedKeywords: string[];
  siteUrl: string;
};

const GROUPS: SeoGroup[] = ["Basic SEO", "Additional", "Title Readability", "Content Readability"];
const COLORS = { good: "#10b981", ok: "#f59e0b", bad: "#ef4444" };

function LengthBar({ value, min, max }: { value: number; min: number; max: number }) {
  const pct = Math.min(100, (value / max) * 100);
  const color = value === 0 ? "#e5e7eb" : value < min ? COLORS.ok : value <= max ? COLORS.good : COLORS.bad;
  return (
    <div className="seo-length" aria-hidden>
      <div style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

function Highlight({ text, keyword }: { text: string; keyword: string }) {
  if (!keyword) return <>{text}</>;
  const parts = text.split(new RegExp(`(${keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig"));
  return <>{parts.map((p, i) => (p.toLowerCase() === keyword.toLowerCase() ? <mark key={i}>{p}</mark> : p))}</>;
}

/** The Rank Math-style SEO meta box: focus keywords, live score, snippet editor and checklist. */
export function SeoPanel(p: Props) {
  const [tab, setTab] = useState<"general" | "advanced">("general");
  const [editSnippet, setEditSnippet] = useState(false);
  const [kwInput, setKwInput] = useState("");
  const keywords = parseKeywords(p.focusKeyword);

  const result = useMemo(
    () =>
      analyzeSeo({
        title: p.title,
        seoTitle: p.seoTitle,
        metaDescription: p.metaDescription,
        excerpt: p.excerpt,
        slug: p.slug,
        content: p.content,
        focusKeyword: p.focusKeyword,
        coverImage: p.coverImage,
        coverImageAlt: p.coverImageAlt,
        siteHost: (() => {
          try {
            return new URL(p.siteUrl).hostname;
          } catch {
            return undefined;
          }
        })(),
        usedKeywords: p.usedKeywords,
      }),
    [p.title, p.seoTitle, p.metaDescription, p.excerpt, p.slug, p.content, p.focusKeyword, p.coverImage, p.coverImageAlt, p.siteUrl, p.usedKeywords],
  );
  const band = keywords.length ? scoreBand(result.score) : "bad";
  const circumference = 2 * Math.PI * 28;

  function addKeyword(raw: string) {
    const next = parseKeywords([...keywords, ...raw.split(",")].join(","));
    p.setFocusKeyword(next.slice(0, 5).join(", "));
    setKwInput("");
  }

  const seoTitleShown = result.effectiveTitle;
  const descShown = result.effectiveDescription || "Add a meta description or excerpt. Search engines show it below the title.";

  return (
    <div className="postbox">
      <div className="postbox-header">
        <h2>
          Rank Math SEO
          <span className={`seo-score ${keywords.length ? band : "none"}`}>
            {keywords.length ? `${result.score} / 100` : "Not set"}
          </span>
        </h2>
      </div>
      <div className="inside">
        <div className="seo-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === "general"} className={tab === "general" ? "active" : ""} onClick={() => setTab("general")}>
            General
          </button>
          <button type="button" role="tab" aria-selected={tab === "advanced"} className={tab === "advanced" ? "active" : ""} onClick={() => setTab("advanced")}>
            Advanced
          </button>
        </div>

        {tab === "general" ? (
          <>
            {/* Snippet preview */}
            <div className="serp">
              <div className="serp-url">
                <span className="fav">🐔</span>
                <span>
                  {p.siteUrl.replace(/^https?:\/\//, "")}
                  <br />
                  <span style={{ color: "#4d5156" }}>{p.permalink.replace(/^https?:\/\//, "").split("/").join(" › ")}</span>
                </span>
              </div>
              <div className="serp-title">
                <Highlight text={seoTitleShown.length > 60 ? seoTitleShown.slice(0, 58) + "…" : seoTitleShown || "Add a title"} keyword={result.primaryKeyword} />
              </div>
              <div className="serp-desc">
                <Highlight text={descShown.length > 160 ? descShown.slice(0, 158) + "…" : descShown} keyword={result.primaryKeyword} />
              </div>
            </div>
            <p>
              <button type="button" className="button" onClick={() => setEditSnippet(!editSnippet)}>
                {editSnippet ? "Close snippet editor" : "Edit Snippet"}
              </button>
            </p>
            {editSnippet && (
              <div className="seo-snippet-editor">
                <div className="seo-field">
                  <label htmlFor="seo-title">
                    Title <span className="wpa-description" style={{ fontWeight: 400 }}>({seoTitleShown.length} / 60)</span>
                  </label>
                  <input id="seo-title" type="text" className="large-text" value={p.seoTitle} placeholder={p.title} onChange={(e) => p.setSeoTitle(e.target.value)} />
                  <LengthBar value={seoTitleShown.length} min={30} max={60} />
                  <p className="wpa-description">Leave empty to use the post title. Shown as the clickable headline in search results.</p>
                </div>
                <div className="seo-field">
                  <label htmlFor="seo-slug">
                    Permalink <span className="wpa-description" style={{ fontWeight: 400 }}>({p.slug.length} / 75)</span>
                  </label>
                  <input id="seo-slug" type="text" className="large-text" value={p.slug} onChange={(e) => p.setSlug(slugify(e.target.value))} />
                  <LengthBar value={p.slug.length} min={3} max={75} />
                </div>
                <div className="seo-field">
                  <label htmlFor="seo-desc">
                    Description <span className="wpa-description" style={{ fontWeight: 400 }}>({p.metaDescription.length} / 160)</span>
                  </label>
                  <textarea id="seo-desc" rows={3} className="large-text" value={p.metaDescription} placeholder={p.excerpt} onChange={(e) => p.setMetaDescription(e.target.value)} />
                  <LengthBar value={p.metaDescription.length} min={120} max={160} />
                  <p className="wpa-description">Aim for 120–160 characters and include the focus keyword.</p>
                </div>
              </div>
            )}

            {/* Focus keyword + score */}
            <div style={{ display: "flex", gap: 16, alignItems: "center", margin: "16px 0" }}>
              <div className="seo-ring" title="SEO score">
                <svg viewBox="0 0 64 64">
                  <circle cx="32" cy="32" r="28" fill="none" stroke="#e5e7eb" strokeWidth="6" />
                  <circle
                    cx="32"
                    cy="32"
                    r="28"
                    fill="none"
                    stroke={keywords.length ? COLORS[band] : "#8c8f94"}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={`${(result.score / 100) * circumference} ${circumference}`}
                  />
                </svg>
                <b>{keywords.length ? result.score : "–"}</b>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <label htmlFor="seo-kw" style={{ fontWeight: 600, display: "block", marginBottom: 4, color: "#1d2327" }}>
                  Focus Keyword
                </label>
                <div className="seo-keywords">
                  {keywords.map((k, i) => (
                    <span key={k} className={`seo-kw${i === 0 ? " primary" : ""}`} title={i === 0 ? "Primary focus keyword (scored)" : "Secondary keyword"}>
                      {k}
                      <button type="button" aria-label={`Remove ${k}`} onClick={() => p.setFocusKeyword(keywords.filter((x) => x !== k).join(", "))}>
                        ×
                      </button>
                    </span>
                  ))}
                  <input
                    id="seo-kw"
                    type="text"
                    value={kwInput}
                    placeholder={keywords.length ? "Add secondary keyword" : "Example: brooder setup"}
                    onChange={(e) => setKwInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === ",") {
                        e.preventDefault();
                        if (kwInput.trim()) addKeyword(kwInput);
                      }
                    }}
                    onBlur={() => kwInput.trim() && addKeyword(kwInput)}
                  />
                </div>
                <p className="wpa-description">
                  Press Enter to add. The first keyword is scored; up to 4 secondary keywords are tracked below.
                </p>
              </div>
            </div>

            {result.secondaryKeywords.length > 0 && (
              <p className="wpa-description">
                {result.secondaryKeywords.map((k) => (
                  <span key={k.keyword} style={{ marginRight: 14 }}>
                    <strong>{k.keyword}</strong>: used {k.count}× {k.inHeading ? "· in a subheading" : ""}
                  </span>
                ))}
              </p>
            )}

            {GROUPS.map((g) => {
              const checks = result.checks.filter((c) => c.group === g);
              const errors = checks.filter((c) => c.status !== "good").length;
              return (
                <details key={g} className="seo-group" open={g === "Basic SEO" || errors > 0}>
                  <summary>
                    {g}
                    <span className={`seo-errors ${errors ? "bad" : "good"}`}>{errors ? `${errors} ${errors === 1 ? "Error" : "Errors"}` : "All Good"}</span>
                  </summary>
                  <ul>
                    {checks.map((c) => (
                      <li key={c.id}>
                        <span className={`seo-dot ${c.status}`} aria-label={c.status}>
                          {c.status === "good" ? "✓" : c.status === "ok" ? "!" : "✕"}
                        </span>
                        <span>{c.message}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              );
            })}
          </>
        ) : (
          <>
            <div className="seo-field">
              <label>Robots Meta</label>
              <label style={{ fontWeight: 400 }}>
                <input type="checkbox" checked={p.noindex} onChange={(e) => p.setNoindex(e.target.checked)} />
                No Index — hide this page from search engines (it stays visible on the site)
              </label>
            </div>
            <div className="seo-field">
              <label htmlFor="seo-canonical">Canonical URL</label>
              <input id="seo-canonical" type="text" className="large-text" value={p.canonicalUrl} placeholder={p.permalink} onChange={(e) => p.setCanonicalUrl(e.target.value)} />
              <p className="wpa-description">Leave empty to use the permalink. Set it when this content is a copy of another page.</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
