"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { startUpload, uploadChunk } from "../media-actions";

const CHUNK = 3 * 1024 * 1024;

async function imageSize(file: Blob): Promise<{ width?: number; height?: number }> {
  if (!file.type.startsWith("image/")) return {};
  try {
    const bmp = await createImageBitmap(file);
    const out = { width: bmp.width, height: bmp.height };
    bmp.close();
    return out;
  } catch {
    return {};
  }
}

/** Sends a file in chunks. Used by the uploader and by crop/rotate. */
export async function sendFile(file: Blob, filename: string, onProgress: (pct: number) => void, replaceId?: number) {
  const dims = await imageSize(file);
  const started = await startUpload({ filename, mimeType: file.type, size: file.size, replaceId, ...dims });
  if ("error" in started) throw new Error(started.error);
  for (let off = 0; off < file.size; off += CHUNK) {
    const fd = new FormData();
    fd.set("id", String(started.id));
    fd.set("chunk", file.slice(off, off + CHUNK));
    const res = await uploadChunk(fd);
    if ("error" in res) throw new Error(res.error);
    onProgress(Math.min(100, Math.round(((off + CHUNK) / file.size) * 100)));
  }
  return started.id;
}

type Item = { name: string; pct: number; error?: string; id?: number };

export function Uploader() {
  const router = useRouter();
  const [drag, setDrag] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const input = useRef<HTMLInputElement>(null);

  async function upload(files: FileList | File[]) {
    const list = [...files];
    const start = items.length;
    setItems((it) => [...it, ...list.map((f) => ({ name: f.name, pct: 0 }))]);
    for (let i = 0; i < list.length; i++) {
      const idx = start + i;
      try {
        const id = await sendFile(list[i], list[i].name, (pct) =>
          setItems((it) => it.map((x, j) => (j === idx ? { ...x, pct } : x))),
        );
        setItems((it) => it.map((x, j) => (j === idx ? { ...x, pct: 100, id } : x)));
      } catch (e) {
        setItems((it) => it.map((x, j) => (j === idx ? { ...x, error: (e as Error).message } : x)));
      }
    }
    router.refresh();
  }

  return (
    <>
      <div
        className={`uploader${drag ? " drag" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          if (e.dataTransfer.files.length) upload(e.dataTransfer.files);
        }}
      >
        <p>Drop files to upload</p>
        <p style={{ fontSize: 13, color: "#646970" }}>or</p>
        <button type="button" className="button button-large" onClick={() => input.current?.click()}>
          Select Files
        </button>
        <input
          ref={input}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif,application/pdf"
          hidden
          onChange={(e) => e.target.files && upload(e.target.files)}
        />
        <p style={{ fontSize: 13, color: "#646970", marginTop: 16 }}>Maximum upload file size: 50 MB. JPEG, PNG, WebP, GIF, AVIF and PDF.</p>
      </div>
      {items.length > 0 && (
        <table className="widefat striped" style={{ marginTop: 16 }}>
          <tbody>
            {items.map((it, i) => (
              <tr key={i}>
                <td style={{ width: "40%" }}>{it.name}</td>
                <td>
                  {it.error ? (
                    <span style={{ color: "#b32d2e" }}>{it.error}</span>
                  ) : it.id ? (
                    <a href={`/admin/media/${it.id}`}>Edit</a>
                  ) : (
                    <div className="progress"><div style={{ width: `${it.pct}%` }} /></div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
