import React, { useMemo, useRef, useState } from 'react';
import { LuUpload, LuSearch, LuFolder, LuFolderPlus, LuTrash2, LuCopy, LuCheck, LuImages, LuX, LuLink2, LuFolderInput, LuPencil } from 'react-icons/lu';
import { store, useStore, can } from '../data/store';
import { Media as MediaItem } from '../data/types';
import { Modal, Empty, useConfirm, when, profileName } from '../ui/kit';
import { uploadImage, deleteMedia, fmtSize, MAX_MB } from '../media/upload';

/* ======================= shared: upload many with progress ======================= */
function useUploader(folder: string) {
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null);
  const run = async (files: FileList | File[]) => {
    const list = [...files].filter(f => f.type.startsWith('image/')); if (!list.length) return [];
    setBusy({ done: 0, total: list.length }); const out: MediaItem[] = [];
    for (const f of list) {
      try { out.push(await uploadImage(f, folder)); } catch (e: any) { store.toast(e.message, 'err'); }
      setBusy(b => b && { ...b, done: b.done + 1 });
    }
    setBusy(null); if (out.length) store.toast(`${out.length} image${out.length > 1 ? 's' : ''} uploaded`);
    return out;
  };
  return { busy, run };
}

function Library({ picking, onPick }: { picking?: boolean; onPick?: (m: MediaItem) => void }) {
  const s = useStore(); const confirm = useConfirm();
  const [folder, setFolder] = useState<string>('__all'); const [q, setQ] = useState(''); const [sel, setSel] = useState<string[]>([]);
  const [open, setOpen] = useState<MediaItem | null>(null); const [newFolder, setNewFolder] = useState<string | null>(null); const [drag, setDrag] = useState(false);
  const [extraFolders, setExtraFolders] = useState<string[]>([]);
  const upFolder = folder === '__all' ? '' : folder;
  const { busy, run } = useUploader(upFolder);
  const fileRef = useRef<HTMLInputElement>(null);
  const folders = useMemo(() => [...new Set([...s.db.media.map(m => m.folder).filter(Boolean), ...extraFolders])].sort(), [s.db.media, extraFolders]);
  const list = s.db.media.filter(m => (folder === '__all' || m.folder === folder) && (!q || m.name.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const toggle = (id: string) => setSel(x => x.includes(id) ? x.filter(i => i !== id) : [...x, id]);
  const del = async (items: MediaItem[]) => {
    if (!(await confirm({ title: `Delete ${items.length === 1 ? `“${items[0].name}”` : `${items.length} images`}?`, text: 'Emails already sent keep working only while the image exists. Templates using it will show a broken image.', ok: 'Delete', danger: true }))) return;
    await deleteMedia(items); setSel([]); setOpen(null); s.toast('Deleted');
  };
  const move = async (to: string) => { for (const id of sel) await s.update('media', id, { folder: to }); s.toast(`Moved ${sel.length} to ${to || 'All images'}`); setSel([]); };
  const uploaded = async (files: FileList | File[]) => { const out = await run(files); if (picking && out.length === 1 && onPick) onPick(out[0]); };

  return <div className={`media${picking ? ' picking' : ''}`}
    onDragOver={e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setDrag(true); } }}
    onDragLeave={e => { if (e.currentTarget === e.target) setDrag(false); }}
    onDrop={e => { if (e.dataTransfer.files.length) { e.preventDefault(); setDrag(false); uploaded(e.dataTransfer.files); } }}>
    <aside className="media-side">
      <button className={folder === '__all' ? 'on' : ''} onClick={() => setFolder('__all')}><LuImages />All images<span>{s.db.media.length}</span></button>
      <button className={folder === '' ? 'on' : ''} onClick={() => setFolder('')}><LuFolder />Unsorted<span>{s.db.media.filter(m => !m.folder).length}</span></button>
      {folders.map(f => <button key={f} className={folder === f ? 'on' : ''} onClick={() => setFolder(f)}><LuFolder />{f}<span>{s.db.media.filter(m => m.folder === f).length}</span></button>)}
      {newFolder === null ? <button className="faint" onClick={() => setNewFolder('')}><LuFolderPlus />New folder</button>
        : <form onSubmit={e => { e.preventDefault(); const n = newFolder.trim(); if (n) { setExtraFolders(x => [...x, n]); setFolder(n); } setNewFolder(null); }}>
          <input className="input" autoFocus value={newFolder} placeholder="Folder name" onChange={e => setNewFolder(e.target.value)} onBlur={() => setNewFolder(null)} /></form>}
    </aside>
    <section className="media-main">
      <div className="media-bar">
        <div className="search-in"><LuSearch /><input className="input" value={q} onChange={e => setQ(e.target.value)} placeholder="Search images" /></div>
        {sel.length > 0 && !picking ? <div className="row" style={{ gap: 6 }}>
          <span className="muted" style={{ fontSize: 13 }}>{sel.length} selected</span>
          <select className="select" style={{ width: 'auto' }} value="" onChange={e => e.target.value !== '' && move(e.target.value === '__none' ? '' : e.target.value)}>
            <option value="">Move to…</option><option value="__none">Unsorted</option>{folders.map(f => <option key={f} value={f}>{f}</option>)}</select>
          <button className="btn sm" onClick={() => setSel([])}><LuX />Clear</button>
          {can('delete') || sel.every(id => s.db.media.find(m => m.id === id)?.created_by === s.me?.id) ? <button className="btn sm danger" onClick={() => del(s.db.media.filter(m => sel.includes(m.id)))}><LuTrash2 />Delete</button> : null}
        </div> : null}
        <button className="btn primary sp" disabled={!!busy} onClick={() => fileRef.current?.click()}><LuUpload />{busy ? `Uploading ${busy.done + 1} of ${busy.total}…` : 'Upload images'}</button>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={e => { if (e.target.files) uploaded(e.target.files); e.target.value = ''; }} />
      </div>
      {list.length === 0 ? <label className="media-drop">
        <LuUpload /><b>{q ? 'No images match your search' : 'Drop images here, or click to upload'}</b>
        <span>PNG, JPG, GIF, WebP or SVG up to {MAX_MB} MB. Big photos are resized for fast emails.</span>
        <input type="file" accept="image/*" multiple hidden onChange={e => { if (e.target.files) uploaded(e.target.files); e.target.value = ''; }} />
      </label> : <div className="media-grid">
        {list.map(m => <div key={m.id} className={`mtile${sel.includes(m.id) ? ' sel' : ''}`} onClick={() => picking ? onPick?.(m) : setOpen(m)} title={m.name}>
          <div className="mimg"><img src={m.url} alt={m.name} loading="lazy" /></div>
          {!picking && <button className="mchk" onClick={e => { e.stopPropagation(); toggle(m.id); }} aria-label="Select">{sel.includes(m.id) && <LuCheck />}</button>}
          <div className="mcap"><b>{m.name}</b><span>{m.width ? `${m.width}×${m.height} · ` : ''}{fmtSize(m.size)}</span></div>
        </div>)}
      </div>}
      {drag && <div className="media-over"><LuUpload /><b>Drop to upload{upFolder ? ` to ${upFolder}` : ''}</b></div>}
    </section>
    {open && <Details m={open} folders={folders} onClose={() => setOpen(null)} onDelete={() => del([open])} />}
  </div>;
}

