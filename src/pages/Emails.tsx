import React, { useMemo, useRef, useState } from 'react';
import {
  LuPlus, LuArrowLeft, LuMonitor, LuSmartphone, LuEye, LuSave, LuSend, LuChevronUp, LuChevronDown, LuCopy, LuTrash2, LuUpload, LuSparkles,
  LuType, LuHeading, LuImage, LuMousePointerClick, LuMinus, LuMoveVertical, LuColumns2, LuShare2, LuFileText, LuBadge, LuMail, LuScissors, LuX, LuBraces,
} from 'react-icons/lu';
import { store, useStore, uid, now, can } from '../data/store';
import { EmailBlock, EmailDesign, EmailTemplate } from '../data/types';
import { Modal, Empty, Menu, useConfirm, when, fullName } from '../ui/kit';
import { go } from '../ui/route';
import { renderBlock, renderEmail, sampleCtx, MERGE_TAGS, FONT_LABELS, fill } from '../email/render';
import { STARTERS, BLOCK_DEFAULTS, BLOCK_LABELS, baseDesign } from '../email/starters';
import { mergeCtx } from '../automation/engine';

const ICONS: Record<string, React.ReactNode> = { logo: <LuBadge />, heading: <LuHeading />, text: <LuType />, button: <LuMousePointerClick />, image: <LuImage />, columns: <LuColumns2 />, divider: <LuMinus />, spacer: <LuMoveVertical />, social: <LuShare2 />, footer: <LuFileText /> };

/* ======================= template library ======================= */
export function Emails({ id }: { id?: string }) {
  const s = useStore();
  if (id) return <Builder id={id} />;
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
      <div><h2>Email templates</h2><p>Designed emails with live name fields and buttons. Use them in automations, bookings and one-off sends.</p></div>
      <div className="actions"><button className="btn primary" onClick={() => setPicking(true)}><LuPlus />New template</button></div>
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
    {picking && <Modal title="Start from…" onClose={() => setPicking(false)} wide>
      <div className="starter-grid">{STARTERS.map(st => <button key={st.name} className="starter" onClick={() => { setPicking(false); create(st); }}>
        <div className="thumb small"><iframe title={st.name} srcDoc={renderEmail(st.design(), sampleCtx(), {})} tabIndex={-1} sandbox="" /></div>
        <b>{st.name}</b><span className="faint">{st.category}</span></button>)}</div>
    </Modal>}
  </>;
}

