"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { sendFile } from "./uploader";

/**
 * Crop, rotate, flip and scale an image in the browser, then save it over the
 * original (it gets a new file name so cached copies refresh).
 */
export function ImageEditor({ id, src, filename, mimeType }: { id: number; src: string; filename: string; mimeType: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0, w: 100, h: 100 });
  const [scale, setScale] = useState(100);
  const [busy, setBusy] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!open || img) return;
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => setImg(i);
    i.src = src;
  }, [open, img, src]);

  // Output size, shown next to the scale control.
  const outSize = (() => {
    if (!img) return "";
    const turned = rotation % 180 !== 0;
    const fullW = turned ? img.naturalHeight : img.naturalWidth;
    const fullH = turned ? img.naturalWidth : img.naturalHeight;
    const k = scale / 100;
    const w = Math.max(1, Math.round(Math.max(1, Math.round((crop.w / 100) * fullW)) * k));
    const h = Math.max(1, Math.round(Math.max(1, Math.round((crop.h / 100) * fullH)) * k));
    return `(${w} × ${h} px)`;
  })();

  // Render the rotated/flipped/cropped result.
  useEffect(() => {
    const c = canvas.current;
    if (!c || !img) return;
    const turned = rotation % 180 !== 0;
    const fullW = turned ? img.naturalHeight : img.naturalWidth;
    const fullH = turned ? img.naturalWidth : img.naturalHeight;
    const tmp = document.createElement("canvas");
    tmp.width = fullW;
    tmp.height = fullH;
    const t = tmp.getContext("2d")!;
    t.translate(fullW / 2, fullH / 2);
    t.rotate((rotation * Math.PI) / 180);
    t.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    t.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    const cx = Math.round((crop.x / 100) * fullW);
    const cy = Math.round((crop.y / 100) * fullH);
    const cw = Math.max(1, Math.round((crop.w / 100) * fullW));
    const ch = Math.max(1, Math.round((crop.h / 100) * fullH));
    const k = scale / 100;
    c.width = Math.max(1, Math.round(cw * k));
    c.height = Math.max(1, Math.round(ch * k));
    c.getContext("2d")!.drawImage(tmp, cx, cy, cw, ch, 0, 0, c.width, c.height);
  }, [img, rotation, flipH, flipV, crop, scale]);

  async function save() {
    const c = canvas.current;
    if (!c) return;
    setBusy("Saving…");
    const type = mimeType === "image/png" ? "image/png" : mimeType === "image/webp" ? "image/webp" : "image/jpeg";
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, type, 0.9));
    if (!blob) return setBusy("Could not export the image.");
    const base = filename.replace(/(-e\d+)?\.[^.]+$/, "");
    const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
    try {
      await sendFile(blob, `${base}-e${Date.now()}.${ext}`, (p) => setBusy(`Saving… ${p}%`), id);
      setBusy("");
      setOpen(false);
      setImg(null);
      router.refresh();
    } catch (e) {
      setBusy((e as Error).message);
    }
  }

  const aspect = (w: number, h: number) => {
    if (!img) return;
    const turned = rotation % 180 !== 0;
    const W = turned ? img.naturalHeight : img.naturalWidth;
    const H = turned ? img.naturalWidth : img.naturalHeight;
    const target = w / h;
    if (W / H > target) {
      const cw = ((H * target) / W) * 100;
      setCrop({ x: (100 - cw) / 2, y: 0, w: cw, h: 100 });
    } else {
      const chh = ((W / target) / H) * 100;
      setCrop({ x: 0, y: (100 - chh) / 2, w: 100, h: chh });
    }
  };

  if (!open) {
    return (
      <button type="button" className="button" onClick={() => setOpen(true)}>
        Edit Image
      </button>
    );
  }
  const num = (k: keyof typeof crop, label: string) => (
    <label style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
      {label}
      <input
        type="number"
        className="small-text"
        min={0}
        max={100}
        value={Math.round(crop[k])}
        onChange={(e) => setCrop({ ...crop, [k]: Math.min(100, Math.max(0, Number(e.target.value))) })}
      />
      %
    </label>
  );
  return (
    <div className="postbox" style={{ marginTop: 12 }}>
      <div className="postbox-header"><h2>Edit Image</h2></div>
      <div className="inside">
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
          <button type="button" className="button" onClick={() => setRotation((r) => (r + 270) % 360)}>⟲ Rotate left</button>
          <button type="button" className="button" onClick={() => setRotation((r) => (r + 90) % 360)}>⟳ Rotate right</button>
          <button type="button" className="button" onClick={() => setFlipH(!flipH)}>⇋ Flip horizontal</button>
          <button type="button" className="button" onClick={() => setFlipV(!flipV)}>⇵ Flip vertical</button>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 10 }}>
          <strong>Crop:</strong>
          {num("x", "Left")}
          {num("y", "Top")}
          {num("w", "Width")}
          {num("h", "Height")}
          <button type="button" className="button button-small" onClick={() => aspect(1, 1)}>1:1</button>
          <button type="button" className="button button-small" onClick={() => aspect(16, 9)}>16:9</button>
          <button type="button" className="button button-small" onClick={() => aspect(4, 3)}>4:3</button>
          <button type="button" className="button button-small" onClick={() => setCrop({ x: 0, y: 0, w: 100, h: 100 })}>Reset</button>
        </div>
        <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
          <strong>Scale:</strong>
          <input type="range" min={10} max={100} value={scale} onChange={(e) => setScale(Number(e.target.value))} />
          {scale}% {outSize}
        </label>
        <div style={{ background: "repeating-conic-gradient(#eee 0 25%, #fff 0 50%) 0 0/16px 16px", padding: 8, textAlign: "center" }}>
          <canvas ref={canvas} style={{ maxWidth: "100%", maxHeight: 420, height: "auto" }} />
        </div>
        <p style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button type="button" className="button-primary" disabled={Boolean(busy) || !img} onClick={save}>Save</button>
          <button type="button" className="button" onClick={() => setOpen(false)}>Cancel</button>
          <span>{busy}</span>
        </p>
      </div>
    </div>
  );
}
