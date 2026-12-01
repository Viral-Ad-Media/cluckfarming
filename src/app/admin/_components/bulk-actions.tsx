"use client";

import { useState } from "react";

/** The "Bulk actions" dropdown; "Edit" reveals category/tag fields like WordPress's bulk edit. */
export function BulkActions({
  options,
  categories,
  tags,
}: {
  options: { value: string; label: string }[];
  categories?: { slug: string; name: string }[];
  tags?: { id: number; name: string }[];
}) {
  const [action, setAction] = useState("");
  return (
    <div className="actions">
      <label className="screen-reader-text" htmlFor="bulk-action-selector" style={{ position: "absolute", left: -9999 }}>
        Select bulk action
      </label>
      <select id="bulk-action-selector" name="action" value={action} onChange={(e) => setAction(e.target.value)}>
        <option value="">Bulk actions</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      {action === "edit" && categories && (
        <>
          <select name="bulk_category" defaultValue="" aria-label="Category">
            <option value="">— Category: no change —</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </select>
          <input type="text" name="bulk_tags" placeholder="Add tags, comma separated" aria-label="Add tags" />
          {tags && tags.length > 0 && (
            <select name="bulk_remove_tag" defaultValue="" aria-label="Remove tag">
              <option value="">— Remove tag: none —</option>
              {tags.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          )}
        </>
      )}
      <button className="button" type="submit">Apply</button>
    </div>
  );
}

/** Header checkbox that toggles every row checkbox in the same form. */
export function CheckAll() {
  return (
    <input
      type="checkbox"
      aria-label="Select all"
      onChange={(e) => {
        const form = e.currentTarget.form;
        form?.querySelectorAll<HTMLInputElement>('input[name="post"], input[name="ids"]').forEach((c) => (c.checked = e.currentTarget.checked));
      }}
    />
  );
}
