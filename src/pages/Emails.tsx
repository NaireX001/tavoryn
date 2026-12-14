import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  LuPlus, LuArrowLeft, LuMonitor, LuSmartphone, LuEye, LuSave, LuSend, LuCopy, LuTrash2, LuUpload, LuSparkles, LuMail, LuScissors, LuX, LuBraces,
  LuUndo2, LuRedo2, LuGripVertical, LuArrowUp, LuArrowDown, LuBold, LuItalic, LuUnderline, LuStrikethrough, LuLink, LuUnlink, LuList, LuListOrdered,
  LuAlignLeft, LuAlignCenter, LuAlignRight, LuBaseline, LuHighlighter, LuRemoveFormatting, LuHeading, LuType, LuMousePointerClick, LuImage, LuBadge,
  LuMinus, LuMoveVertical, LuShare2, LuVideo, LuListChecks, LuCode, LuFileText, LuLayoutTemplate, LuSlidersHorizontal, LuImages, LuChevronRight, LuEyeOff, LuPlay, LuSettings2, LuPencil,
} from 'react-icons/lu';
import { store, useStore, uid, now, can } from '../data/store';
import { EmailBlock, EmailDesign, EmailRow, EmailTemplate } from '../data/types';
import { Modal, Empty, Menu, useConfirm, when, fullName } from '../ui/kit';
import { go } from '../ui/route';
import { renderEmail, sampleCtx, MERGE_TAGS, FONT_LABELS, fill, elementHtml, textCss, colWidths, rowCss, SOCIAL_LABEL, ICON_BASE } from '../email/render';
import { normalize, el as newEl, row as newRow, ELEMENT_LABELS, ELEMENT_ORDER, LAYOUTS, SOCIAL_NETS, cloneRow, cloneEl, upgradeElement } from '../email/model';
import { STARTERS } from '../email/starters';
import { mergeCtx } from '../automation/engine';
import { MediaPicker } from './Media';
import { uploadImage } from '../media/upload';

const ICONS: Record<string, React.ReactNode> = {
  heading: <LuHeading />, text: <LuType />, button: <LuMousePointerClick />, image: <LuImage />, logo: <LuBadge />, divider: <LuMinus />, spacer: <LuMoveVertical />,
  social: <LuShare2 />, video: <LuVideo />, list: <LuListChecks />, html: <LuCode />, footer: <LuFileText />,
};
type D = EmailDesign & { rows: EmailRow[] };
type Sel = { kind: 'el' | 'row'; id: string } | null;
const RICH = ['heading', 'text', 'footer'];

/* ======================= template library ======================= */
export function Emails({ id }: { id?: string }) {
  if (id) return <Builder key={id} id={id} />;
  return <TemplateList />;
}

function Thumb({ t }: { t: EmailTemplate }) {
  const html = useMemo(() => renderEmail(t.design, sampleCtx(), { subject: t.subject }), [t.design, t.subject]);
  return <div className="thumb"><iframe title={t.name} srcDoc={html} tabIndex={-1} loading="lazy" sandbox="" /></div>;
}

function TemplateList() {
  const s = useStore(); const confirm = useConfirm(); const [picking, setPicking] = useState(false); const [cat, setCat] = useState('');
  const list = [...s.db.email_templates].filter(t => !cat || t.category === cat).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  const cats = [...new Set(s.db.email_templates.map(t => t.category))];
  const create = async (st: typeof STARTERS[number]) => {
    const t: EmailTemplate = { id: uid(), name: st.name === 'Blank' ? 'Untitled email' : st.name, subject: st.subject, preheader: st.preheader, design: st.design(), category: st.category, created_by: s.me?.id || null, created_at: now(), updated_at: now() };
    await s.insert('email_templates', t); go(`/emails/${t.id}`);
  };
  const dup = async (t: EmailTemplate) => { const c = { ...structuredClone(t), id: uid(), name: t.name + ' (copy)', created_at: now(), updated_at: now() }; await s.insert('email_templates', c); s.toast('Template duplicated'); };
  const del = async (t: EmailTemplate) => {
    const used = s.db.automations.filter(a => JSON.stringify(a.steps).includes(t.id)).length;
    if (await confirm({ title: `Delete “${t.name}”?`, text: used ? `It's used in ${used} automation${used > 1 ? 's' : ''}; those steps will stop sending.` : 'This cannot be undone.', ok: 'Delete', danger: true })) s.remove('email_templates', t.id);
  };
  return <>
    <div className="ph rise">
      <div><h2>Email templates</h2><p>Drag-and-drop emails with live name fields and buttons. Use them in automations, bookings and one-off sends.</p></div>
      <div className="actions"><a className="btn" href="#/media"><LuImages />Media library</a><button className="btn primary" onClick={() => setPicking(true)}><LuPlus />New template</button></div>
    </div>
    {cats.length > 1 && <div className="filters rise"><div className="seg"><button className={!cat ? 'on' : ''} onClick={() => setCat('')}>All</button>{cats.map(c => <button key={c} className={cat === c ? 'on' : ''} onClick={() => setCat(c)}>{c}</button>)}</div></div>}
    {list.length === 0 ? <Empty icon={<LuMail />} title="No templates yet" action={<button className="btn primary" onClick={() => setPicking(true)}><LuPlus />New template</button>} /> :
      <div className="tpl-grid rise">{list.map(t => <div key={t.id} className="tpl" onClick={() => go(`/emails/${t.id}`)}>
        <Thumb t={t} />
        <div className="tpl-b"><div style={{ minWidth: 0 }}><b>{t.name}</b><span className="muted">{t.subject || 'No subject'}</span><span className="faint" style={{ fontSize: 11.5 }}>{t.category} · edited {when(t.updated_at)}</span></div>
          <div onClick={e => e.stopPropagation()}><Menu button={o => <button className="btn ghost sm icon" onClick={o} aria-label="More">⋯</button>}>{close => <>
            <button onClick={() => { close(); go(`/emails/${t.id}`); }}>Edit</button><button onClick={() => { close(); dup(t); }}><LuCopy />Duplicate</button>
            {can('delete') && <button onClick={() => { close(); del(t); }} style={{ color: 'var(--bad)' }}><LuTrash2 />Delete</button>}</>}</Menu></div></div>
      </div>)}</div>}
    {picking && <Modal title="Start from a template" onClose={() => setPicking(false)} wide>
      <div className="starter-grid">{STARTERS.map(st => <button key={st.name} className="starter" onClick={() => { setPicking(false); create(st); }}>
        <div className="thumb small"><iframe title={st.name} srcDoc={renderEmail(st.design(), sampleCtx(), {})} tabIndex={-1} sandbox="" /></div>
        <b>{st.name}</b><span className="faint">{st.category}</span></button>)}</div>
    </Modal>}
  </>;
}

/* ======================= design operations (pure) ======================= */
function findEl(rows: EmailRow[], id: string) {
  for (let ri = 0; ri < rows.length; ri++) for (let ci = 0; ci < rows[ri].cells.length; ci++) {
    const ei = rows[ri].cells[ci].findIndex(e => e.id === id); if (ei >= 0) return { ri, ci, ei, el: rows[ri].cells[ci][ei], row: rows[ri] };
  }
  return null;
}
const mapRow = (rows: EmailRow[], rid: string, f: (r: EmailRow) => EmailRow) => rows.map(r => r.id === rid ? f(r) : r);
const setCells = (r: EmailRow, ci: number, f: (c: EmailBlock[]) => EmailBlock[]) => ({ ...r, cells: r.cells.map((c, i) => i === ci ? f(c) : c) });
function removeEl(rows: EmailRow[], id: string) { const f = findEl(rows, id); if (!f) return rows; return mapRow(rows, f.row.id, r => setCells(r, f.ci, c => c.filter(e => e.id !== id))); }
function insertEl(rows: EmailRow[], rid: string, ci: number, idx: number, e: EmailBlock) { return mapRow(rows, rid, r => setCells(r, ci, c => { const l = [...c]; l.splice(idx, 0, e); return l; })); }
function changeLayout(r: EmailRow, cols: number[]): EmailRow {
  const cells = cols.map((_, i) => r.cells[i] ? [...r.cells[i]] : []);
  if (r.cells.length > cols.length) cells[cols.length - 1].push(...r.cells.slice(cols.length).flat());
  return { ...r, cols, cells };
}

/* drag payload: dataTransfer can't be read during dragover, so keep it here */
let DRAG: { kind: 'new-el'; type: string } | { kind: 'move-el'; id: string } | { kind: 'new-row'; cols: number[] } | { kind: 'move-row'; id: string } | null = null;
type Drop = { kind: 'cell'; rid: string; ci: number; idx: number } | { kind: 'row'; idx: number } | null;

/* undo / redo */
function useHistory(initial: D) {
  const [st, setSt] = useState({ past: [] as D[], cur: initial, future: [] as D[] });
  const last = useRef<{ key: string; t: number }>({ key: '', t: 0 });
  const commit = useCallback((next: D | ((d: D) => D), key = '') => setSt(h => {
    const n = typeof next === 'function' ? next(h.cur) : next; if (n === h.cur) return h;
    const coalesce = key && key === last.current.key && Date.now() - last.current.t < 900;
    last.current = { key, t: Date.now() };
    return { past: coalesce ? h.past : [...h.past.slice(-80), h.cur], cur: n, future: [] };
  }), []);
  const undo = useCallback(() => setSt(h => h.past.length ? { past: h.past.slice(0, -1), cur: h.past[h.past.length - 1], future: [h.cur, ...h.future] } : h), []);
  const redo = useCallback(() => setSt(h => h.future.length ? { past: [...h.past, h.cur], cur: h.future[0], future: h.future.slice(1) } : h), []);
  return { d: st.cur, commit, undo, redo, canUndo: st.past.length > 0, canRedo: st.future.length > 0, reset: (d: D) => setSt({ past: [], cur: d, future: [] }) };
}

const cssObj = (css: string): React.CSSProperties => Object.fromEntries(css.split(';').filter(x => x.includes(':')).map(x => { const i = x.indexOf(':'); return [x.slice(0, i).trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase()), x.slice(i + 1).trim()]; }));

