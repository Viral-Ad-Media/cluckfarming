"use client";

import { useActionState, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Post } from "@/db/schema";
import { savePost, type SaveState } from "./actions";

const input =
  "w-full rounded-lg border border-black/15 bg-white px-3 py-2 focus:border-brand-green focus:outline-none focus:ring-2 focus:ring-brand-green/30";

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function PostForm({
  post,
  categories,
  justSaved,
}: {
  post?: Post;
  categories: Record<string, string>;
  justSaved?: boolean;
}) {
  const [state, action, pending] = useActionState<SaveState, FormData>(savePost, {
    saved: justSaved,
  });
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(post));
  const [content, setContent] = useState(post?.content ?? "");
  const [preview, setPreview] = useState(false);
  const date = (post?.publishedAt ?? new Date()).toISOString().slice(0, 10);

  return (
    <form action={action} className="grid gap-5 lg:grid-cols-[1fr_280px]">
      <input type="hidden" name="id" value={post?.id ?? ""} />
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Title
          <input
            name="title"
            required
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (!slugTouched) setSlug(slugify(e.target.value));
            }}
            className={`${input} font-serif text-lg`}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Excerpt <span className="font-normal text-muted">Shown on cards and in search results.</span>
          <textarea name="excerpt" rows={2} defaultValue={post?.excerpt} className={input} />
        </label>
        <div className="flex flex-col gap-1 text-sm font-medium">
          <div className="flex items-center justify-between">
            <span>Body (Markdown)</span>
            <button type="button" onClick={() => setPreview(!preview)} className="text-xs text-brand-green underline">
              {preview ? "Edit" : "Preview"}
            </button>
          </div>
          <textarea
            name="content"
            rows={24}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className={`${input} font-mono text-sm ${preview ? "hidden" : ""}`}
          />
          {preview && (
            <div className="prose max-w-none rounded-lg bg-white p-5 ring-1 ring-black/10">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
            </div>
          )}
        </div>
      </div>

      <aside className="flex flex-col gap-4 rounded-xl bg-white p-5 ring-1 ring-black/5 lg:self-start">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Status
          <select name="status" defaultValue={post?.status ?? "draft"} className={input}>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Topic
          <select name="category" defaultValue={post?.category ?? "general"} className={input}>
            {Object.entries(categories).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Publish date
          <input type="date" name="publishedAt" defaultValue={date} className={input} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Slug
          <input
            name="slug"
            required
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value);
            }}
            className={`${input} font-mono text-xs`}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Cover image
          <input name="coverImage" defaultValue={post?.coverImage ?? ""} placeholder="/uploads/2026/09/photo.jpg" className={`${input} text-xs`} />
        </label>
        {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
        {state.saved && !state.error && <p className="text-sm text-brand-green">Saved.</p>}
        <button
          disabled={pending}
          className="rounded-full bg-brand-green px-5 py-2.5 font-semibold text-white hover:bg-brand-green-dark disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save"}
        </button>
      </aside>
    </form>
  );
}