/* ======================= builder ======================= */
function Builder({ id }: { id: string }) {
  const s = useStore(); const orig = s.db.email_templates.find(t => t.id === id);
  const [t, setT] = useState<EmailTemplate | null>(orig ? structuredClone(orig) : null);
  const [sel, setSel] = useState<string | null>(null); const [panel, setPanel] = useState<'blocks' | 'design'>('blocks');
  const [mode, setMode] = useState<'desktop' | 'mobile'>('desktop'); const [dirty, setDirty] = useState(false);
  const [preview, setPreview] = useState(false); const [importing, setImporting] = useState(false); const [ai, setAi] = useState(false);
  const [dragI, setDragI] = useState<number | null>(null); const [overI, setOverI] = useState<number | null>(null);
  const ctx = useMemo(sampleCtx, []);
  if (!t) return <Empty icon={<LuMail />} title="Template not found" action={<a className="btn" href="#/emails">Back to templates</a>} />;
  const d = t.design;
  const setD = (p: Partial<EmailDesign>) => { setT(x => x && ({ ...x, design: { ...x.design, ...p } })); setDirty(true); };
  const setBlocks = (blocks: EmailBlock[]) => setD({ blocks });
  const blk = d.blocks.find(b => b.id === sel);
  const setProps = (p: Record<string, any>) => setBlocks(d.blocks.map(b => b.id === sel ? { ...b, props: { ...b.props, ...p } } : b));
  const add = (type: string) => { const nb = BLOCK_DEFAULTS[type](); const i = sel ? d.blocks.findIndex(b => b.id === sel) + 1 : d.blocks.length - (d.blocks.at(-1)?.type === 'footer' ? 1 : 0); const l = [...d.blocks]; l.splice(i, 0, nb); setBlocks(l); setSel(nb.id); };
  const move = (i: number, dir: number) => { const l = [...d.blocks]; const j = i + dir; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; setBlocks(l); };
  const save = async () => { await s.update('email_templates', t.id, { name: t.name, subject: t.subject, preheader: t.preheader, design: t.design, category: t.category, updated_at: now() }); setDirty(false); s.toast('Template saved'); };
  const leave = () => go('/emails');
  return <div className="eb-wrap">
    <div className="eb-top">
      <button className="btn ghost sm" onClick={leave}><LuArrowLeft />Templates</button>
      <input className="inline" style={{ font: '600 17px var(--f-head)', maxWidth: 320 }} value={t.name} onChange={e => { setT({ ...t, name: e.target.value }); setDirty(true); }} aria-label="Template name" />
      <div className="row sp wrap" style={{ gap: 8 }}>
        <div className="seg"><button className={mode === 'desktop' ? 'on' : ''} onClick={() => setMode('desktop')} aria-label="Desktop"><LuMonitor /></button><button className={mode === 'mobile' ? 'on' : ''} onClick={() => setMode('mobile')} aria-label="Phone"><LuSmartphone /></button></div>
        <button className="btn" onClick={() => setPreview(true)}><LuEye />Preview & test</button>
        <button className="btn primary" onClick={save} disabled={!dirty}><LuSave />{dirty ? 'Save' : 'Saved'}</button>
      </div>
    </div>
    <div className="eb-meta">
      <label className="field"><span>Subject line</span><MergeInput value={t.subject} onChange={v => { setT({ ...t, subject: v }); setDirty(true); }} placeholder="e.g. Thanks for reaching out, {{contact.first_name}}" /></label>
      <label className="field"><span>Preview text (shown after the subject in the inbox)</span><MergeInput value={t.preheader} onChange={v => { setT({ ...t, preheader: v }); setDirty(true); }} /></label>
    </div>
    <div className="eb">
      <aside className="eb-left">
        <div className="seg" style={{ width: '100%' }}><button className={panel === 'blocks' ? 'on' : ''} style={{ flex: 1 }} onClick={() => setPanel('blocks')}>Blocks</button><button className={panel === 'design' ? 'on' : ''} style={{ flex: 1 }} onClick={() => setPanel('design')}>Style</button></div>
        {panel === 'blocks' ? <>
          <div className="palette">{Object.keys(BLOCK_DEFAULTS).map(k => <button key={k} onClick={() => add(k)} draggable onDragStart={e => e.dataTransfer.setData('new-block', k)}>{ICONS[k]}<span>{BLOCK_LABELS[k]}</span></button>)}</div>
          <div className="stack" style={{ gap: 8 }}>
            <button className="btn" onClick={() => setImporting(true)}><LuUpload />Upload your design</button>
            <button className="btn" onClick={() => setAi(true)}><LuSparkles />Write with AI</button>
          </div>
          <p className="faint" style={{ fontSize: 12, margin: 0 }}>Click a block to add it under the selected one, or drag it onto the email.</p>
        </> : <div className="stack">
          <label className="field"><span>Font</span><select className="select" value={d.font} onChange={e => setD({ font: e.target.value })}>{Object.entries(FONT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <ColorField label="Accent (buttons, links)" value={d.accent} onChange={v => setD({ accent: v })} />
          <ColorField label="Text" value={d.text} onChange={v => setD({ text: v })} />
          <ColorField label="Email background" value={d.content_bg} onChange={v => setD({ content_bg: v })} />
          <ColorField label="Page background" value={d.bg} onChange={v => setD({ bg: v })} />
          <label className="field"><span>Width · {d.width}px</span><input type="range" min="480" max="700" step="10" value={d.width} onChange={e => setD({ width: +e.target.value })} /></label>
          <label className="field"><span>Category</span><input className="input" value={t.category} onChange={e => { setT({ ...t, category: e.target.value }); setDirty(true); }} /></label>
        </div>}
      </aside>
      <div className="eb-canvas" style={{ background: d.bg }} onClick={() => setSel(null)}
        onDragOver={e => e.preventDefault()} onDrop={e => { const k = e.dataTransfer.getData('new-block'); if (k) { const nb = BLOCK_DEFAULTS[k](); const l = [...d.blocks]; l.splice(overI ?? l.length, 0, nb); setBlocks(l); setSel(nb.id); } setOverI(null); setDragI(null); }}>
        <div className="eb-paper" style={{ width: mode === 'mobile' ? 375 : d.width, background: d.content_bg }}>
          {d.blocks.map((b, i) => <div key={b.id} className={`eb-block${sel === b.id ? ' on' : ''}${overI === i ? ' over' : ''}`} onClick={e => { e.stopPropagation(); setSel(b.id); setPanel('blocks'); }}
            draggable onDragStart={e => { setDragI(i); e.dataTransfer.effectAllowed = 'move'; }} onDragOver={e => { e.preventDefault(); setOverI(i); }}
            onDrop={e => { e.stopPropagation(); const k = e.dataTransfer.getData('new-block'); if (k) { const nb = BLOCK_DEFAULTS[k](); const l = [...d.blocks]; l.splice(i, 0, nb); setBlocks(l); setSel(nb.id); } else if (dragI !== null && dragI !== i) { const l = [...d.blocks]; const [m] = l.splice(dragI, 1); l.splice(i, 0, m); setBlocks(l); } setDragI(null); setOverI(null); }}
            onDragEnd={() => { setDragI(null); setOverI(null); }}>
            <div dangerouslySetInnerHTML={{ __html: renderBlock(b, { ...d, width: mode === 'mobile' ? 375 : d.width }, ctx) }} />
            {sel === b.id && <div className="eb-tools" onClick={e => e.stopPropagation()}>
              <span>{BLOCK_LABELS[b.type]}</span>
              <button onClick={() => move(i, -1)} aria-label="Move up"><LuChevronUp /></button><button onClick={() => move(i, 1)} aria-label="Move down"><LuChevronDown /></button>
              <button onClick={() => { const c = { ...structuredClone(b), id: uid() }; const l = [...d.blocks]; l.splice(i + 1, 0, c); setBlocks(l); setSel(c.id); }} aria-label="Duplicate"><LuCopy /></button>
              <button onClick={() => { setBlocks(d.blocks.filter(x => x.id !== b.id)); setSel(null); }} aria-label="Delete"><LuTrash2 /></button>
            </div>}
          </div>)}
          {!d.blocks.length && <div className="empty" style={{ margin: 20 }}>Add blocks from the left to build your email.</div>}
        </div>
      </div>
      <aside className="eb-right">
        {blk ? <BlockProps b={blk} set={setProps} design={d} /> : <div className="stack"><h3 style={{ fontSize: 15 }}>Personalise with fields</h3><p className="muted" style={{ fontSize: 13, margin: 0 }}>Select a block to edit it. Type <code>{'{{'}</code> fields like <code>{'{{contact.first_name}}'}</code> anywhere; they fill in for each person. Add a fallback with a bar: <code>{'{{contact.first_name|there}}'}</code>.</p>
          <div className="list" style={{ fontSize: 12.5 }}>{MERGE_TAGS.map(m => <div key={m.tag}><code style={{ color: 'var(--accent-2)' }}>{`{{${m.tag}}}`}</code><span className="faint sp">{m.label}</span></div>)}
            {s.db.field_defs.map(f => <div key={f.id}><code style={{ color: 'var(--accent-2)' }}>{`{{contact.${f.key}}}`}</code><span className="faint sp">{f.label}</span></div>)}</div></div>}
      </aside>
    </div>
    {preview && <PreviewModal t={t} onClose={() => setPreview(false)} />}
    {importing && <ImportDesign onClose={() => setImporting(false)} onDone={(blocks, replace) => { setBlocks(replace ? blocks : [...d.blocks, ...blocks]); setImporting(false); }} />}
    {ai && <AiModal onClose={() => setAi(false)} onDone={(r) => { setT({ ...t, subject: r.subject || t.subject, preheader: r.preheader || t.preheader, design: { ...t.design, blocks: r.blocks } }); setDirty(true); setAi(false); }} />}
  </div>;
}

/* input with a "+ field" menu that inserts a merge tag at the cursor */
function MergeInput({ value, onChange, multiline, placeholder }: { value: string; onChange: (v: string) => void; multiline?: boolean; placeholder?: string }) {
  const s = useStore(); const ref = useRef<any>(null);
  const insert = (tag: string) => { const el = ref.current; const st = el?.selectionStart ?? value.length, en = el?.selectionEnd ?? value.length; const v = value.slice(0, st) + `{{${tag}}}` + value.slice(en); onChange(v); requestAnimationFrame(() => { el?.focus(); const p = st + tag.length + 4; el?.setSelectionRange(p, p); }); };
  const tags = [...MERGE_TAGS.map(m => [m.tag, m.label]), ...s.db.field_defs.map(f => ['contact.' + f.key, f.label])];
  return <div className="merge">
    {multiline ? <textarea ref={ref} className="textarea" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} /> : <input ref={ref} className="input" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} />}
    <span className="merge-tag"><Menu button={o => <button type="button" className="btn sm merge-btn" onClick={o} title="Insert a field"><LuBraces /></button>}>{close => <div style={{ maxHeight: 300, overflow: 'auto', width: 240 }}>{tags.map(([k, l]) => <button key={k} onClick={() => { insert(k); close(); }}>{l}<span className="faint sp" style={{ fontSize: 11 }}>{k}</span></button>)}</div>}</Menu></span>
  </div>;
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return <label className="field"><span>{label}</span><div className="row" style={{ gap: 8 }}><input type="color" className="color" value={value} onChange={e => onChange(e.target.value)} /><input className="input" value={value} onChange={e => onChange(e.target.value)} /></div></label>;
}

