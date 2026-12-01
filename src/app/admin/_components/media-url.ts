export function mediaUrl(m: { id: number; url: string | null; filename: string }) {
  return m.url ?? `/media/${m.id}/${encodeURIComponent(m.filename)}`;
}

export function fileSize(bytes: number) {
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