function Details({ m, folders, onClose, onDelete }: { m: MediaItem; folders: string[]; onClose: () => void; onDelete: () => void }) {
  const s = useStore(); const cur = s.db.media.find(x => x.id === m.id) || m; const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(cur.url); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { s.toast('Copy failed: select the link and copy it', 'err'); } };
  return <Modal title={cur.name} onClose={onClose} wide footer={<>
    {(can('delete') || cur.created_by === s.me?.id) && <button className="btn danger" style={{ marginRight: 'auto' }} onClick={onDelete}><LuTrash2 />Delete</button>}
    <button className="btn" onClick={copy}>{copied ? <LuCheck /> : <LuCopy />}{copied ? 'Copied' : 'Copy link'}</button><button className="btn primary" onClick={onClose}>Done</button></>}>
    <div className="mdetail">
      <div className="mbig"><img src={cur.url} alt={cur.name} /></div>
      <div className="stack">
        <label className="field"><span><LuPencil /> Name</span><input className="input" value={cur.name} onChange={e => s.updateSoon('media', cur.id, { name: e.target.value })} /></label>
        <label className="field"><span><LuFolderInput /> Folder</span><input className="input" list="media-folders" value={cur.folder} placeholder="Unsorted" onChange={e => s.updateSoon('media', cur.id, { folder: e.target.value.trim() })} />
          <datalist id="media-folders">{folders.map(f => <option key={f} value={f} />)}</datalist></label>
        <label className="field"><span><LuLink2 /> Link</span><input className="input" readOnly value={cur.url.startsWith('data:') ? '(saved in this browser: demo mode)' : cur.url} onFocus={e => e.target.select()} /></label>
        <div className="mkv"><span>Size</span><b>{cur.width ? `${cur.width} × ${cur.height}px · ` : ''}{fmtSize(cur.size)}</b></div>
        <div className="mkv"><span>Type</span><b>{cur.mime.replace('image/', '').toUpperCase()}</b></div>
        <div className="mkv"><span>Uploaded</span><b>{when(cur.created_at)} by {profileName(cur.created_by)}</b></div>
      </div>
    </div>
  </Modal>;
}

/* ======================= page ======================= */
export function MediaPage() {
  return <>
    <div className="ph rise"><div><h2>Media library</h2><p>Upload images once and reuse them in emails, proposals and posts. Every image gets a permanent link that works in Gmail and Outlook.</p></div></div>
    <div className="rise"><Library /></div>
  </>;
}

/* ======================= picker (used by the email designer and elsewhere) ======================= */
export function MediaPicker({ onPick, onClose, title = 'Choose an image' }: { onPick: (url: string, m?: MediaItem) => void; onClose: () => void; title?: string }) {
  const [url, setUrl] = useState('');
  return <Modal title={title} onClose={onClose} wide footer={<form className="row" style={{ width: '100%' }} onSubmit={e => { e.preventDefault(); if (/^https?:\/\//.test(url.trim())) onPick(url.trim()); }}>
    <input className="input" value={url} onChange={e => setUrl(e.target.value)} placeholder="…or paste an image link (https://…)" />
    <button className="btn" disabled={!/^https?:\/\//.test(url.trim())}>Use link</button></form>}>
    <Library picking onPick={m => onPick(m.url, m)} />
  </Modal>;
}