async function fileToDataUrl(f: File, maxW = 1200): Promise<string> {
  const url = URL.createObjectURL(f); const img = new Image(); img.src = url; await img.decode();
  const scale = Math.min(1, maxW / img.naturalWidth); const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * scale); c.height = Math.round(img.naturalHeight * scale);
  const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
  return c.toDataURL('image/jpeg', .85);
}

function BlockProps({ b, set, design }: { b: EmailBlock; set: (p: Record<string, any>) => void; design: EmailDesign }) {
  const p = b.props;
  const Align = () => <label className="field"><span>Align</span><div className="seg">{['left', 'center', 'right'].map(a => <button key={a} className={(p.align || 'left') === a ? 'on' : ''} onClick={() => set({ align: a })}>{a}</button>)}</div></label>;
  return <div className="stack">
    <div className="row"><span style={{ width: 18, display: 'inline-flex', color: 'var(--accent)' }}>{ICONS[b.type]}</span><h3 style={{ fontSize: 15 }}>{BLOCK_LABELS[b.type]}</h3></div>
    {b.type === 'logo' && <><label className="field"><span>Wordmark text</span><input className="input" value={p.text} onChange={e => set({ text: e.target.value })} /></label><Align /></>}
    {(b.type === 'heading' || b.type === 'text') && <>
      <label className="field"><span>{b.type === 'heading' ? 'Heading' : 'Text'}</span><MergeInput multiline value={p.text || ''} onChange={v => set({ text: v })} /></label>
      {b.type === 'text' && <p className="faint" style={{ fontSize: 12, margin: 0 }}>**bold**, *italic*, [link text](https://…)</p>}
      <label className="field"><span>Size · {p.size || (b.type === 'heading' ? 28 : 16)}px</span><input type="range" min={b.type === 'heading' ? 18 : 12} max={b.type === 'heading' ? 44 : 22} value={p.size || (b.type === 'heading' ? 28 : 16)} onChange={e => set({ size: +e.target.value })} /></label>
      <Align /><ColorField label="Colour" value={p.color || design.text} onChange={v => set({ color: v })} />
    </>}
    {b.type === 'button' && <>
      <label className="field"><span>Button text</span><MergeInput value={p.label || ''} onChange={v => set({ label: v })} /></label>
      <label className="field"><span>Link</span><MergeInput value={p.href || ''} onChange={v => set({ href: v })} placeholder="https:// or {{booking.link}}" /></label>
      <Align /><ColorField label="Button colour" value={p.bg || design.accent} onChange={v => set({ bg: v })} /><ColorField label="Text colour" value={p.color || '#16120d'} onChange={v => set({ color: v })} />
      <label className="field"><span>Corner radius · {p.radius ?? 10}px</span><input type="range" min="0" max="30" value={p.radius ?? 10} onChange={e => set({ radius: +e.target.value })} /></label>
      <label className="row" style={{ cursor: 'pointer', fontSize: 13 }}><input type="checkbox" className="chk" checked={!!p.full} onChange={e => set({ full: e.target.checked })} />Full width</label>
    </>}
    {b.type === 'image' && <>
      {p.src && <img src={p.src} alt="" style={{ width: '100%', borderRadius: 10, border: '1px solid var(--line)' }} />}
      <label className="btn"><LuUpload />{p.src ? 'Replace image' : 'Upload image'}<input type="file" accept="image/*" hidden onChange={async e => { const f = e.target.files?.[0]; if (f) set({ src: await fileToDataUrl(f) }); }} /></label>
      <label className="field"><span>…or image link</span><input className="input" value={p.src?.startsWith('data:') ? '' : p.src || ''} placeholder="https://…/image.jpg" onChange={e => set({ src: e.target.value })} /></label>
      <label className="field"><span>Description (for screen readers and blocked images)</span><input className="input" value={p.alt || ''} onChange={e => set({ alt: e.target.value })} /></label>
      <label className="field"><span>Link when clicked</span><MergeInput value={p.href || ''} onChange={v => set({ href: v })} placeholder="optional" /></label>
      <label className="row" style={{ cursor: 'pointer', fontSize: 13 }}><input type="checkbox" className="chk" checked={!!p.full} onChange={e => set({ full: e.target.checked })} />Edge to edge (no side padding)</label>
      {!p.full && <><label className="field"><span>Width · {p.width || 100}%</span><input type="range" min="20" max="100" value={p.width || 100} onChange={e => set({ width: +e.target.value })} /></label>
        <label className="field"><span>Corner radius · {p.radius || 0}px</span><input type="range" min="0" max="30" value={p.radius || 0} onChange={e => set({ radius: +e.target.value })} /></label></>}
    </>}
    {b.type === 'columns' && (['left', 'right'] as const).map(side => <div key={side} className="card" style={{ padding: 12, background: 'var(--bg-2)', display: 'grid', gap: 8 }}>
      <b style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '.08em' }} className="faint">{side} column</b>
      <input className="input" value={p[side]?.title || ''} placeholder="Title" onChange={e => set({ [side]: { ...p[side], title: e.target.value } })} />
      <textarea className="textarea" style={{ minHeight: 60 }} value={p[side]?.text || ''} onChange={e => set({ [side]: { ...p[side], text: e.target.value } })} />
      <label className="btn sm"><LuImage />{p[side]?.src ? 'Replace image' : 'Add image'}<input type="file" accept="image/*" hidden onChange={async e => { const f = e.target.files?.[0]; if (f) set({ [side]: { ...p[side], src: await fileToDataUrl(f, 600) } }); }} /></label>
    </div>)}
    {b.type === 'divider' && <><ColorField label="Line colour" value={p.color || '#e6e0d6'} onChange={v => set({ color: v })} /><label className="field"><span>Space · {p.space || 16}px</span><input type="range" min="0" max="48" value={p.space || 16} onChange={e => set({ space: +e.target.value })} /></label></>}
    {b.type === 'spacer' && <label className="field"><span>Height · {p.height || 24}px</span><input type="range" min="8" max="96" value={p.height || 24} onChange={e => set({ height: +e.target.value })} /></label>}
    {b.type === 'social' && <>{[['website', 'Website'], ['instagram', 'Instagram'], ['linkedin', 'LinkedIn'], ['facebook', 'Facebook'], ['x', 'X'], ['whatsapp', 'WhatsApp link']].map(([k, l]) => <label key={k} className="field"><span>{l}</span><input className="input" value={p[k] || ''} placeholder="https://…" onChange={e => set({ [k]: e.target.value })} /></label>)}<Align /></>}
    {b.type === 'footer' && <><label className="field"><span>Footer text (address, why they get this)</span><textarea className="textarea" value={p.text || ''} onChange={e => set({ text: e.target.value })} /></label>
      <label className="row" style={{ cursor: 'pointer', fontSize: 13 }}><input type="checkbox" className="chk" checked={p.unsubscribe !== false} onChange={e => set({ unsubscribe: e.target.checked })} />Unsubscribe link (required for marketing emails)</label></>}
  </div>;
}

