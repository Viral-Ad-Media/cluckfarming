"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ProductBox } from "@/components/product-box";
import { parseDesign, type AffiliateDesign, type ProductView } from "@/lib/affiliate";
import { saveProduct, type ProductState } from "../product-actions";
import type { MediaItem } from "./post-editor";

const PRESETS: { name: string; design: Partial<AffiliateDesign> }[] = [
  { name: "Farm orange", design: { accent: "#f67b00", background: "#ffffff", border: "#e5e7eb", radius: 14, buttonStyle: "solid", shadow: true } },
  { name: "Meadow green", design: { accent: "#009a4f", background: "#f3faf6", border: "#cde9da", radius: 18, buttonStyle: "solid", shadow: false } },
  { name: "Classic", design: { accent: "#2271b1", background: "#ffffff", border: "#c3c4c7", radius: 4, buttonStyle: "solid", shadow: false } },
  { name: "Minimal", design: { accent: "#1f2a24", background: "#ffffff", border: "#1f2a24", radius: 0, buttonStyle: "outline", shadow: false } },
  { name: "Warm card", design: { accent: "#b45309", background: "#fffbeb", border: "#fde68a", radius: 22, buttonStyle: "solid", shadow: true } },
];

export function ProductForm({ product, media }: { product?: ProductView; media: MediaItem[] }) {
  const [state, action, pending] = useActionState<ProductState, FormData>(saveProduct, {});
  const [p, setP] = useState<ProductView>(
    product ?? {
      id: 0,
      name: "",
      url: "",
      image: "",
      imageAlt: "",
      description: "",
      price: "",
      rating: 45,
      badge: "Top pick",
      buttonText: "Check price",
      pros: "",
      cons: "",
      design: "{}",
    },
  );
  const [design, setDesign] = useState<AffiliateDesign>(parseDesign(product?.design));
  const [picking, setPicking] = useState(false);
  const set = <K extends keyof ProductView>(k: K, v: ProductView[K]) => setP({ ...p, [k]: v });
  const setD = <K extends keyof AffiliateDesign>(k: K, v: AffiliateDesign[K]) => setDesign({ ...design, [k]: v });
  const preview: ProductView = { ...p, name: p.name || "Product name", design: JSON.stringify(design) };

  return (
    <form action={action}>
      <input type="hidden" name="id" value={product?.id ?? ""} />
      <input type="hidden" name="design" value={JSON.stringify(design)} />
      <input type="hidden" name="rating" value={p.rating / 10} />
      {state.error && <div className="notice notice-error"><p>{state.error}</p></div>}
      <div id="poststuff">
        <div style={{ minWidth: 0 }}>
          <div className="postbox">
            <div className="postbox-header"><h2>Product details</h2></div>
            <div className="inside">
              <table className="form-table" style={{ marginTop: 0 }}>
                <tbody>
                  <tr>
                    <th><label htmlFor="name">Product name</label></th>
                    <td><input id="name" name="name" className="large-text" value={p.name} onChange={(e) => set("name", e.target.value)} required /></td>
                  </tr>
                  <tr>
                    <th><label htmlFor="url">Product URL (affiliate link)</label></th>
                    <td>
                      <input id="url" name="url" type="url" className="large-text" value={p.url} onChange={(e) => set("url", e.target.value)} placeholder="https://www.amazon.com/dp/…?tag=yourtag-20" required />
                      <p className="wpa-description">The image, title and button all link here, opened in a new tab with rel=&quot;sponsored nofollow&quot;.</p>
                    </td>
                  </tr>
                  <tr>
                    <th>Product image</th>
                    <td>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <input name="image" className="regular-text" value={p.image} onChange={(e) => set("image", e.target.value)} placeholder="https://… or choose from the library" />
                        <button type="button" className="button" onClick={() => setPicking(!picking)}>{picking ? "Close library" : "Choose from Media Library"}</button>
                      </div>
                      {picking && (
                        <div className="media-picker" style={{ marginTop: 8 }}>
                          {media.map((m) => (
                            <button type="button" key={m.id} className={p.image === m.url ? "selected" : undefined} onClick={() => { setP({ ...p, image: m.url, imageAlt: p.imageAlt || m.alt }); setPicking(false); }}>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={m.url} alt={m.alt} loading="lazy" />
                            </button>
                          ))}
                        </div>
                      )}
                      <p className="wpa-description">Upload product photos under <Link href="/admin/media/new" target="_blank">Media › Add New</Link>, or paste the image URL the store provides.</p>
                    </td>
                  </tr>
                  <tr>
                    <th><label htmlFor="imageAlt">Image alt text</label></th>
                    <td><input id="imageAlt" name="imageAlt" className="large-text" value={p.imageAlt} onChange={(e) => set("imageAlt", e.target.value)} /></td>
                  </tr>
                  <tr>
                    <th><label htmlFor="description">Short description</label></th>
                    <td><textarea id="description" name="description" rows={3} className="large-text" value={p.description} onChange={(e) => set("description", e.target.value)} /></td>
                  </tr>
                  <tr>
                    <th><label htmlFor="price">Price</label></th>
                    <td><input id="price" name="price" className="regular-text" value={p.price} onChange={(e) => set("price", e.target.value)} placeholder="$34.99" /></td>
                  </tr>
                  <tr>
                    <th><label htmlFor="ratingIn">Rating</label></th>
                    <td>
                      <input id="ratingIn" type="range" min={0} max={50} step={5} value={p.rating} onChange={(e) => set("rating", Number(e.target.value))} /> {(p.rating / 10).toFixed(1)} / 5
                      <span className="wpa-description"> (0 hides the stars)</span>
                    </td>
                  </tr>
                  <tr>
                    <th><label htmlFor="badge">Badge</label></th>
                    <td><input id="badge" name="badge" className="regular-text" value={p.badge} onChange={(e) => set("badge", e.target.value)} placeholder="Best value" /></td>
                  </tr>
                  <tr>
                    <th><label htmlFor="buttonText">Button text</label></th>
                    <td><input id="buttonText" name="buttonText" className="regular-text" value={p.buttonText} onChange={(e) => set("buttonText", e.target.value)} /></td>
                  </tr>
                  <tr>
                    <th><label htmlFor="pros">Pros</label></th>
                    <td><textarea id="pros" name="pros" rows={4} className="large-text" value={p.pros} onChange={(e) => set("pros", e.target.value)} placeholder="One per line" /></td>
                  </tr>
                  <tr>
                    <th><label htmlFor="cons">Cons</label></th>
                    <td><textarea id="cons" name="cons" rows={3} className="large-text" value={p.cons} onChange={(e) => set("cons", e.target.value)} placeholder="One per line" /></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="postbox">
            <div className="postbox-header"><h2>Live preview</h2></div>
            <div className="inside" style={{ background: "#fbf8f2", paddingTop: 1 }}>
              <ProductBox product={preview} />
            </div>
          </div>
        </div>

        <div>
          <div className="postbox">
            <div className="postbox-header"><h2>Publish</h2></div>
            <div id="major-publishing-actions">
              <Link href="/admin/products">All products</Link>
              <button className="button-primary button-large" disabled={pending}>{pending ? "Saving…" : product ? "Update" : "Publish"}</button>
            </div>
          </div>
          <div className="postbox">
            <div className="postbox-header"><h2>Design</h2></div>
            <div className="inside" style={{ display: "grid", gap: 10 }}>
              <div>
                <strong>Presets</strong>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 4 }}>
                  {PRESETS.map((pr) => (
                    <button type="button" key={pr.name} className="button button-small" onClick={() => setDesign({ ...design, ...pr.design })}>
                      <span style={{ width: 10, height: 10, borderRadius: 5, background: pr.design.accent, display: "inline-block" }} /> {pr.name}
                    </button>
                  ))}
                </div>
              </div>
              <label>Layout<br />
                <select value={design.layout} onChange={(e) => setD("layout", e.target.value as AffiliateDesign["layout"])}>
                  <option value="horizontal">Horizontal card</option>
                  <option value="vertical">Vertical card</option>
                  <option value="compact">Compact row</option>
                </select>
              </label>
              <label>Image size<br />
                <select value={design.imageSize} onChange={(e) => setD("imageSize", e.target.value as AffiliateDesign["imageSize"])}>
                  <option value="small">Small</option>
                  <option value="medium">Medium</option>
                  <option value="large">Large</option>
                </select>
              </label>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <label>Accent<br /><input type="color" value={design.accent} onChange={(e) => setD("accent", e.target.value)} /></label>
                <label>Background<br /><input type="color" value={design.background} onChange={(e) => setD("background", e.target.value)} /></label>
                <label>Border<br /><input type="color" value={design.border} onChange={(e) => setD("border", e.target.value)} /></label>
              </div>
              <label>Corner radius: {design.radius}px<br />
                <input type="range" min={0} max={32} value={design.radius} onChange={(e) => setD("radius", Number(e.target.value))} />
              </label>
              <label>Button style<br />
                <select value={design.buttonStyle} onChange={(e) => setD("buttonStyle", e.target.value as AffiliateDesign["buttonStyle"])}>
                  <option value="solid">Filled</option>
                  <option value="outline">Outline</option>
                </select>
              </label>
              {(
                [
                  ["showBadge", "Show badge"],
                  ["showRating", "Show star rating"],
                  ["showPrice", "Show price"],
                  ["showProsCons", "Show pros & cons"],
                  ["shadow", "Drop shadow"],
                ] as const
              ).map(([k, label]) => (
                <label key={k}>
                  <input type="checkbox" checked={design[k]} onChange={(e) => setD(k, e.target.checked)} /> {label}
                </label>
              ))}
            </div>
          </div>
          {product && (
            <div className="postbox">
              <div className="postbox-header"><h2>Use in a post</h2></div>
              <div className="inside">
                <p>Click <strong>product</strong> in the editor toolbar, or paste:</p>
                <code>::product{`{id=${product.id}}`}</code>
                <p className="wpa-description">Add <code>layout=vertical</code> or <code>layout=compact</code> to override the layout in one post.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </form>
  );
}
