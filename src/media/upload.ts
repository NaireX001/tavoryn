import { store, uid, now } from '../data/store';
import { Media } from '../data/types';

/* ------------------------------------------------------------------ *
 * Media library uploads. Big photos are resized and compressed in the
 * browser first (emails load fast, storage stays small). PNG/GIF/SVG/
 * WebP with transparency or animation are kept as they are.
 * Live: file goes to Supabase Storage (public "media" bucket), a row
 * goes to the media table. Demo: kept in this browser as a data link.
 * ------------------------------------------------------------------ */
export const MAX_MB = 10;
const KEEP = ['image/gif', 'image/svg+xml'];

async function prepare(f: File, maxW = 1600): Promise<{ blob: Blob; type: string; w: number; h: number }> {
  if (KEEP.includes(f.type)) {
    const dims = await size(f).catch(() => ({ w: 0, h: 0 }));
    return { blob: f, type: f.type, ...dims };
  }
  const url = URL.createObjectURL(f); const img = new Image(); img.src = url; await img.decode();
  const W = img.naturalWidth, H = img.naturalHeight; const scale = Math.min(1, maxW / W);
  const w = Math.round(W * scale), h = Math.round(H * scale);
  const keepAlpha = f.type === 'image/png' || f.type === 'image/webp';
  if (scale === 1 && f.size < 600_000) { URL.revokeObjectURL(url); return { blob: f, type: f.type, w, h }; }
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!;
  if (!keepAlpha) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); }
  g.drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url);
  const type = keepAlpha ? 'image/png' : 'image/jpeg';
  const blob: Blob = await new Promise(r => c.toBlob(b => r(b!), type, .86));
  return { blob, type, w, h };
}
function size(f: Blob): Promise<{ w: number; h: number }> {
  return new Promise((res, rej) => { const u = URL.createObjectURL(f); const i = new Image(); i.onload = () => { res({ w: i.naturalWidth, h: i.naturalHeight }); URL.revokeObjectURL(u); }; i.onerror = rej; i.src = u; });
}
const blobToDataUrl = (b: Blob) => new Promise<string>(r => { const fr = new FileReader(); fr.onload = () => r(fr.result as string); fr.readAsDataURL(b); });
const slug = (s: string) => s.toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'image';
const EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'image/svg+xml': 'svg' };

export async function uploadImage(f: File, folder = ''): Promise<Media> {
  if (!f.type.startsWith('image/')) throw new Error(`${f.name} isn't an image`);
  if (f.size > MAX_MB * 1048576) throw new Error(`${f.name} is over ${MAX_MB} MB`);
  const { blob, type, w, h } = await prepare(f);
  const id = uid(); const path = `${new Date().toISOString().slice(0, 7)}/${id.slice(0, 8)}-${slug(f.name)}.${EXT[type] || 'jpg'}`;
  const url = store.adapter.upload ? await store.adapter.upload(path, blob, type) : await blobToDataUrl(blob);
  const m: Media = { id, name: f.name.replace(/\.[a-z0-9]+$/i, ''), folder, path, url, mime: type, size: blob.size, width: w, height: h, created_by: store.me?.id || null, created_at: now() };
  await store.insert('media', m);
  return m;
}

export async function deleteMedia(items: Media[]) {
  if (store.adapter.removeFiles) await store.adapter.removeFiles(items.map(m => m.path)).catch(() => { /* file may already be gone */ });
  for (const m of items) await store.remove('media', m.id);
}

export const fmtSize = (n: number) => n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