function PreviewModal({ t, onClose }: { t: EmailTemplate; onClose: () => void }) {
  const s = useStore(); const [cid, setCid] = useState(''); const [mode, setMode] = useState<'desktop' | 'mobile'>('desktop');
  const c = s.db.contacts.find(x => x.id === cid);
  const ctx = c ? mergeCtx(c) : sampleCtx();
  const html = renderEmail(t.design, ctx, { subject: t.subject, preheader: t.preheader });
  const sendTest = () => {
    if (s.mode === 'demo') return s.toast('Test sends go out once email sending is connected (Supabase + Resend step)');
    s.toast('Sending test…');
    s.call('send-test-email', { to: s.me?.email, subject: fill(t.subject, ctx), html }).then(() => s.toast(`Test sent to ${s.me?.email}`)).catch(e => s.toast(e.message, 'err'));
  };
  return <Modal title="Preview" onClose={onClose} wide footer={<><button className="btn" onClick={sendTest}><LuSend />Send test to me</button><button className="btn primary" onClick={onClose}>Close</button></>}>
    <div className="row wrap">
      <select className="select" style={{ width: 'auto', minWidth: 240 }} value={cid} onChange={e => setCid(e.target.value)}><option value="">Preview with sample data</option>{s.db.contacts.slice(0, 200).map(x => <option key={x.id} value={x.id}>{fullName(x)}{x.company ? ` · ${x.company}` : ''}</option>)}</select>
      <div className="seg sp"><button className={mode === 'desktop' ? 'on' : ''} onClick={() => setMode('desktop')}><LuMonitor /></button><button className={mode === 'mobile' ? 'on' : ''} onClick={() => setMode('mobile')}><LuSmartphone /></button></div>
    </div>
    <div className="inbox-line"><b>{fill(t.subject, ctx) || '(no subject)'}</b><span className="faint"> — {fill(t.preheader, ctx)}</span></div>
    <iframe title="Email preview" className="preview-frame" style={{ width: mode === 'mobile' ? 375 : '100%' }} srcDoc={html} sandbox="" />
  </Modal>;
}