/* ======================= builder ======================= */
function Builder({ id }: { id: string }) {
  const s = useStore(); const orig = s.db.email_templates.find(t => t.id === id); const confirm = useConfirm();
  const [meta, setMeta] = useState(() => orig ? { name: orig.name, subject: orig.subject, preheader: orig.preheader, category: orig.category } : null);
  const H = useHistory(orig ? normalize(structuredClone(orig.design)) : normalize({ bg: '#efe9df', content_bg: '#fff', width: 600, font: 'modern', text: '#1b1712', accent: '#ec7a22', blocks: [] }));
  const d = H.d;
  const [savedRef, setSavedRef] = useState<{ d: D; meta: any }>(() => ({ d: H.d, meta }));
  const dirty = d !== savedRef.d || JSON.stringify(meta) !== JSON.stringify(savedRef.meta);
  const [sel, setSel] = useState<Sel>(null); const [left, setLeft] = useState<'elements' | 'layouts'>('elements');
  const [mode, setMode] = useState<'desktop' | 'mobile'>('desktop');
  const [modal, setModal] = useState<null | 'import' | 'ai'>(null);
  const [view, setView] = useState<'edit' | 'preview'>('edit');
  const [pcid, setPcid] = useState('');
  const [picker, setPicker] = useState<null | ((url: string) => void)>(null);
  const [drop, setDrop] = useState<Drop>(null); const [dragging, setDragging] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [rightOpen, setRightOpen] = useState(false);

  const setRows = (f: (rows: EmailRow[]) => EmailRow[], key = '') => H.commit(x => ({ ...x, rows: f(x.rows) }), key);
  const setDesign = (p: Partial<D>, key = '') => H.commit(x => ({ ...x, ...p }), key);
  const updEl = (eid: string, p: Record<string, any>, key = '') => setRows(rows => { const f = findEl(rows, eid); if (!f) return rows; return mapRow(rows, f.row.id, r => setCells(r, f.ci, c => c.map(e => e.id === eid ? { ...e, props: { ...e.props, ...p } } : e))); }, key || (Object.keys(p).length === 1 ? eid + Object.keys(p)[0] : ''));
  const updRow = (rid: string, p: Partial<EmailRow>, key = '') => setRows(rows => mapRow(rows, rid, r => ({ ...r, ...p })), key);
  const selected = sel?.kind === 'el' ? findEl(d.rows, sel.id) : null;
  const selRow = sel?.kind === 'row' ? d.rows.find(r => r.id === sel.id) : selected?.row;

  const addElement = (type: string, at?: { rid: string; ci: number; idx: number }, props: Record<string, any> = {}) => {
    const e = newEl(type, props);
    if (type === 'social') e.props.items = [{ net: 'website', url: 'https://tavoryn.com' }, { net: 'instagram', url: '' }, { net: 'linkedin', url: '' }, { net: 'facebook', url: '' }];
    let target = at;
    if (!target && selected) target = { rid: selected.row.id, ci: selected.ci, idx: selected.ei + 1 };
    if (!target) {
      const footerAt = d.rows.findIndex(r => r.cells.flat().some(x => x.type === 'footer'));
      const idx = (sel?.kind === 'row' ? d.rows.findIndex(r => r.id === sel.id) + 1 : 0) || (footerAt > 0 ? footerAt - (d.rows[footerAt - 1]?.cells.flat().some(x => x.type === 'social' || x.type === 'divider') ? 2 : 0) : d.rows.length);
      const r = newRow([[e]], { px: 32 }); setRows(rows => { const l = [...rows]; l.splice(Math.max(0, idx), 0, r); return l; });
    } else setRows(rows => insertEl(rows, target!.rid, target!.ci, target!.idx, e));
    setSel({ kind: 'el', id: e.id });
    requestAnimationFrame(() => document.querySelector(`[data-el="${e.id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  };
  const addRow = (cols: number[], idx?: number) => {
    const r = newRow(cols.map(() => []), { cols, px: cols.length > 1 ? 24 : 32 });
    const at = idx ?? (selRow ? d.rows.findIndex(x => x.id === selRow.id) + 1 : d.rows.length);
    setRows(rows => { const l = [...rows]; l.splice(at, 0, r); return l; }); setSel({ kind: 'row', id: r.id });
  };
  const dupSel = (t: Sel = sel) => {
    const f = t?.kind === 'el' ? findEl(d.rows, t.id) : null;
    if (t?.kind === 'el' && f) { const c = cloneEl(f.el); setRows(rows => insertEl(rows, f.row.id, f.ci, f.ei + 1, c)); setSel({ kind: 'el', id: c.id }); }
    if (t?.kind === 'row') { const i = d.rows.findIndex(r => r.id === t.id); if (i < 0) return; const c = cloneRow(d.rows[i]); setRows(rows => { const l = [...rows]; l.splice(i + 1, 0, c); return l; }); setSel({ kind: 'row', id: c.id }); }
  };
  const delSel = (t: Sel = sel) => {
    if (t?.kind === 'el') { const f = findEl(d.rows, t.id); setRows(rows => removeEl(rows, t.id)); setSel(f ? { kind: 'row', id: f.row.id } : null); }
    if (t?.kind === 'row') { const rid = t.id; setRows(rows => rows.filter(r => r.id !== rid)); setSel(null); }
  };
  const moveRow = (rid: string, dir: number) => setRows(rows => { const i = rows.findIndex(r => r.id === rid), j = i + dir; if (j < 0 || j >= rows.length) return rows; const l = [...rows]; [l[i], l[j]] = [l[j], l[i]]; return l; });
  const moveEl = (eid: string, dir: number) => setRows(rows => {
    const f = findEl(rows, eid); if (!f) return rows; const j = f.ei + dir;
    if (j >= 0 && j < f.row.cells[f.ci].length) return mapRow(rows, f.row.id, r => setCells(r, f.ci, c => { const l = [...c]; [l[f.ei], l[j]] = [l[j], l[f.ei]]; return l; }));
    const ri = f.ri + dir; if (ri < 0 || ri >= rows.length) return rows;
    const tr = rows[ri]; const ci = Math.min(f.ci, tr.cells.length - 1);
    return insertEl(removeEl(rows, eid), tr.id, ci, dir < 0 ? tr.cells[ci].length : 0, f.el);
  });

  /* left "Media library": replace the selected picture, or add the chosen one as a new image */
  const openLibrary = () => setPicker(() => (url: string) => {
    const t = selected?.el;
    if (t && (t.type === 'image' || t.type === 'video' || t.type === 'logo')) updEl(t.id, { src: url });
    else addElement('image', undefined, { src: url });
  });
  const save = async () => {
    if (!meta) return;
    const design: EmailDesign = { ...d, blocks: [] };
    await s.update('email_templates', id, { name: meta.name, subject: meta.subject, preheader: meta.preheader, category: meta.category, design, updated_at: now() });
    setSavedRef({ d, meta }); s.toast('Template saved');
  };
  const leave = async () => { if (!dirty || await confirm({ title: 'Leave without saving?', text: 'Your latest changes to this email will be lost.', ok: 'Leave', danger: true })) go('/emails'); };

  /* keyboard shortcuts */
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest?.('input,textarea,select,[contenteditable="true"]');
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); save(); return; }
      if (typing) return;
      if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? H.redo() : H.undo(); }
      else if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); H.redo(); }
      else if (mod && e.key.toLowerCase() === 'd' && sel) { e.preventDefault(); dupSel(); }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); delSel(); }
      else if (e.key === 'Escape') setSel(null);
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });
  useEffect(() => { const b = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } }; addEventListener('beforeunload', b); return () => removeEventListener('beforeunload', b); }, [dirty]);
  useEffect(() => { if (sel) setRightOpen(true); }, [sel?.id]);

  /* drop handling */
  const finishDrop = (target: Drop) => {
    const p = DRAG; DRAG = null; setDrop(null); setDragging(false); if (!p || !target) return;
    if (target.kind === 'cell') {
      if (p.kind === 'new-el') addElement(p.type, target);
      else if (p.kind === 'move-el') setRows(rows => {
        const f = findEl(rows, p.id); if (!f) return rows; let idx = target.idx;
        if (f.row.id === target.rid && f.ci === target.ci && f.ei < idx) idx--;
        return insertEl(removeEl(rows, p.id), target.rid, target.ci, idx, f.el);
      });
    } else {
      if (p.kind === 'new-row') addRow(p.cols, target.idx);
      else if (p.kind === 'move-row') setRows(rows => { const i = rows.findIndex(r => r.id === p.id); if (i < 0) return rows; const l = [...rows]; const [m] = l.splice(i, 1); l.splice(target.idx > i ? target.idx - 1 : target.idx, 0, m); return l; });
      else if (p.kind === 'new-el') { const e = newEl(p.type); const r = newRow([[e]], { px: 32 }); setRows(rows => { const l = [...rows]; l.splice(target.idx, 0, r); return l; }); setSel({ kind: 'el', id: e.id }); }
      else if (p.kind === 'move-el') setRows(rows => { const f = findEl(rows, p.id); if (!f) return rows; const r = newRow([[f.el]], { px: 32 }); const l = removeEl(rows, p.id); const at = Math.min(target.idx, l.length); l.splice(at, 0, r); return l; });
    }
  };

  if (!orig || !meta) return <Empty icon={<LuMail />} title="Template not found" action={<a className="btn" href="#/emails">Back to templates</a>} />;
  const W = mode === 'mobile' ? 375 : d.width;
  const shown: D = mode === 'mobile' ? { ...d, width: 375, rows: d.rows.map(r => ({ ...r, px: Math.min(r.px ?? 24, 16) })) } : d;

  return <div className="ed">
    <div className="ed-top">
      <div className="ed-top-l">
        <button className="btn ghost sm" onClick={leave} title="Back to templates"><LuArrowLeft /><span className="hide-s">Exit</span></button>
        <span className="ed-div" />
        <input className="inline ed-name" value={meta.name} onChange={e => setMeta({ ...meta, name: e.target.value })} aria-label="Template name" />
        {dirty && <span className="ed-unsaved" title="Unsaved changes">Unsaved</span>}
      </div>
      <div className="seg ed-view"><button className={view === 'edit' ? 'on' : ''} onClick={() => setView('edit')}><LuPencil />Edit</button><button className={view === 'preview' ? 'on' : ''} onClick={() => { setView('preview'); setSel(null); }}><LuEye />Preview</button></div>
      <div className="row ed-top-r">
        {view === 'edit' && <div className="seg"><button disabled={!H.canUndo} onClick={H.undo} title="Undo (Ctrl+Z)" aria-label="Undo"><LuUndo2 /></button><button disabled={!H.canRedo} onClick={H.redo} title="Redo (Ctrl+Shift+Z)" aria-label="Redo"><LuRedo2 /></button></div>}
        <div className="seg"><button className={mode === 'desktop' ? 'on' : ''} onClick={() => setMode('desktop')} title="Desktop" aria-label="Desktop view"><LuMonitor /></button><button className={mode === 'mobile' ? 'on' : ''} onClick={() => setMode('mobile')} title="Phone" aria-label="Phone view"><LuSmartphone /></button></div>
        <button className="btn" onClick={() => sendTest({ ...orig, ...meta, design: d }, pcid)} title="Send a test to your own inbox"><LuSend /><span className="hide-s">Send test</span></button>
        <button className="btn primary" onClick={save} disabled={!dirty}><LuSave />{dirty ? 'Save' : 'Saved'}</button>
      </div>
    </div>
    {view === 'preview' ? <PreviewPane t={{ ...orig, ...meta, design: d }} mode={mode} cid={pcid} setCid={setPcid} /> :

    <div className="ed-body">
      {/* ---------- left: add things ---------- */}
      <aside className="ed-left">
        <div className="seg ed-tabs"><button className={left === 'elements' ? 'on' : ''} onClick={() => setLeft('elements')}>Elements</button><button className={left === 'layouts' ? 'on' : ''} onClick={() => setLeft('layouts')}>Layouts</button></div>
        {left === 'elements' ? <>
          <div className="ed-pal">{ELEMENT_ORDER.map(k => <button key={k} draggable
            onDragStart={e => { DRAG = { kind: 'new-el', type: k }; e.dataTransfer.setData('text/plain', k); e.dataTransfer.effectAllowed = 'copy'; setDragging(true); }}
            onDragEnd={() => { DRAG = null; setDrop(null); setDragging(false); }}
            onClick={() => addElement(k)}>{ICONS[k]}<span>{ELEMENT_LABELS[k]}</span></button>)}</div>
          <p className="ed-hint">Drag onto the email, or click to add below the selected item.</p>
        </> : <>
          <div className="ed-lay">{LAYOUTS.map(l => <button key={l.label} draggable title={l.label}
            onDragStart={e => { DRAG = { kind: 'new-row', cols: l.cols }; e.dataTransfer.setData('text/plain', l.label); setDragging(true); }}
            onDragEnd={() => { DRAG = null; setDrop(null); setDragging(false); }}
            onClick={() => addRow(l.cols)}>
            <div className="lay-prev">{l.cols.map((c, i) => <i key={i} style={{ flex: c }} />)}</div><span>{l.label}</span></button>)}</div>
          <p className="ed-hint">A layout is an empty row with columns. Drop elements into each column.</p>
        </>}
        <div className="ed-tools">
          <button className="btn" onClick={openLibrary}><LuImages />Media library</button>
          <button className="btn" onClick={() => setModal('import')}><LuUpload />Upload a design</button>
          <button className="btn" onClick={() => setModal('ai')}><LuSparkles />Write with AI</button>
        </div>
      </aside>

      {/* ---------- centre: the email ---------- */}
      <section className="ed-centre">
        <div className="ed-meta">
          <label><span>Subject</span><MergeInput value={meta.subject} onChange={v => setMeta({ ...meta, subject: v })} placeholder="e.g. Thanks for reaching out, {{contact.first_name|there}}" /></label>
          <label><span>Preview text</span><MergeInput value={meta.preheader} onChange={v => setMeta({ ...meta, preheader: v })} placeholder="Shown after the subject in the inbox" /></label>
        </div>
        <Canvas d={shown} W={W} mobile={mode === 'mobile'} sel={sel} setSel={setSel} drop={drop} setDrop={setDrop} dragging={dragging} setDragging={setDragging} finishDrop={finishDrop}
          editing={editing} setEditing={setEditing} updEl={updEl} moveRow={moveRow} moveEl={moveEl} dupSel={dupSel} delSel={delSel} addRow={addRow} addElement={addElement} />
      </section>

      {/* ---------- right: settings for what's selected ---------- */}
      <aside className={`ed-right${rightOpen ? ' open' : ''}`}>
        <div className="ed-crumbs">
          <button className={!sel ? 'on' : ''} onClick={() => setSel(null)}>Email</button>
          {selRow && <><LuChevronRight /><button className={sel?.kind === 'row' ? 'on' : ''} onClick={() => setSel({ kind: 'row', id: selRow.id })}>Row {d.rows.indexOf(selRow) + 1}</button></>}
          {selected && <><LuChevronRight /><button className="on">{ELEMENT_LABELS[selected.el.type]}</button></>}
          <button className="ed-close" onClick={() => setRightOpen(false)} aria-label="Close settings"><LuX /></button>
        </div>
        {selected ? <ElementPanel e={selected.el} d={d} set={(p, key) => updEl(selected.el.id, p, key)} pick={setPicker} onDup={() => dupSel()} onDel={() => delSel()} />
          : sel?.kind === 'row' && selRow ? <RowPanel r={selRow} set={(p, key) => updRow(selRow.id, p, key)} pick={setPicker} onDup={() => dupSel()} onDel={() => delSel()} />
            : <EmailPanel d={d} set={setDesign} meta={meta} setMeta={setMeta} />}
      </aside>
      {!rightOpen && <button className="ed-open-right btn" onClick={() => setRightOpen(true)}><LuSlidersHorizontal />Settings</button>}
    </div>}

    {modal === 'import' && <ImportDesign onClose={() => setModal(null)} onDone={(rows, replace) => { setRows(r => replace ? rows : [...r, ...rows]); setModal(null); }} />}
    {modal === 'ai' && <AiModal onClose={() => setModal(null)} onDone={r => { H.commit(x => ({ ...x, rows: r.rows })); setMeta({ ...meta, subject: r.subject || meta.subject, preheader: r.preheader || meta.preheader }); setModal(null); }} />}
    {picker && <MediaPicker onClose={() => setPicker(null)} onPick={url => { picker(url); setPicker(null); }} />}
  </div>;
}

/* ======================= canvas ======================= */
type CanvasProps = {
  d: D; W: number; mobile: boolean; sel: Sel; setSel: (s: Sel) => void; drop: Drop; setDrop: (d: Drop) => void; dragging: boolean; setDragging: (b: boolean) => void;
  finishDrop: (d: Drop) => void; editing: string | null; setEditing: (id: string | null) => void; updEl: (id: string, p: Record<string, any>, key?: string) => void;
  moveRow: (id: string, dir: number) => void; moveEl: (id: string, dir: number) => void; dupSel: (t?: Sel) => void; delSel: (t?: Sel) => void;
  addRow: (cols: number[], idx?: number) => void; addElement: (type: string, at?: { rid: string; ci: number; idx: number }, props?: Record<string, any>) => void;
};
function Canvas(P: CanvasProps) {
  const { d, W, mobile, sel, setSel, drop, setDrop } = P;
  const wrap = useRef<HTMLDivElement>(null); const paper = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const ctx = useMemo(() => ({ ...sampleCtx(), __edit: '1' }), []);
  useLayoutEffect(() => {
    const el = wrap.current; if (!el) return;
    const fit = () => setZoom(Math.min(1, (el.clientWidth - (el.clientWidth < 700 ? 24 : 110)) / W));
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect();
  }, [W]);
  const [addAt, setAddAt] = useState<number | null>(null);

  const rowIndexAt = (y: number) => {
    const rows = [...(paper.current?.querySelectorAll(':scope > .ed-row') || [])] as HTMLElement[];
    for (let i = 0; i < rows.length; i++) { const r = rows[i].getBoundingClientRect(); if (y < r.top + r.height / 2) return i; }
    return rows.length;
  };
  const onPaperOver = (e: React.DragEvent) => {
    if (!DRAG) return; e.preventDefault();
    const inCell = (e.target as HTMLElement).closest('.ed-col');
    if (inCell && (DRAG.kind === 'new-el' || DRAG.kind === 'move-el')) return;
    const idx = rowIndexAt(e.clientY); if (drop?.kind !== 'row' || drop.idx !== idx) setDrop({ kind: 'row', idx });
  };
  const onCellOver = (e: React.DragEvent, rid: string, ci: number) => {
    if (!DRAG || (DRAG.kind !== 'new-el' && DRAG.kind !== 'move-el')) return; e.preventDefault(); e.stopPropagation();
    const kids = [...(e.currentTarget.querySelectorAll(':scope > .ed-el') as any)] as HTMLElement[];
    let idx = kids.length; for (let i = 0; i < kids.length; i++) { const r = kids[i].getBoundingClientRect(); if (e.clientY < r.top + r.height / 2) { idx = i; break; } }
    if (drop?.kind !== 'cell' || drop.rid !== rid || drop.ci !== ci || drop.idx !== idx) setDrop({ kind: 'cell', rid, ci, idx });
  };

  return <div className="ed-canvas" ref={wrap} style={{ background: d.bg }} onMouseDown={e => { if (e.target === e.currentTarget) setSel(null); }}
    onClickCapture={e => { if ((e.target as HTMLElement).closest('a') && !(e.target as HTMLElement).closest('[contenteditable="true"]')) e.preventDefault(); }}>
    <div className="ed-zoom" style={{ zoom } as any}>
      <div ref={paper} className={`ed-paper${P.dragging ? ' dragging' : ''}`} style={{ width: W, background: d.content_bg, borderRadius: d.radius ?? 14 }}
        onDragOver={onPaperOver} onDrop={e => { e.preventDefault(); P.finishDrop(drop); }} onDragLeave={e => { if (!paper.current?.contains(e.relatedTarget as Node)) setDrop(null); }}>
        {d.rows.map((r, ri) => {
          const widths = colWidths(r, W); const rowOn = sel?.kind === 'row' && sel.id === r.id;
          const stack = mobile && r.stack !== false && r.cols.length > 1;
          return <React.Fragment key={r.id}>
            {drop?.kind === 'row' && drop.idx === ri && <div className="ed-drop-row" />}
            <div className={`ed-row${rowOn ? ' on' : ''}${mobile && r.hideMobile ? ' ghost' : ''}`} data-row={r.id} style={cssObj(rowCss(r))}
              onMouseDown={e => { if (!(e.target as HTMLElement).closest('.ed-el,.ed-rtools,.ed-add')) setSel({ kind: 'row', id: r.id }); }}>
              <div className="ed-rtools" onMouseDown={e => e.stopPropagation()}>
                <span draggable title="Drag to move this row" className="grab" onDragStart={e => { DRAG = { kind: 'move-row', id: r.id }; e.dataTransfer.setData('text/plain', r.id); P.setDragging(true); }} onDragEnd={() => { DRAG = null; setDrop(null); P.setDragging(false); }}><LuGripVertical /></span>
                <button onClick={() => setSel({ kind: 'row', id: r.id })} title="Row settings"><LuSettings2 /></button>
                <button onClick={() => P.moveRow(r.id, -1)} title="Move up"><LuArrowUp /></button>
                <button onClick={() => P.moveRow(r.id, 1)} title="Move down"><LuArrowDown /></button>
                <button onClick={() => P.dupSel({ kind: 'row', id: r.id })} title="Duplicate row"><LuCopy /></button>
                <button onClick={() => P.delSel({ kind: 'row', id: r.id })} title="Delete row"><LuTrash2 /></button>
              </div>
              <div className="ed-cols" style={{ flexDirection: stack ? 'column' : 'row', gap: stack ? 12 : (r.gap ?? 16), alignItems: r.valign === 'middle' ? 'center' : r.valign === 'bottom' ? 'flex-end' : 'stretch' }}>
                {r.cols.map((_, ci) => <div key={ci} className={`ed-col${(r.cells[ci] || []).length ? '' : ' empty'}`} style={{ width: stack ? '100%' : widths[ci], flex: 'none' }}
                  onDragOver={e => onCellOver(e, r.id, ci)} onDrop={e => { e.preventDefault(); e.stopPropagation(); P.finishDrop(drop); }}>
                  {(r.cells[ci] || []).map((e, ei) => <React.Fragment key={e.id}>
                    {drop?.kind === 'cell' && drop.rid === r.id && drop.ci === ci && drop.idx === ei && <div className="ed-drop" />}
                    <ElementView e={e} d={d} w={stack ? W - 2 * Math.min(r.px ?? 24, 16) : widths[ci]} ctx={ctx} on={sel?.kind === 'el' && sel.id === e.id} P={P} />
                  </React.Fragment>)}
                  {drop?.kind === 'cell' && drop.rid === r.id && drop.ci === ci && drop.idx === (r.cells[ci] || []).length && <div className="ed-drop" />}
                  {!(r.cells[ci] || []).length && <Menu button={o => <button className="ed-empty" onClick={o} title="Add an element"><LuPlus /><span>Add element</span></button>}>{close => <div className="ed-quick">{ELEMENT_ORDER.map(k => <button key={k} onClick={() => { close(); P.addElement(k, { rid: r.id, ci, idx: 0 }); }}>{ICONS[k]}{ELEMENT_LABELS[k]}</button>)}</div>}</Menu>}
                </div>)}
              </div>
              <button className="ed-add" title="Add a row below" onClick={() => setAddAt(addAt === ri + 1 ? null : ri + 1)}><LuPlus /></button>
              {addAt === ri + 1 && <div className="ed-addpop" onMouseDown={e => e.stopPropagation()}>{LAYOUTS.map(l => <button key={l.label} title={l.label} onClick={() => { P.addRow(l.cols, ri + 1); setAddAt(null); }}><div className="lay-prev">{l.cols.map((c, i) => <i key={i} style={{ flex: c }} />)}</div></button>)}</div>}
            </div>
          </React.Fragment>;
        })}
        {drop?.kind === 'row' && drop.idx === d.rows.length && <div className="ed-drop-row" />}
        {!d.rows.length && <div className="ed-blank"><LuLayoutTemplate /><b>Start building</b><span>Drag a layout or an element here from the left.</span></div>}
      </div>
    </div>
  </div>;
}

function ElementView({ e, d, w, ctx, on, P }: { e: EmailBlock; d: D; w: number; ctx: any; on: boolean; P: CanvasProps }) {
  const p = e.props || {}; const inner = w - (+p.pl || 0) - (+p.pr || 0);
  const html = RICH.includes(e.type) ? '' : elementHtml(e, d, ctx, inner);
  return <div className={`ed-el${on ? ' on' : ''}${p.hideMobile ? ' hm' : ''}`} data-el={e.id}
    onMouseDown={ev => { ev.stopPropagation(); if (!on) P.setSel({ kind: 'el', id: e.id }); }}>
    <div style={{ padding: `${p.pt || 0}px ${p.pr || 0}px ${p.pb || 0}px ${p.pl || 0}px`, background: p.boxbg || undefined, borderRadius: p.boxbg && p.bradius ? p.bradius : undefined }}>
      {RICH.includes(e.type) ? <Rich e={e} d={d} on={on} top={+p.pt || 0} onChange={html => P.updEl(e.id, { html }, e.id + 'html')} />
        : <div className="ed-html" dangerouslySetInnerHTML={{ __html: html }} />}
    </div>
    {on && <div className="ed-etools" onMouseDown={ev => ev.stopPropagation()}>
      <span draggable className="grab" title="Drag to move" onDragStart={ev => { DRAG = { kind: 'move-el', id: e.id }; ev.dataTransfer.setData('text/plain', e.id); P.setDragging(true); }} onDragEnd={() => { DRAG = null; P.setDrop(null); P.setDragging(false); }}><LuGripVertical /></span>
      <b>{ELEMENT_LABELS[e.type]}</b>
      <button onClick={() => P.moveEl(e.id, -1)} title="Move up"><LuArrowUp /></button>
      <button onClick={() => P.moveEl(e.id, 1)} title="Move down"><LuArrowDown /></button>
      <button onClick={() => P.dupSel({ kind: 'el', id: e.id })} title="Duplicate (Ctrl+D)"><LuCopy /></button>
      <button onClick={() => P.delSel({ kind: 'el', id: e.id })} title="Delete"><LuTrash2 /></button>
    </div>}
    {!on && <span draggable className="ed-grab-h" onDragStart={ev => { DRAG = { kind: 'move-el', id: e.id }; ev.dataTransfer.setData('text/plain', e.id); P.setDragging(true); }} onDragEnd={() => { DRAG = null; P.setDrop(null); P.setDragging(false); }} title="Drag to move"><LuGripVertical /></span>}
  </div>;
}

/* ---------- inline rich text, like typing in the email itself ---------- */
function Rich({ e, d, on, top, onChange }: { e: EmailBlock; d: D; on: boolean; top: number; onChange: (html: string) => void }) {
  const ref = useRef<HTMLDivElement>(null); const p = e.props;
  const css = e.type === 'footer' ? `margin:0;font-family:inherit;font-size:${p.size || 12}px;line-height:1.6;color:${p.color || '#8a8378'};text-align:${p.align || 'center'}` : textCss(e, d);
  useEffect(() => { const el = ref.current; if (el && document.activeElement !== el && el.innerHTML !== (p.html || '')) el.innerHTML = p.html || ''; }, [p.html]);
  useEffect(() => { if (!on && ref.current && document.activeElement === ref.current) ref.current.blur(); }, [on]);
  const style = { ...cssObj(css), outline: 'none', minHeight: '1.2em', ['--link' as any]: d.link || d.accent };
  return <div className="ed-rich-wrap">
    {on && <RichBar target={ref} top={top} onChange={() => ref.current && onChange(ref.current.innerHTML)} />}
    <div ref={ref} className={`ed-rich ${e.type}`} contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label={ELEMENT_LABELS[e.type]}
      style={style} onInput={() => ref.current && onChange(ref.current.innerHTML)}
      onPaste={ev => { ev.preventDefault(); const t = ev.clipboardData.getData('text/plain'); document.execCommand('insertText', false, t); }}
      onKeyDown={ev => { if (e.type === 'heading' && ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); document.execCommand('insertLineBreak'); } }} />
    {e.type === 'footer' && p.unsubscribe !== false && <div style={{ ...cssObj(css), textDecoration: 'underline', pointerEvents: 'none' }}>Unsubscribe</div>}
  </div>;
}

let savedRange: Range | null = null;
const keepSel = () => { const s = getSelection(); if (s && s.rangeCount) savedRange = s.getRangeAt(0).cloneRange(); };
const restoreSel = (el: HTMLElement | null) => { el?.focus(); const s = getSelection(); if (savedRange && s) { s.removeAllRanges(); s.addRange(savedRange); } };

function RichBar({ target, top, onChange }: { target: React.RefObject<HTMLDivElement>; top: number; onChange: () => void }) {
  const s = useStore(); const [linkOpen, setLinkOpen] = useState(false); const [url, setUrl] = useState('');
  const cmd = (c: string, v?: string) => { restoreSel(target.current); document.execCommand('styleWithCSS', false, 'true'); document.execCommand(c, false, v); onChange(); keepSel(); };
  const B = ({ c, v, icon, title }: { c: string; v?: string; icon: React.ReactNode; title: string }) =>
    <button title={title} aria-label={title} onMouseDown={e => { e.preventDefault(); cmd(c, v); }}>{icon}</button>;
  const tags = [...MERGE_TAGS.map(m => [m.tag, m.label]), ...s.db.field_defs.map(f => ['contact.' + f.key, f.label])];
  useEffect(() => { const k = () => { const sel = getSelection(); if (sel && target.current?.contains(sel.anchorNode)) keepSel(); }; document.addEventListener('selectionchange', k); return () => document.removeEventListener('selectionchange', k); }, []);
  return <div className="ed-rbar" style={{ bottom: `calc(100% + ${top + 30}px)` }} onMouseDown={e => { if ((e.target as HTMLElement).tagName !== 'INPUT') e.preventDefault(); e.stopPropagation(); }}>
    <B c="bold" icon={<LuBold />} title="Bold (Ctrl+B)" /><B c="italic" icon={<LuItalic />} title="Italic (Ctrl+I)" /><B c="underline" icon={<LuUnderline />} title="Underline (Ctrl+U)" /><B c="strikeThrough" icon={<LuStrikethrough />} title="Strikethrough" />
    <i />
    <label className="rb-color" title="Text colour" onMouseDown={keepSel}><LuBaseline /><input type="color" onChange={e => cmd('foreColor', e.target.value)} /></label>
    <label className="rb-color" title="Highlight" onMouseDown={keepSel}><LuHighlighter /><input type="color" defaultValue="#fff3b0" onChange={e => cmd('hiliteColor', e.target.value)} /></label>
    <i />
    <button title="Add link" aria-label="Add link" onMouseDown={e => { e.preventDefault(); keepSel(); setLinkOpen(o => !o); }}><LuLink /></button><B c="unlink" icon={<LuUnlink />} title="Remove link" />
    <B c="insertUnorderedList" icon={<LuList />} title="Bulleted list" /><B c="insertOrderedList" icon={<LuListOrdered />} title="Numbered list" />
    <Menu button={o => <button title="Insert a personal field" aria-label="Insert field" onMouseDown={e => { e.preventDefault(); keepSel(); o(); }}><LuBraces /></button>}>{close => <div style={{ maxHeight: 300, overflow: 'auto', width: 250 }}>
      {tags.map(([k, l]) => <button key={k} onMouseDown={e => { e.preventDefault(); close(); cmd('insertText', `{{${k}${k.endsWith('first_name') ? '|there' : ''}}}`); }}>{l}<span className="faint sp" style={{ fontSize: 11 }}>{k}</span></button>)}</div>}</Menu>
    <B c="removeFormat" icon={<LuRemoveFormatting />} title="Clear formatting" />
    {linkOpen && <form className="rb-link" onSubmit={e => { e.preventDefault(); const u = url.trim(); if (u) cmd('createLink', /^(https?:|mailto:|tel:|\{\{|#)/.test(u) ? u : 'https://' + u); setLinkOpen(false); setUrl(''); }}>
      <input className="input" autoFocus value={url} onChange={e => setUrl(e.target.value)} placeholder="https://… or {{booking.link}}" /><button className="btn sm primary">Add</button></form>}
  </div>;
}

/* ======================= settings panels ======================= */
const Field = ({ label, children, hint }: { label: React.ReactNode; children: React.ReactNode; hint?: React.ReactNode }) => <label className="field"><span>{label}</span>{children}{hint && <small className="faint">{hint}</small>}</label>;
const Section = ({ title, children, open = true }: { title: string; children: React.ReactNode; open?: boolean }) => <details className="ed-sec" open={open}><summary>{title}</summary><div className="stack">{children}</div></details>;
function Num({ label, value, set, min = 0, max = 100, step = 1, unit = 'px' }: { label: string; value: any; set: (n: number) => void; min?: number; max?: number; step?: number; unit?: string }) {
  const v = Number.isFinite(+value) ? +value : 0;
  return <label className="field ed-num"><span>{label}<b>{v}{unit}</b></span><div className="row" style={{ gap: 8 }}><input type="range" min={min} max={max} step={step} value={v} onChange={e => set(+e.target.value)} /><input className="input" type="number" min={min} max={max} step={step} value={v} onChange={e => set(+e.target.value)} /></div></label>;
}
function Color({ label, value, set, clear }: { label: string; value?: string; set: (v: string) => void; clear?: () => void }) {
  return <label className="field"><span>{label}</span><div className="row ed-color" style={{ gap: 6 }}><input type="color" className="color" value={/^#[0-9a-f]{6}$/i.test(value || '') ? value : '#ffffff'} onChange={e => set(e.target.value)} />
    <input className="input" value={value || ''} placeholder="None" onChange={e => set(e.target.value)} />{clear && value && <button className="btn ghost sm icon" onClick={e => { e.preventDefault(); clear(); }} title="Clear"><LuX /></button>}</div></label>;
}
function Align({ value, set, justify }: { value?: string; set: (v: string) => void; justify?: boolean }) {
  const opts: [string, React.ReactNode][] = [['left', <LuAlignLeft />], ['center', <LuAlignCenter />], ['right', <LuAlignRight />]];
  return <div className="field"><span>Alignment</span><div className="seg">{opts.map(([k, i]) => <button key={k} className={(value || 'left') === k ? 'on' : ''} onClick={() => set(k)} title={k}>{i}</button>)}</div></div>;
}
function Pads({ p, set }: { p: any; set: (x: any) => void }) {
  const [link, setLink] = useState(p.pt === p.pb && p.pl === p.pr);
  return <div className="field"><span>Padding <button className="linkbtn" onClick={e => { e.preventDefault(); setLink(!link); }}>{link ? 'Set each side' : 'Link sides'}</button></span>
    {link ? <div className="ed-pads two"><label>Top & bottom<input className="input" type="number" min={0} max={120} value={p.pt ?? 0} onChange={e => set({ pt: +e.target.value, pb: +e.target.value })} /></label><label>Left & right<input className="input" type="number" min={0} max={120} value={p.pl ?? 0} onChange={e => set({ pl: +e.target.value, pr: +e.target.value })} /></label></div>
      : <div className="ed-pads">{[['pt', 'Top'], ['pr', 'Right'], ['pb', 'Bottom'], ['pl', 'Left']].map(([k, l]) => <label key={k}>{l}<input className="input" type="number" min={0} max={120} value={p[k] ?? 0} onChange={e => set({ [k]: +e.target.value })} /></label>)}</div>}</div>;
}
function ImageField({ label, src, set, pick }: { label: string; src?: string; set: (v: string) => void; pick: (cb: ((u: string) => void) | null) => void }) {
  return <div className="field"><span>{label}</span>
    {src ? <div className="ed-imgprev"><img src={src} alt="" /><div className="row"><button className="btn sm" onClick={() => pick(() => set)}><LuImages />Replace</button><button className="btn ghost sm" onClick={() => set('')}><LuX />Remove</button></div></div>
      : <button className="ed-imgpick" onClick={() => pick(() => set)}><LuImages /><b>Choose from media library</b><span>or upload a new image</span></button>}
    {src?.startsWith('data:') && <small className="faint">Saved in this browser (demo). Live, images are stored in your media library.</small>}
  </div>;
}

function ElementPanel({ e, d, set, pick, onDup, onDel }: { e: EmailBlock; d: D; set: (p: Record<string, any>, key?: string) => void; pick: (cb: ((u: string) => void) | null) => void; onDup: () => void; onDel: () => void }) {
  const p = e.props; const [tab, setTab] = useState<'content' | 'style'>('content');
  useEffect(() => setTab('content'), [e.id]);
  const typeHint = RICH.includes(e.type) ? 'Click the text in the email to type. Select words to format them or add a link.' : '';
  return <div className="ed-panel">
    <div className="ed-ph"><span className="ed-ico">{ICONS[e.type]}</span><h3>{ELEMENT_LABELS[e.type]}</h3>
      <button className="btn ghost sm icon sp" onClick={onDup} title="Duplicate"><LuCopy /></button><button className="btn ghost sm icon" onClick={onDel} title="Delete"><LuTrash2 /></button></div>
    <div className="seg ed-tabs"><button className={tab === 'content' ? 'on' : ''} onClick={() => setTab('content')}>Content</button><button className={tab === 'style' ? 'on' : ''} onClick={() => setTab('style')}>Style & spacing</button></div>
    {tab === 'content' ? <div className="stack">
      {typeHint && <p className="ed-tip">{typeHint}</p>}
      {e.type === 'heading' && <><Field label="Heading level"><div className="seg">{['h1', 'h2', 'h3'].map(h => <button key={h} className={(p.tag || 'h1') === h ? 'on' : ''} onClick={() => set({ tag: h, size: h === 'h1' ? 30 : h === 'h2' ? 24 : 19 })}>{h.toUpperCase()}</button>)}</div></Field><Align value={p.align} set={v => set({ align: v })} /></>}
      {e.type === 'text' && <Align value={p.align} set={v => set({ align: v })} />}
      {e.type === 'button' && <>
        <Field label="Button text"><MergeInput value={p.label || ''} onChange={v => set({ label: v })} /></Field>
        <Field label="Link" hint="A web address, or a field like {{booking.link}}"><MergeInput value={p.href || ''} onChange={v => set({ href: v })} placeholder="https://…" /></Field>
        <div className="ed-chips">{[['Booking page', '{{booking.link}}'], ['Meeting link', '{{appointment.link}}'], ['Proposal / invoice', '{{document.link}}'], ['Website', 'https://tavoryn.com']].map(([l, v]) => <button key={l} className={p.href === v ? 'on' : ''} onClick={() => set({ href: v })}>{l}</button>)}</div>
        <Align value={p.align} set={v => set({ align: v })} />
        <label className="row ed-check"><input type="checkbox" className="chk" checked={!!p.full} onChange={ev => set({ full: ev.target.checked })} />Full width</label>
      </>}
      {(e.type === 'image' || e.type === 'video') && <>
        <ImageField label={e.type === 'video' ? 'Thumbnail' : 'Image'} src={p.src} set={v => set({ src: v })} pick={pick} />
        {e.type === 'video' && <>
          <Field label="Video link" hint="YouTube, Vimeo, Loom… Emails can't play video, so the thumbnail links to it."><input className="input" value={p.href || ''} placeholder="https://youtube.com/watch?v=…" onChange={ev => set({ href: ev.target.value })} /></Field>
          <VideoThumb href={p.href} src={p.src} set={v => set({ src: v })} />
        </>}
        <Field label="Description" hint="Shown when images are blocked and read by screen readers"><input className="input" value={p.alt || ''} onChange={ev => set({ alt: ev.target.value })} /></Field>
        {e.type === 'image' && <Field label="Link when clicked"><MergeInput value={p.href || ''} onChange={v => set({ href: v })} placeholder="Optional" /></Field>}
        <Num label="Width" value={p.width || 100} set={v => set({ width: v })} min={10} max={100} unit="%" />
        <Align value={p.align || 'center'} set={v => set({ align: v })} />
      </>}
      {e.type === 'logo' && <>
        <div className="seg"><button className={!p.src ? 'on' : ''} onClick={() => set({ src: '' })}>Text logo</button><button className={p.src ? 'on' : ''} onClick={() => pick(() => (u: string) => set({ src: u }))}>Image logo</button></div>
        {p.src ? <><ImageField label="Logo image" src={p.src} set={v => set({ src: v })} pick={pick} /><Num label="Logo width" value={p.imgw || 150} set={v => set({ imgw: v })} min={40} max={400} /></>
          : <><Field label="Wordmark"><input className="input" value={p.text || ''} onChange={ev => set({ text: ev.target.value })} /></Field>
            <label className="row ed-check"><input type="checkbox" className="chk" checked={p.dot !== false} onChange={ev => set({ dot: ev.target.checked })} />Orange dot after the name</label></>}
        <Field label="Link when clicked"><input className="input" value={p.href || ''} placeholder="https://tavoryn.com" onChange={ev => set({ href: ev.target.value })} /></Field>
        <Align value={p.align} set={v => set({ align: v })} />
      </>}
      {e.type === 'list' && <>
        <Field label="Items"><div className="stack" style={{ gap: 6 }}>{(p.items || []).map((it: string, i: number) => <div key={i} className="row" style={{ gap: 6 }}>
          <input className="input" value={it} onChange={ev => set({ items: p.items.map((x: string, j: number) => j === i ? ev.target.value : x) }, e.id + 'items' + i)} />
          <button className="btn ghost sm icon" onClick={() => set({ items: p.items.filter((_: any, j: number) => j !== i) })} aria-label="Remove item"><LuX /></button></div>)}
          <button className="btn sm" onClick={() => set({ items: [...(p.items || []), 'New item'] })}><LuPlus />Add item</button></div></Field>
        <Field label="Marker"><div className="seg">{[['check', '✓'], ['dot', '•'], ['arrow', '→'], ['number', '1.']].map(([k, l]) => <button key={k} className={(p.marker || 'check') === k ? 'on' : ''} onClick={() => set({ marker: k })}>{l}</button>)}</div></Field>
      </>}
      {e.type === 'social' && <SocialEditor p={p} set={set} />}
      {e.type === 'divider' && <><Field label="Line style"><div className="seg">{['solid', 'dashed', 'dotted'].map(k => <button key={k} className={(p.style || 'solid') === k ? 'on' : ''} onClick={() => set({ style: k })}>{k}</button>)}</div></Field>
        <Num label="Thickness" value={p.thick || 1} set={v => set({ thick: v })} min={1} max={8} /><Num label="Width" value={p.width || 100} set={v => set({ width: v })} min={10} max={100} unit="%" /><Color label="Colour" value={p.color} set={v => set({ color: v })} /><Align value={p.align || 'center'} set={v => set({ align: v })} /></>}
      {e.type === 'spacer' && <Num label="Height" value={p.height || 24} set={v => set({ height: v })} min={4} max={160} />}
      {e.type === 'html' && <Field label="HTML code" hint="For advanced use. Scripts and forms are removed; use tables and inline styles for best results."><textarea className="textarea code" style={{ minHeight: 220 }} value={p.code || ''} onChange={ev => set({ code: ev.target.value }, e.id + 'code')} /></Field>}
      {e.type === 'footer' && <><Align value={p.align || 'center'} set={v => set({ align: v })} />
        <label className="row ed-check"><input type="checkbox" className="chk" checked={p.unsubscribe !== false} onChange={ev => set({ unsubscribe: ev.target.checked })} />Unsubscribe link (required for marketing emails)</label></>}
    </div> : <div className="stack">
      {(e.type === 'heading' || e.type === 'text' || e.type === 'list' || e.type === 'footer') && <Section title="Text">
        <Field label="Font"><select className="select" value={p.font || ''} onChange={ev => set({ font: ev.target.value || undefined })}><option value="">Same as email ({FONT_LABELS[(e.type === 'heading' ? d.heading_font : d.font) || 'modern']})</option>{Object.entries(FONT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Num label="Size" value={p.size || (e.type === 'heading' ? 28 : e.type === 'footer' ? 12 : 16)} set={v => set({ size: v })} min={9} max={64} />
        {e.type !== 'footer' && <Num label="Line height" value={p.lh || (e.type === 'heading' ? 1.2 : 1.65)} set={v => set({ lh: v })} min={1} max={2.4} step={.05} unit="" />}
        {(e.type === 'heading' || e.type === 'text') && <><Num label="Letter spacing" value={p.ls || 0} set={v => set({ ls: v })} min={-2} max={12} step={.5} />
          <Field label="Weight"><div className="seg">{[[400, 'Regular'], [600, 'Semi-bold'], [700, 'Bold'], [800, 'Heavy']].map(([k, l]) => <button key={k} className={(p.weight || (e.type === 'heading' ? 700 : 400)) === k ? 'on' : ''} onClick={() => set({ weight: k })}>{l}</button>)}</div></Field></>}
        <Color label="Text colour" value={p.color || (e.type === 'footer' ? '#8a8378' : d.text)} set={v => set({ color: v })} />
        {e.type === 'list' && <Color label="Marker colour" value={p.mcolor || d.accent} set={v => set({ mcolor: v })} />}
      </Section>}
      {e.type === 'button' && <Section title="Button">
        <Color label="Button colour" value={p.bg || d.accent} set={v => set({ bg: v })} /><Color label="Text colour" value={p.color || '#16120d'} set={v => set({ color: v })} />
        <Field label="Font"><select className="select" value={p.font || ''} onChange={ev => set({ font: ev.target.value || undefined })}><option value="">Same as email</option>{Object.entries(FONT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Num label="Text size" value={p.fs || 15} set={v => set({ fs: v })} min={11} max={26} />
        <Num label="Corner radius" value={p.radius ?? 10} set={v => set({ radius: v })} min={0} max={40} />
        <Num label="Inside space, sides" value={p.bx ?? 26} set={v => set({ bx: v })} min={6} max={70} /><Num label="Inside space, top & bottom" value={p.by ?? 14} set={v => set({ by: v })} min={4} max={30} />
        <Num label="Border" value={p.bw || 0} set={v => set({ bw: v })} min={0} max={6} />{p.bw ? <Color label="Border colour" value={p.bc || '#16120d'} set={v => set({ bc: v })} /> : null}
        <div className="ed-chips">{[['Orange', d.accent, '#16120d'], ['Dark', '#16120d', '#f7f3ec'], ['Light', '#f3efe8', '#16120d'], ['Outline', 'transparent', d.accent]].map(([l, bg, fg]) => <button key={l} onClick={() => set(l === 'Outline' ? { bg: '#ffffff', color: fg, bw: 2, bc: fg } : { bg, color: fg, bw: 0 })}><i style={{ background: bg === 'transparent' ? '#fff' : bg, borderColor: fg }} />{l}</button>)}</div>
      </Section>}
      {(e.type === 'image' || e.type === 'video') && <Section title="Image"><Num label="Corner radius" value={p.radius || 0} set={v => set({ radius: v })} min={0} max={40} /></Section>}
      {e.type === 'social' && <Section title="Icons">
        <Field label="Icon style"><div className="ed-looks">{['dark', 'brand', 'light'].map(k => <button key={k} className={(p.look || 'dark') === k ? 'on' : ''} onClick={() => set({ look: k })}>{['instagram', 'linkedin', 'facebook'].map(n => <img key={n} src={`${ICON_BASE}/${k}/${n}.png`} alt="" />)}<span>{k}</span></button>)}</div></Field>
        <Num label="Icon size" value={p.size || 32} set={v => set({ size: v })} min={20} max={48} /><Num label="Space between" value={p.gap ?? 10} set={v => set({ gap: v })} min={0} max={30} />
        <Align value={p.align || 'center'} set={v => set({ align: v })} />
      </Section>}
      {e.type === 'logo' && !p.src && <Section title="Wordmark"><Num label="Size" value={p.size || 22} set={v => set({ size: v })} min={12} max={48} /><Num label="Letter spacing" value={p.ls ?? 6} set={v => set({ ls: v })} min={0} max={14} /><Color label="Colour" value={p.color || d.text} set={v => set({ color: v })} /></Section>}
      {e.type !== 'spacer' && <Section title="Spacing & background">
        <Pads p={p} set={x => set(x)} />
        <Color label="Background" value={p.boxbg} set={v => set({ boxbg: v })} clear={() => set({ boxbg: undefined })} />
        {p.boxbg && <Num label="Background corners" value={p.bradius || 0} set={v => set({ bradius: v })} min={0} max={30} />}
      </Section>}
      <Section title="Visibility" open={false}><label className="row ed-check"><input type="checkbox" className="chk" checked={!!p.hideMobile} onChange={ev => set({ hideMobile: ev.target.checked })} /><LuEyeOff />Hide on phones</label></Section>
    </div>}
  </div>;
}

function SocialEditor({ p, set }: { p: any; set: (x: any, key?: string) => void }) {
  const items: { net: string; url: string }[] = p.items || [];
  const unused = SOCIAL_NETS.filter(n => !items.some(i => i.net === n.net));
  return <div className="stack" style={{ gap: 8 }}>
    {items.map((it, i) => <div key={it.net} className="ed-soc">
      <img src={`${ICON_BASE}/${p.look || 'dark'}/${it.net}.png`} alt="" />
      <input className="input" value={it.url} placeholder={it.net === 'email' ? 'hello@tavoryn.com' : `${SOCIAL_LABEL[it.net]} link`} onChange={e => set({ items: items.map((x, j) => j === i ? { ...x, url: e.target.value } : x) }, 'soc' + it.net)} />
      <button className="btn ghost sm icon" onClick={() => i > 0 && set({ items: items.map((x, j) => j === i - 1 ? items[i] : j === i ? items[i - 1] : x) })} title="Move left"><LuArrowUp /></button>
      <button className="btn ghost sm icon" onClick={() => set({ items: items.filter((_, j) => j !== i) })} title="Remove"><LuX /></button>
    </div>)}
    <small className="faint">Icons without a link are hidden in the sent email.</small>
    {unused.length > 0 && <Menu button={o => <button className="btn sm" onClick={o}><LuPlus />Add network</button>}>{close => <>{unused.map(n => <button key={n.net} onClick={() => { close(); set({ items: [...items, { net: n.net, url: '' }] }); }}><img src={`${ICON_BASE}/dark/${n.net}.png`} alt="" width={16} height={16} />{n.label}</button>)}</>}</Menu>}
  </div>;
}

/* YouTube thumbnail and a play button painted on it */
function VideoThumb({ href, src, set }: { href?: string; src?: string; set: (u: string) => void }) {
  const s = useStore(); const [busy, setBusy] = useState(false);
  const yt = (href || '').match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/)?.[1];
  const addPlay = async () => {
    if (!src) return; setBusy(true);
    try {
      const img = new Image(); img.crossOrigin = 'anonymous'; img.src = src; await img.decode();
      const w = Math.min(1200, img.naturalWidth), h = Math.round(img.naturalHeight * w / img.naturalWidth);
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; g.drawImage(img, 0, 0, w, h);
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, w, h);
      const r = Math.max(34, Math.round(w * .075)); g.beginPath(); g.arc(w / 2, h / 2, r, 0, Math.PI * 2); g.fillStyle = 'rgba(236,122,34,.95)'; g.fill();
      g.beginPath(); g.moveTo(w / 2 - r * .3, h / 2 - r * .45); g.lineTo(w / 2 + r * .5, h / 2); g.lineTo(w / 2 - r * .3, h / 2 + r * .45); g.closePath(); g.fillStyle = '#fff'; g.fill();
      const blob: Blob = await new Promise(res => c.toBlob(b => res(b!), 'image/jpeg', .88));
      const m = await uploadImage(new File([blob], 'video-thumbnail.jpg', { type: 'image/jpeg' }), 'Video thumbnails'); set(m.url);
    } catch { s.toast("Couldn't add the play button to this image. Upload the thumbnail to your media library first.", 'err'); }
    setBusy(false);
  };
  return <div className="row wrap" style={{ gap: 6 }}>
    {yt && <button className="btn sm" onClick={() => set(`https://img.youtube.com/vi/${yt}/hqdefault.jpg`)}><LuVideo />Use YouTube thumbnail</button>}
    {src && <button className="btn sm" disabled={busy} onClick={addPlay}><LuPlay />{busy ? 'Adding…' : 'Add play button'}</button>}
  </div>;
}

function RowPanel({ r, set, pick, onDup, onDel }: { r: EmailRow; set: (p: Partial<EmailRow>, key?: string) => void; pick: (cb: ((u: string) => void) | null) => void; onDup: () => void; onDel: () => void }) {
  return <div className="ed-panel">
    <div className="ed-ph"><span className="ed-ico"><LuLayoutTemplate /></span><h3>Row</h3><button className="btn ghost sm icon sp" onClick={onDup} title="Duplicate row"><LuCopy /></button><button className="btn ghost sm icon" onClick={onDel} title="Delete row"><LuTrash2 /></button></div>
    <Section title="Columns">
      <div className="ed-lay small">{LAYOUTS.map(l => <button key={l.label} title={l.label} className={JSON.stringify(l.cols) === JSON.stringify(r.cols) ? 'on' : ''} onClick={() => set(changeLayout(r, l.cols))}><div className="lay-prev">{l.cols.map((c, i) => <i key={i} style={{ flex: c }} />)}</div></button>)}</div>
      {r.cols.length > 1 && <>
        <Num label="Space between columns" value={r.gap ?? 16} set={v => set({ gap: v })} min={0} max={48} />
        <Field label="Line up columns"><div className="seg">{[['top', 'Top'], ['middle', 'Middle'], ['bottom', 'Bottom']].map(([k, l]) => <button key={k} className={(r.valign || 'top') === k ? 'on' : ''} onClick={() => set({ valign: k })}>{l}</button>)}</div></Field>
        <label className="row ed-check"><input type="checkbox" className="chk" checked={r.stack !== false} onChange={e => set({ stack: e.target.checked })} />Stack columns on phones</label>
      </>}
    </Section>
    <Section title="Background">
      <Color label="Background colour" value={r.bg} set={v => set({ bg: v })} clear={() => set({ bg: undefined })} />
      <ImageField label="Background image" src={r.bgImage} set={v => set({ bgImage: v || undefined })} pick={pick} />
      {r.bgImage && <small className="faint">Some versions of Outlook don't show background images: set a background colour too.</small>}
      <Num label="Corner radius" value={r.radius || 0} set={v => set({ radius: v })} min={0} max={30} />
    </Section>
    <Section title="Spacing">
      <Num label="Top & bottom" value={r.py ?? 8} set={v => set({ py: v })} min={0} max={100} />
      <Num label="Left & right" value={r.px ?? 24} set={v => set({ px: v })} min={0} max={80} />
    </Section>
    <Section title="Visibility" open={false}><label className="row ed-check"><input type="checkbox" className="chk" checked={!!r.hideMobile} onChange={e => set({ hideMobile: e.target.checked })} /><LuEyeOff />Hide this row on phones</label></Section>
  </div>;
}

function EmailPanel({ d, set, meta, setMeta }: { d: D; set: (p: Partial<D>, key?: string) => void; meta: any; setMeta: (m: any) => void }) {
  const s = useStore();
  const presets = [{ n: 'TAVORYN', bg: '#efe9df', c: '#ffffff', t: '#1b1712', a: '#ec7a22' }, { n: 'Clean', bg: '#f4f5f7', c: '#ffffff', t: '#1f2328', a: '#2563eb' }, { n: 'Night', bg: '#0e0d0b', c: '#1a1714', t: '#f3eee6', a: '#ec7a22' }, { n: 'Forest', bg: '#eef2ee', c: '#ffffff', t: '#16251c', a: '#2f7a4f' }];
  return <div className="ed-panel">
    <div className="ed-ph"><span className="ed-ico"><LuMail /></span><h3>Email settings</h3></div>
    <p className="ed-tip">Click any row or element in the email to change it. These settings apply to the whole email.</p>
    <Section title="Colours">
      <div className="ed-presets">{presets.map(p => <button key={p.n} onClick={() => set({ bg: p.bg, content_bg: p.c, text: p.t, accent: p.a, link: p.a })} title={p.n}><i style={{ background: p.bg }} /><i style={{ background: p.c }} /><i style={{ background: p.a }} /><span>{p.n}</span></button>)}</div>
      <Color label="Page background" value={d.bg} set={v => set({ bg: v }, 'bg')} />
      <Color label="Email background" value={d.content_bg} set={v => set({ content_bg: v }, 'cbg')} />
      <Color label="Text" value={d.text} set={v => set({ text: v }, 'text')} />
      <Color label="Brand colour (buttons)" value={d.accent} set={v => set({ accent: v }, 'acc')} />
      <Color label="Links" value={d.link || d.accent} set={v => set({ link: v }, 'link')} />
    </Section>
    <Section title="Fonts">
      <Field label="Body text"><select className="select" value={d.font} onChange={e => set({ font: e.target.value })}>{Object.entries(FONT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
      <Field label="Headings"><select className="select" value={d.heading_font || d.font} onChange={e => set({ heading_font: e.target.value })}>{Object.entries(FONT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
      <small className="faint">Google fonts show in Apple Mail and most phones; Gmail and Outlook use the closest safe font.</small>
    </Section>
    <Section title="Layout">
      <Num label="Email width" value={d.width} set={v => set({ width: v }, 'w')} min={480} max={720} step={10} />
      <Num label="Corner radius" value={d.radius ?? 14} set={v => set({ radius: v }, 'rad')} min={0} max={30} />
    </Section>
    <Section title="Details" open={false}>
      <Field label="Category"><input className="input" value={meta.category} onChange={e => setMeta({ ...meta, category: e.target.value })} /></Field>
    </Section>
    <Section title="Personal fields" open={false}>
      <p className="faint" style={{ fontSize: 12.5, margin: 0 }}>Type these anywhere, or use the <LuBraces /> button while editing text. Add a fallback after a bar: <code>{'{{contact.first_name|there}}'}</code>.</p>
      <div className="list" style={{ fontSize: 12 }}>{MERGE_TAGS.map(m => <div key={m.tag}><code style={{ color: 'var(--accent-2)' }}>{`{{${m.tag}}}`}</code><span className="faint sp">{m.label}</span></div>)}
        {s.db.field_defs.map(f => <div key={f.id}><code style={{ color: 'var(--accent-2)' }}>{`{{contact.${f.key}}}`}</code><span className="faint sp">{f.label}</span></div>)}</div>
    </Section>
    <Section title="Keyboard shortcuts" open={false}>
      <div className="list" style={{ fontSize: 12.5 }}>{[['Ctrl + Z', 'Undo'], ['Ctrl + Shift + Z', 'Redo'], ['Ctrl + D', 'Duplicate selected'], ['Delete', 'Delete selected'], ['Ctrl + S', 'Save'], ['Esc', 'Deselect']].map(([k, v]) => <div key={k}><kbd>{k}</kbd><span className="faint sp">{v}</span></div>)}</div>
    </Section>
  </div>;
}

/* input with a "+ field" menu that inserts a merge tag at the cursor */
function MergeInput({ value, onChange, multiline, placeholder }: { value: string; onChange: (v: string) => void; multiline?: boolean; placeholder?: string }) {
  const s = useStore(); const ref = useRef<any>(null);
  const insert = (tag: string) => { const el = ref.current; const st = el?.selectionStart ?? value.length, en = el?.selectionEnd ?? value.length; const v = value.slice(0, st) + `{{${tag}}}` + value.slice(en); onChange(v); requestAnimationFrame(() => { el?.focus(); const p = st + tag.length + 4; el?.setSelectionRange(p, p); }); };
  const tags = [...MERGE_TAGS.map(m => [m.tag, m.label]), ...s.db.field_defs.map(f => ['contact.' + f.key, f.label])];
  return <div className="merge">
    {multiline ? <textarea ref={ref} className="textarea" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} /> : <input ref={ref} className="input" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} />}
    <span className="merge-tag"><Menu button={o => <button type="button" className="btn sm merge-btn" onClick={o} title="Insert a personal field"><LuBraces /></button>}>{close => <div style={{ maxHeight: 300, overflow: 'auto', width: 240 }}>{tags.map(([k, l]) => <button key={k} onClick={() => { insert(k); close(); }}>{l}<span className="faint sp" style={{ fontSize: 11 }}>{k}</span></button>)}</div>}</Menu></span>
  </div>;
}

/* ======================= preview & test ======================= */
function sendTest(t: EmailTemplate, cid: string) {
  const s = store; const c = s.db.contacts.find(x => x.id === cid); const ctx = c ? mergeCtx(c) : sampleCtx();
  if (s.mode === 'demo') return s.toast('Test sends go out once email sending is connected (Resend step)');
  const html = renderEmail(t.design, ctx, { subject: t.subject, preheader: t.preheader });
  s.toast(`Sending a test to ${s.me?.email}…`);
  s.call('send-test-email', { to: s.me?.email, subject: fill(t.subject, ctx), html }).then(() => s.toast(`Test sent to ${s.me?.email}`)).catch(e => s.toast(e.message, 'err'));
}

function PreviewPane({ t, mode, cid, setCid }: { t: EmailTemplate; mode: 'desktop' | 'mobile'; cid: string; setCid: (v: string) => void }) {
  const s = useStore();
  const c = s.db.contacts.find(x => x.id === cid);
  const ctx = c ? mergeCtx(c) : sampleCtx();
  const html = useMemo(() => renderEmail(t.design, ctx, { subject: t.subject, preheader: t.preheader }), [t.design, t.subject, t.preheader, cid]);
  return <div className="pv">
    <div className="pv-bar">
      <label className="pv-who"><span>Preview as</span><select className="select" value={cid} onChange={e => setCid(e.target.value)}><option value="">Sample contact (Oliver Bennett)</option>{s.db.contacts.slice(0, 300).map(x => <option key={x.id} value={x.id}>{fullName(x)}{x.company ? ` · ${x.company}` : ''}</option>)}</select></label>
      <div className="pv-inbox"><span className="pv-av">T</span><div><b>{s.settings.sender_name || s.settings.company_name || 'TAVORYN'}</b><span><b>{fill(t.subject, ctx) || '(no subject)'}</b> — {fill(t.preheader, ctx)}</span></div></div>
    </div>
    <div className={`pv-stage ${mode}`}>
      {mode === 'mobile' ? <div className="pv-phone"><div className="pv-notch" /><iframe title="Phone preview" srcDoc={html} sandbox="allow-popups allow-popups-to-escape-sandbox" /></div>
        : <div className="pv-desk"><div className="pv-chrome"><i /><i /><i /><span>{fill(t.subject, ctx) || '(no subject)'}</span></div><iframe title="Desktop preview" srcDoc={html} sandbox="allow-popups allow-popups-to-escape-sandbox" /></div>}
    </div>
  </div>;
}

/* upload a finished design, cut it into strips, and get image rows you can put live text and buttons between */
function ImportDesign({ onClose, onDone }: { onClose: () => void; onDone: (rows: EmailRow[], replace: boolean) => void }) {
  const s = useStore();
  const [file, setFile] = useState<File | null>(null); const [src, setSrc] = useState(''); const [cuts, setCuts] = useState<number[]>([]); const [replace, setReplace] = useState(false); const [busy, setBusy] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const load = (f: File) => { setFile(f); setSrc(URL.createObjectURL(f)); setCuts([]); };
  const make = async () => {
    const img = imgRef.current!; setBusy(true);
    try {
      const scale = Math.min(1, 1200 / img.naturalWidth); const W = Math.round(img.naturalWidth * scale);
      const ys = [0, ...cuts.map(c => Math.round(c * img.naturalHeight)).sort((a, b) => a - b), img.naturalHeight];
      const rows: EmailRow[] = [];
      for (let i = 0; i < ys.length - 1; i++) {
        const h = ys[i + 1] - ys[i]; if (h < 4) continue;
        const c = document.createElement('canvas'); c.width = W; c.height = Math.round(h * scale); const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, 0, ys[i], img.naturalWidth, h, 0, 0, c.width, c.height);
        const blob: Blob = await new Promise(r => c.toBlob(b => r(b!), 'image/jpeg', .88));
        const m = await uploadImage(new File([blob], `${(file?.name || 'design').replace(/\.[a-z]+$/i, '')}-part-${i + 1}.jpg`, { type: 'image/jpeg' }), 'Uploaded designs');
        rows.push(newRow([[newEl('image', { src: m.url, alt: `Design part ${i + 1}`, width: 100, radius: 0, pt: 0, pb: 0, pl: 0, pr: 0 })]], { px: 0, py: 0 }));
      }
      onDone(rows, replace);
    } catch (e: any) { s.toast(e.message, 'err'); }
    setBusy(false);
  };
  return <Modal title="Upload your design" onClose={onClose} wide footer={src ? <><label className="row" style={{ marginRight: 'auto', cursor: 'pointer', fontSize: 13 }}><input type="checkbox" className="chk" checked={replace} onChange={e => setReplace(e.target.checked)} />Replace the current email</label><button className="btn" onClick={() => { setSrc(''); setFile(null); }}>Choose another</button><button className="btn primary" disabled={busy} onClick={make}><LuScissors />{busy ? 'Cutting and uploading…' : `Add ${cuts.length + 1} image row${cuts.length ? 's' : ''}`}</button></> : <button className="btn" onClick={onClose}>Cancel</button>}>
    {!src ? <label className="empty" style={{ cursor: 'pointer' }}><LuUpload /><b>Choose your email design (PNG or JPG)</b><span>Exported from Canva, Figma or Photoshop, 600–1200px wide.</span><input type="file" accept="image/*" hidden onChange={e => { const f = e.target.files?.[0]; if (f) load(f); }} /></label> : <>
      <p className="muted" style={{ margin: 0 }}>Click on the design wherever you want to <b>cut it</b>, for example just above and below a button or a paragraph. Each part becomes its own image row (saved to your media library), so you can delete the picture of a button and drop in a real, clickable button and live text with name fields.</p>
      <div className="slicer" onClick={e => { const r = (e.currentTarget.querySelector('img') as HTMLElement).getBoundingClientRect(); const y = (e.clientY - r.top) / r.height; if (y > 0 && y < 1) setCuts(c => [...c, y].sort((a, b) => a - b)); }}>
        <img ref={imgRef} src={src} alt="Your design" />
        {cuts.map((c, i) => <div key={i} className="cut" style={{ top: `${c * 100}%` }}><button onClick={e => { e.stopPropagation(); setCuts(cuts.filter((_, j) => j !== i)); }} aria-label="Remove cut"><LuX /></button></div>)}
      </div>
      <p className="faint" style={{ fontSize: 12, margin: 0 }}>Tip: keep important words as live text, not in the image. Inboxes that block images still show live text, and it helps your emails avoid spam folders.</p>
    </>}
  </Modal>;
}

function AiModal({ onClose, onDone }: { onClose: () => void; onDone: (r: { subject?: string; preheader?: string; rows: EmailRow[] }) => void }) {
  const s = useStore(); const [brief, setBrief] = useState(''); const [tone, setTone] = useState('Warm and professional'); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const go2 = async () => {
    if (!brief.trim()) return setErr('Describe the email you want.');
    if (s.mode === 'demo') return setErr('AI writing switches on once your Claude API key is saved in Supabase. Everything else in the designer works now.');
    setBusy(true); setErr('');
    try {
      const r = await s.call('ai-email', { brief, tone, merge_tags: MERGE_TAGS.map(m => m.tag), brand: { name: s.settings.company_name, accent: '#ec7a22' } });
      const rows = (r.blocks || []).map((b: any) => upgradeElement(b)).map((rw: EmailRow) => ({ ...rw, px: rw.px === 0 ? 0 : 32 }));
      onDone({ subject: r.subject, preheader: r.preheader, rows });
    } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };
  return <Modal title="Write this email with AI" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={busy} onClick={go2}><LuSparkles />{busy ? 'Writing…' : 'Generate'}</button></>}>
    <label className="field"><span>What should the email do?</span><textarea className="textarea" value={brief} onChange={e => setBrief(e.target.value)} placeholder="e.g. Follow up 3 days after a discovery call. Recap that we'll send a proposal for a new website and local SEO, and invite them to reply with questions." /></label>
    <label className="field"><span>Tone</span><select className="select" value={tone} onChange={e => setTone(e.target.value)}>{['Warm and professional', 'Short and direct', 'Friendly and casual', 'Formal'].map(x => <option key={x}>{x}</option>)}</select></label>
    <p className="faint" style={{ fontSize: 12.5, margin: 0 }}>AI fills the designer with editable rows, name fields and a button. It replaces the current content; your colours and fonts stay. Undo brings the old version back.</p>
    {err && <div className="err">{err}</div>}
  </Modal>;
}