/* upload a finished design, cut it into strips, and get image blocks you can put live text and buttons between */
function ImportDesign({ onClose, onDone }: { onClose: () => void; onDone: (blocks: EmailBlock[], replace: boolean) => void }) {
  const [src, setSrc] = useState(''); const [cuts, setCuts] = useState<number[]>([]); const [replace, setReplace] = useState(false); const [busy, setBusy] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const load = async (f: File) => { setSrc(await fileToDataUrl(f, 1200)); setCuts([]); };
  const make = async () => {
    const img = imgRef.current!; setBusy(true);
    const H = img.naturalHeight, W = img.naturalWidth; const ys = [0, ...cuts.map(c => Math.round(c * H)).sort((a, b) => a - b), H];
    const blocks: EmailBlock[] = [];
    for (let i = 0; i < ys.length - 1; i++) {
      const h = ys[i + 1] - ys[i]; if (h < 4) continue;
      const c = document.createElement('canvas'); c.width = W; c.height = h; c.getContext('2d')!.drawImage(img, 0, ys[i], W, h, 0, 0, W, h);
      blocks.push({ id: uid(), type: 'image', props: { src: c.toDataURL('image/jpeg', .86), alt: `Design part ${i + 1}`, full: true, width: 100, radius: 0 } });
    }
    setBusy(false); onDone(blocks, replace);
  };
  return <Modal title="Upload your design" onClose={onClose} wide footer={src ? <><label className="row" style={{ marginRight: 'auto', cursor: 'pointer', fontSize: 13 }}><input type="checkbox" className="chk" checked={replace} onChange={e => setReplace(e.target.checked)} />Replace the current email</label><button className="btn" onClick={() => setSrc('')}>Choose another</button><button className="btn primary" disabled={busy} onClick={make}><LuScissors />Add {cuts.length + 1} image block{cuts.length ? 's' : ''}</button></> : <button className="btn" onClick={onClose}>Cancel</button>}>
    {!src ? <label className="empty" style={{ cursor: 'pointer' }}><LuUpload /><b>Choose your email design (PNG or JPG)</b><span>Exported from Canva, Figma or Photoshop, 600–1200px wide.</span><input type="file" accept="image/*" hidden onChange={e => { const f = e.target.files?.[0]; if (f) load(f); }} /></label> : <>
      <p className="muted" style={{ margin: 0 }}>Click on the design wherever you want to <b>cut it</b>, for example just above and below a button or a paragraph. Each part becomes its own image block, so you can delete the picture of a button and drop in a real, clickable button and live text with name fields.</p>
      <div className="slicer" onClick={e => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); const y = (e.clientY - r.top) / r.height; setCuts(c => [...c, y].sort((a, b) => a - b)); }}>
        <img ref={imgRef} src={src} alt="Your design" />
        {cuts.map((c, i) => <div key={i} className="cut" style={{ top: `${c * 100}%` }}><button onClick={e => { e.stopPropagation(); setCuts(cuts.filter((_, j) => j !== i)); }} aria-label="Remove cut"><LuX /></button></div>)}
      </div>
      <p className="faint" style={{ fontSize: 12, margin: 0 }}>Tip: keep important words as live text, not in the image. Inboxes that block images still show live text, and it helps your emails avoid spam folders.</p>
    </>}
  </Modal>;
}

function AiModal({ onClose, onDone }: { onClose: () => void; onDone: (r: { subject?: string; preheader?: string; blocks: EmailBlock[] }) => void }) {
  const s = useStore(); const [brief, setBrief] = useState(''); const [tone, setTone] = useState('Warm and professional'); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const go2 = async () => {
    if (!brief.trim()) return setErr('Describe the email you want.');
    if (s.mode === 'demo') return setErr('AI writing switches on in the Supabase step, using your own Claude API key stored safely on the server. Everything else in the builder works now.');
    setBusy(true); setErr('');
    try { const r = await s.call('ai-email', { brief, tone, merge_tags: MERGE_TAGS.map(m => m.tag), brand: { name: s.settings.company_name, accent: '#ec7a22' } }); onDone({ subject: r.subject, preheader: r.preheader, blocks: (r.blocks || []).map((b: any) => ({ id: uid(), type: b.type, props: b.props || {} })) }); }
    catch (e: any) { setErr(e.message); }
    setBusy(false);
  };
  return <Modal title="Write this email with AI" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={busy} onClick={go2}><LuSparkles />{busy ? 'Writing…' : 'Generate'}</button></>}>
    <label className="field"><span>What should the email do?</span><textarea className="textarea" value={brief} onChange={e => setBrief(e.target.value)} placeholder="e.g. Follow up 3 days after a discovery call. Recap that we'll send a proposal for a new website and local SEO, and invite them to reply with questions." /></label>
    <label className="field"><span>Tone</span><select className="select" value={tone} onChange={e => setTone(e.target.value)}>{['Warm and professional', 'Short and direct', 'Friendly and casual', 'Formal'].map(x => <option key={x}>{x}</option>)}</select></label>
    <p className="faint" style={{ fontSize: 12.5, margin: 0 }}>AI fills the builder with editable blocks, name fields and a button. It replaces the current blocks; your style settings stay.</p>
    {err && <div className="err">{err}</div>}
  </Modal>;
}
