import React, { useMemo, useState } from 'react';
import {
  LuUserPlus, LuUpload, LuUsers, LuTrash2, LuTag, LuDownload, LuMail, LuPhone, LuArrowLeft, LuStickyNote,
  LuActivity, LuSquareCheckBig, LuKanban, LuPlus, LuTrophy, LuUser, LuChevronDown, LuChevronRight,
} from 'react-icons/lu';
import { store, useStore, uid, now, can } from '../data/store';
import { Contact, FieldDef, SERVICES, SOURCES } from '../data/types';
import { Avatar, PersonAvatar, Modal, TagInput, PeopleSelect, Empty, fullName, money, when, dateStr, useConfirm, Menu, profileName } from '../ui/kit';
import { go } from '../ui/route';
import { NewOppModal, TaskModal, OppDrawer, TaskRow } from '../ui/editors';
import { Thread } from './Conversations';
import { ApptModal, STATUS as APPT_STATUS } from './Calendars';
import { newDoc, DOC_STATUS } from './Documents';
import { fire, docTotalStr } from '../automation/engine';
import { LuCalendarDays, LuMessageSquare, LuReceipt, LuZap, LuEllipsis } from 'react-icons/lu';

/* ---------- custom field input ---------- */
export function FieldInput({ def, value, onChange, cls = 'input' }: { def: FieldDef; value: string; onChange: (v: string) => void; cls?: string }) {
  if (def.type === 'select') return <select className={cls === 'input' ? 'select' : cls} value={value || ''} onChange={e => onChange(e.target.value)}><option value="">—</option>{def.options.map(o => <option key={o}>{o}</option>)}</select>;
  if (def.type === 'textarea') return <textarea className={cls === 'input' ? 'textarea' : cls} value={value || ''} onChange={e => onChange(e.target.value)} />;
  return <input className={cls} type={def.type === 'number' ? 'number' : def.type === 'date' ? 'date' : def.type === 'url' ? 'url' : 'text'} value={value || ''} onChange={e => onChange(e.target.value)} placeholder={def.type === 'url' ? 'https://' : ''} />;
}

export const allTags = () => [...new Set(store.db.contacts.flatMap(c => c.tags))].sort();

/* ======================= list ======================= */
type SortKey = 'name' | 'company' | 'created_at';
export function Contacts() {
  const s = useStore(); const confirm = useConfirm();
  const [q, setQ] = useState(''); const [tag, setTag] = useState(''); const [src, setSrc] = useState(''); const [svc, setSvc] = useState(''); const [owner, setOwner] = useState('');
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: 'created_at', dir: -1 });
  const [sel, setSel] = useState<Set<string>>(new Set()); const [limit, setLimit] = useState(50);
  const [adding, setAdding] = useState(false); const [importing, setImporting] = useState(false); const [bulkTag, setBulkTag] = useState(false);
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    const r = s.db.contacts.filter(c => (!t || `${fullName(c)} ${c.email} ${c.phone} ${c.company}`.toLowerCase().includes(t)) && (!tag || c.tags.includes(tag)) && (!src || c.source === src) && (!svc || c.service === svc) && (!owner || c.owner_id === owner));
    const key = (c: Contact) => sort.k === 'name' ? fullName(c).toLowerCase() : sort.k === 'company' ? c.company.toLowerCase() : c.created_at;
    return r.sort((a, b) => key(a) < key(b) ? -sort.dir : key(a) > key(b) ? sort.dir : 0);
  }, [s.db.contacts, q, tag, src, svc, owner, sort]);
  const shown = rows.slice(0, limit);
  const allSel = shown.length > 0 && shown.every(c => sel.has(c.id));
  const toggle = (id: string) => setSel(x => { const n = new Set(x); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const th = (k: SortKey, label: string) => <th className="sortable" onClick={() => setSort(x => ({ k, dir: x.k === k ? (x.dir * -1) as 1 | -1 : 1 }))}>{label}{sort.k === k ? (sort.dir === 1 ? ' ↑' : ' ↓') : ''}</th>;
  const del = async () => {
    if (!(await confirm({ title: `Delete ${sel.size} contact${sel.size > 1 ? 's' : ''}?`, text: 'Their notes, tasks and history are deleted too. Opportunities stay but lose their contact. This cannot be undone.', ok: 'Delete', danger: true }))) return;
    await s.remove('contacts', [...sel]); s.toast(`${sel.size} deleted`); setSel(new Set());
  };
  const exportCsv = () => {
    const list = rows.filter(c => sel.size ? sel.has(c.id) : true);
    const defs = s.db.field_defs;
    const head = ['First name', 'Last name', 'Email', 'Phone', 'Company', 'Source', 'Service', 'Tags', 'Owner', 'Created', ...defs.map(d => d.label)];
    const esc = (v: string) => /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
    const body = list.map(c => [c.first_name, c.last_name, c.email, c.phone, c.company, c.source, c.service, c.tags.join('; '), profileName(c.owner_id), c.created_at.slice(0, 10), ...defs.map(d => c.custom[d.key] || '')].map(v => esc(String(v ?? ''))).join(','));
    const text = [head.join(','), ...body].join('\n');
    setCsvOut(text);
  };
  const [csvOut, setCsvOut] = useState<string | null>(null);
  const filtered = q || tag || src || svc || owner;

  return <>
    <div className="ph rise">
      <div><h2>Contacts</h2><p>{rows.length} {filtered ? 'matching' : 'total'} · {s.db.contacts.filter(c => Date.now() - +new Date(c.created_at) < 30 * 864e5).length} added in the last 30 days</p></div>
      <div className="actions">
        <button className="btn" onClick={exportCsv}><LuDownload />Export</button>
        <button className="btn" onClick={() => setImporting(true)}><LuUpload />Import CSV</button>
        <button className="btn primary" onClick={() => setAdding(true)}><LuUserPlus />Add contact</button>
      </div>
    </div>
    <div className="filters rise">
      <input className="input" style={{ minWidth: 240 }} placeholder="Filter by name, email, phone…" value={q} onChange={e => setQ(e.target.value)} />
      <select className="select" value={tag} onChange={e => setTag(e.target.value)}><option value="">All tags</option>{allTags().map(t => <option key={t}>{t}</option>)}</select>
      <select className="select" value={svc} onChange={e => setSvc(e.target.value)}><option value="">All services</option>{SERVICES.map(t => <option key={t}>{t}</option>)}</select>
      <select className="select" value={src} onChange={e => setSrc(e.target.value)}><option value="">All sources</option>{[...new Set([...SOURCES, ...s.db.contacts.map(c => c.source)])].map(t => <option key={t}>{t}</option>)}</select>
      <PeopleSelect value={owner || null} onChange={v => setOwner(v || '')} noneLabel="All owners" />
      {filtered && <button className="btn ghost sm" onClick={() => { setQ(''); setTag(''); setSrc(''); setSvc(''); setOwner(''); }}>Clear filters</button>}
    </div>
    {sel.size > 0 && <div className="bulk rise">
      <b className="num">{sel.size} selected</b>
      <button className="btn sm" onClick={() => setBulkTag(true)}><LuTag />Add tag</button>
      <Menu button={o => <button className="btn sm" onClick={o}><LuUser />Assign<LuChevronDown /></button>}>{close => <>{s.db.profiles.filter(p => p.active).map(p => <button key={p.id} onClick={() => { sel.forEach(id => s.update('contacts', id, { owner_id: p.id, updated_at: now() })); s.toast(`Assigned to ${p.full_name}`); close(); }}><Avatar name={p.full_name} color={p.color} size={22} />{p.full_name}</button>)}</>}</Menu>
      <button className="btn sm" onClick={exportCsv}><LuDownload />Export</button>
      {can('delete') && <button className="btn sm danger" onClick={del}><LuTrash2 />Delete</button>}
      <button className="btn ghost sm sp" onClick={() => setSel(new Set())}>Clear</button>
    </div>}
    {rows.length === 0 ? <Empty icon={<LuUsers />} title={filtered ? 'No contacts match these filters' : 'No contacts yet'} text={filtered ? 'Try clearing a filter.' : 'Add your first contact or import a CSV.'} action={!filtered && <button className="btn primary" onClick={() => setAdding(true)}><LuUserPlus />Add contact</button>} /> :
      <div className="tbl-wrap rise">
        <table className="tbl">
          <thead><tr>
            <th style={{ width: 40 }}><input type="checkbox" className="chk" checked={allSel} onChange={() => setSel(allSel ? new Set() : new Set(shown.map(c => c.id)))} aria-label="Select all" /></th>
            {th('name', 'Name')}<th>Phone</th>{th('company', 'Company')}<th>Service</th><th>Tags</th><th>Owner</th>{th('created_at', 'Added')}
          </tr></thead>
          <tbody>{shown.map(c => <tr key={c.id} className={sel.has(c.id) ? 'sel' : ''} onClick={() => go(`/contacts/${c.id}`)}>
            <td onClick={e => e.stopPropagation()}><input type="checkbox" className="chk" checked={sel.has(c.id)} onChange={() => toggle(c.id)} aria-label={`Select ${fullName(c)}`} /></td>
            <td><div className="who"><Avatar name={fullName(c)} size={34} /><div style={{ minWidth: 0 }}><b>{fullName(c)}</b><span>{c.email || '—'}</span></div></div></td>
            <td className="muted" style={{ whiteSpace: 'nowrap' }}>{c.phone || '—'}</td>
            <td>{c.company || <span className="faint">—</span>}</td>
            <td>{c.service ? <span className="badge">{c.service}</span> : <span className="faint">—</span>}</td>
            <td><div className="row wrap" style={{ gap: 4 }}>{c.tags.slice(0, 3).map(t => <span className="tag" key={t}>{t}</span>)}{c.tags.length > 3 && <span className="faint">+{c.tags.length - 3}</span>}</div></td>
            <td><PersonAvatar id={c.owner_id} /></td>
            <td className="muted" style={{ whiteSpace: 'nowrap' }}>{when(c.created_at)}</td>
          </tr>)}</tbody>
        </table>
        {rows.length > limit && <div style={{ padding: 14, textAlign: 'center' }}><button className="btn" onClick={() => setLimit(l => l + 50)}>Show more ({rows.length - limit} left)</button></div>}
      </div>}
    {adding && <AddContact onClose={() => setAdding(false)} />}
    {importing && <ImportCsv onClose={() => setImporting(false)} />}
    {bulkTag && <BulkTag ids={[...sel]} onClose={() => setBulkTag(false)} />}
    {csvOut !== null && <Modal title="Export contacts" onClose={() => setCsvOut(null)} wide footer={<><button className="btn" onClick={() => setCsvOut(null)}>Close</button><button className="btn primary" onClick={async () => { try { await navigator.clipboard.writeText(csvOut); s.toast('CSV copied'); } catch { s.toast('Select the text and copy it manually', 'err'); } }}>Copy CSV</button></>}>
      <p className="muted" style={{ margin: 0 }}>{csvOut.split('\n').length - 1} contacts. Copy this and paste it into Excel or Google Sheets.</p>
      <textarea className="textarea" readOnly value={csvOut} style={{ minHeight: 260, fontFamily: 'ui-monospace,monospace', fontSize: 12 }} onFocus={e => e.currentTarget.select()} />
    </Modal>}
  </>;
}

function BulkTag({ ids, onClose }: { ids: string[]; onClose: () => void }) {
  const s = useStore(); const [tags, setTags] = useState<string[]>([]);
  const apply = () => { ids.forEach(id => { const c = s.db.contacts.find(x => x.id === id); if (c) s.update('contacts', id, { tags: [...new Set([...c.tags, ...tags])], updated_at: now() }); }); s.toast(`Tagged ${ids.length} contacts`); onClose(); };
  return <Modal title={`Add tags to ${ids.length} contacts`} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!tags.length} onClick={apply}>Add tags</button></>}>
    <TagInput tags={tags} onChange={setTags} suggestions={allTags()} />
  </Modal>;
}

/* ======================= add contact ======================= */
export function AddContact({ onClose, onCreated }: { onClose: () => void; onCreated?: (c: Contact) => void }) {
  const s = useStore();
  const [c, setC] = useState<Contact>({ id: uid(), first_name: '', last_name: '', email: '', phone: '', company: '', source: 'Manual', service: '', tags: [], owner_id: s.me?.id || null, custom: {}, dnd: false, created_at: now(), updated_at: now() });
  const [withOpp, setWithOpp] = useState(true);
  const pipes = [...s.db.pipelines].sort((a, b) => a.position - b.position);
  const [pid, setPid] = useState(s.settings.intake_pipeline_id || pipes[0]?.id || '');
  const stages = s.db.stages.filter(x => x.pipeline_id === pid).sort((a, b) => a.position - b.position);
  const [sid, setSid] = useState(''); const [value, setValue] = useState('');
  const [err, setErr] = useState('');
  const set = (p: Partial<Contact>) => setC(x => ({ ...x, ...p }));
  const dupe = c.email.trim() && s.db.contacts.find(x => x.email.toLowerCase() === c.email.trim().toLowerCase());
  const save = async () => {
    if (!c.first_name.trim() && !c.email.trim() && !c.phone.trim()) return setErr('Add at least a name, email or phone number.');
    const row = { ...c, first_name: c.first_name.trim(), last_name: c.last_name.trim(), email: c.email.trim(), created_at: now(), updated_at: now() };
    await s.insert('contacts', row);
    s.log('contact_created', `Contact added manually by ${s.me?.full_name}`, { contact_id: row.id });
    if (withOpp && pid) {
      const stage = s.db.stages.find(x => x.id === (sid || stages[0]?.id));
      if (stage) {
        const oid = uid();
        await s.insert('opportunities', { id: oid, title: `${row.company || fullName(row)}${row.service ? ' · ' + row.service : ''}`, contact_id: row.id, pipeline_id: pid, stage_id: stage.id, value: +value || 0, status: 'open', owner_id: row.owner_id, service: row.service, close_date: null, position: 0, created_at: now(), updated_at: now(), stage_changed_at: now() });
        s.log('opportunity_created', `Opportunity opened in ${stage.name}`, { contact_id: row.id, opportunity_id: oid });
      }
    }
    s.toast(`${fullName(row)} added`); onCreated ? onCreated(row) : go(`/contacts/${row.id}`); onClose();
  };
  return <Modal title="Add contact" onClose={onClose} wide footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={save}>Save contact</button></>}>
    <div className="grid2">
      <label className="field"><span>First name</span><input className="input" autoFocus value={c.first_name} onChange={e => set({ first_name: e.target.value })} /></label>
      <label className="field"><span>Last name</span><input className="input" value={c.last_name} onChange={e => set({ last_name: e.target.value })} /></label>
      <label className="field"><span>Email</span><input className="input" type="email" value={c.email} onChange={e => set({ email: e.target.value })} /></label>
      <label className="field"><span>Phone</span><input className="input" type="tel" value={c.phone} onChange={e => set({ phone: e.target.value })} placeholder="+44…" /></label>
      <label className="field"><span>Company</span><input className="input" value={c.company} onChange={e => set({ company: e.target.value })} /></label>
      <label className="field"><span>Service</span><select className="select" value={c.service} onChange={e => set({ service: e.target.value })}><option value="">—</option>{SERVICES.map(x => <option key={x}>{x}</option>)}</select></label>
      <label className="field"><span>Source</span><select className="select" value={c.source} onChange={e => set({ source: e.target.value })}>{SOURCES.map(x => <option key={x}>{x}</option>)}</select></label>
      <label className="field"><span>Owner</span><PeopleSelect value={c.owner_id} onChange={v => set({ owner_id: v })} /></label>
      {[...s.db.field_defs].sort((a, b) => a.position - b.position).map(d => <label key={d.id} className="field"><span>{d.label}</span><FieldInput def={d} value={c.custom[d.key]} onChange={v => set({ custom: { ...c.custom, [d.key]: v } })} /></label>)}
    </div>
    <div className="field"><span>Tags</span><TagInput tags={c.tags} onChange={t => set({ tags: t })} suggestions={allTags()} /></div>
    {dupe && <div className="err">A contact with this email already exists: <a href={`#/contacts/${dupe.id}`} onClick={onClose} style={{ textDecoration: 'underline' }}>{fullName(dupe)}</a></div>}
    <div className="card" style={{ padding: 14, background: 'var(--bg-2)' }}>
      <label className="row" style={{ cursor: 'pointer' }}><input type="checkbox" className="chk" checked={withOpp} onChange={e => setWithOpp(e.target.checked)} /><b style={{ fontFamily: 'var(--f-head)' }}>Also open an opportunity</b></label>
      {withOpp && <div className="grid3" style={{ marginTop: 12 }}>
        <label className="field"><span>Pipeline</span><select className="select" value={pid} onChange={e => { setPid(e.target.value); setSid(''); }}>{pipes.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label className="field"><span>Stage</span><select className="select" value={sid || stages[0]?.id || ''} onChange={e => setSid(e.target.value)}>{stages.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <label className="field"><span>Value</span><input className="input" type="number" min="0" value={value} onChange={e => setValue(e.target.value)} placeholder="0" /></label>
      </div>}
    </div>
    {err && <div className="err">{err}</div>}
  </Modal>;
}

/* ======================= CSV import ======================= */
function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let f = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; continue; }
    if (ch === '"') q = true; else if (ch === ',' || ch === ';' && !text.includes(',')) { row.push(f); f = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += ch;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim()));
}
const STD: { key: string; label: string; match: RegExp }[] = [
  { key: 'first_name', label: 'First name', match: /^(first|first.?name|given)/i },
  { key: 'last_name', label: 'Last name', match: /^(last|last.?name|surname|family)/i },
  { key: 'full_name', label: 'Full name (split automatically)', match: /^(name|full.?name|contact.?name)$/i },
  { key: 'email', label: 'Email', match: /e-?mail/i },
  { key: 'phone', label: 'Phone', match: /phone|mobile|tel|whatsapp/i },
  { key: 'company', label: 'Company', match: /company|business|organi[sz]ation/i },
  { key: 'source', label: 'Source', match: /source/i },
  { key: 'service', label: 'Service', match: /service|interest/i },
  { key: 'tags', label: 'Tags (comma or ; separated)', match: /tags?/i },
];
function ImportCsv({ onClose }: { onClose: () => void }) {
  const s = useStore();
  const [rows, setRows] = useState<string[][] | null>(null); const [map, setMap] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>(['imported']); const [owner, setOwner] = useState<string | null>(s.me?.id || null);
  const [skipDupes, setSkipDupes] = useState(true); const [done, setDone] = useState<{ added: number; skipped: number } | null>(null); const [paste, setPaste] = useState('');
  const defs = s.db.field_defs;
  const load = (text: string) => {
    const r = parseCsv(text); if (r.length < 2) { s.toast('That file has no rows to import', 'err'); return; }
    setRows(r);
    setMap(r[0].map(h => STD.find(f => f.match.test(h.trim()))?.key || defs.find(d => d.label.toLowerCase() === h.trim().toLowerCase() || d.key === h.trim().toLowerCase())?.key && 'custom:' + defs.find(d => d.label.toLowerCase() === h.trim().toLowerCase() || d.key === h.trim().toLowerCase())!.key || ''));
  };
  const run = async () => {
    if (!rows) return;
    const existing = new Set(s.db.contacts.map(c => c.email.toLowerCase()).filter(Boolean));
    const out: Contact[] = []; let skipped = 0;
    for (const r of rows.slice(1)) {
      const c: Contact = { id: uid(), first_name: '', last_name: '', email: '', phone: '', company: '', source: 'Import', service: '', tags: [...tags], owner_id: owner, custom: {}, dnd: false, created_at: now(), updated_at: now() };
      map.forEach((k, i) => {
        const v = (r[i] || '').trim(); if (!k || !v) return;
        if (k === 'full_name') { const [a, ...b] = v.split(/\s+/); c.first_name ||= a; c.last_name ||= b.join(' '); }
        else if (k === 'tags') c.tags = [...new Set([...c.tags, ...v.split(/[;,]/).map(x => x.trim().toLowerCase()).filter(Boolean)])];
        else if (k.startsWith('custom:')) c.custom[k.slice(7)] = v;
        else (c as any)[k] = v;
      });
      if (!c.first_name && !c.email && !c.phone) { skipped++; continue; }
      if (skipDupes && c.email && existing.has(c.email.toLowerCase())) { skipped++; continue; }
      if (c.email) existing.add(c.email.toLowerCase());
      out.push(c);
    }
    s.quiet = true; try { for (let i = 0; i < out.length; i += 200) await s.insert('contacts', out.slice(i, i + 200)); } finally { s.quiet = false; }
    setDone({ added: out.length, skipped });
  };
  return <Modal title="Import contacts from CSV" onClose={onClose} wide footer={done ? <button className="btn primary" onClick={onClose}>Done</button> : rows ? <><button className="btn" onClick={() => setRows(null)}>Back</button><button className="btn primary" onClick={run}>Import {rows.length - 1} rows</button></> : <button className="btn" onClick={onClose}>Cancel</button>}>
    {done ? <Empty icon={<LuUpload />} title={`${done.added} contacts imported`} text={done.skipped ? `${done.skipped} rows skipped (duplicates or empty).` : 'Nothing was skipped.'} /> :
      !rows ? <>
        <label className="empty" style={{ cursor: 'pointer' }}><LuUpload /><b>Choose a .csv file</b><span>Export from Excel, Google Sheets, GoHighLevel or any CRM. The first row must be column headers.</span>
          <input type="file" accept=".csv,text/csv" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) f.text().then(load); }} /></label>
        <div className="field"><span>…or paste CSV text</span><textarea className="textarea" value={paste} onChange={e => setPaste(e.target.value)} placeholder={'First name,Last name,Email,Phone\nJane,Doe,jane@example.com,+44…'} /></div>
        <div><button className="btn" disabled={!paste.trim()} onClick={() => load(paste)}>Use pasted text</button></div>
      </> : <>
        <p className="muted" style={{ margin: 0 }}>Match each column to a contact field. We guessed where we could.</p>
        <div className="tbl-wrap"><table className="tbl" style={{ minWidth: 0 }}><thead><tr><th>Column in your file</th><th>Example</th><th>Import as</th></tr></thead><tbody>
          {rows[0].map((h, i) => <tr key={i} style={{ cursor: 'default' }}><td><b>{h || `Column ${i + 1}`}</b></td><td className="muted">{rows[1]?.[i] || '—'}</td><td>
            <select className="select" value={map[i]} onChange={e => setMap(m => m.map((x, j) => j === i ? e.target.value : x))}>
              <option value="">Don't import</option>{STD.map(f => <option key={f.key} value={f.key}>{f.label}</option>)}
              {defs.length > 0 && <optgroup label="Custom fields">{defs.map(d => <option key={d.id} value={'custom:' + d.key}>{d.label}</option>)}</optgroup>}
            </select></td></tr>)}
        </tbody></table></div>
        <div className="grid2">
          <div className="field"><span>Tag every imported contact</span><TagInput tags={tags} onChange={setTags} suggestions={allTags()} /></div>
          <label className="field"><span>Owner</span><PeopleSelect value={owner} onChange={setOwner} /></label>
        </div>
        <label className="row" style={{ cursor: 'pointer' }}><input type="checkbox" className="chk" checked={skipDupes} onChange={e => setSkipDupes(e.target.checked)} />Skip rows whose email already exists</label>
      </>}
  </Modal>;
}

/* ======================= contact detail ======================= */
export function ContactDetail({ id }: { id: string }) {
  const s = useStore(); const confirm = useConfirm();
  const c = s.db.contacts.find(x => x.id === id);
  const [tab, setTab] = useState<'activity' | 'messages' | 'opps' | 'appts' | 'docs' | 'tasks' | 'notes'>('activity');
  const [booking, setBooking] = useState(false); const [enrolling, setEnrolling] = useState(false); const [openAppt, setOpenAppt] = useState<string | null>(null);
  const [note, setNote] = useState(''); const [newOpp, setNewOpp] = useState(false); const [newTask, setNewTask] = useState(false);
  const [openOpp, setOpenOpp] = useState<string | null>(null); const [openTask, setOpenTask] = useState<string | null>(null);
  const [showCustom, setShowCustom] = useState(true);
  if (!c) return <Empty icon={<LuUsers />} title="Contact not found" text="It may have been deleted." action={<a className="btn" href="#/contacts">Back to contacts</a>} />;
  const upd = (p: Partial<Contact>) => s.updateSoon('contacts', c.id, { ...p, updated_at: now() });
  const opps = s.db.opportunities.filter(o => o.contact_id === c.id).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const tasks = s.db.tasks.filter(t => t.contact_id === c.id).sort((a, b) => (a.status === 'done' ? 1 : 0) - (b.status === 'done' ? 1 : 0) || (a.due_at || '9').localeCompare(b.due_at || '9'));
  const notes = s.db.notes.filter(n => n.contact_id === c.id).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const acts = s.db.activities.filter(a => a.contact_id === c.id);
  const appts = s.db.appointments.filter(a => a.contact_id === c.id).sort((a, b) => b.start_at.localeCompare(a.start_at));
  const docs = s.db.documents.filter(d => d.contact_id === c.id).sort((a, b) => b.created_at.localeCompare(a.created_at));

  const feed = [
    ...notes.map(n => ({ k: 'n' + n.id, at: n.created_at, ic: 'note', icon: <LuStickyNote />, body: <div className="note-box">{n.body}</div>, who: profileName(n.author_id), label: 'Note' })),
    ...acts.map(a => ({ k: 'a' + a.id, at: a.created_at, ic: a.type === 'stage_changed' ? 'stage' : a.type === 'won' ? 'won' : a.type.startsWith('task') ? 'task' : '', icon: a.type === 'won' ? <LuTrophy /> : a.type === 'stage_changed' ? <LuKanban /> : a.type.startsWith('task') ? <LuSquareCheckBig /> : <LuActivity />, body: <p>{a.summary}</p>, who: a.actor_id ? profileName(a.actor_id) : 'System', label: '' })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  const addNote = async () => { if (!note.trim()) return; await s.insert('notes', { id: uid(), contact_id: c.id, body: note.trim(), author_id: s.me?.id || null, created_at: now() }); setNote(''); s.toast('Note added'); };
  const del = async () => { if (await confirm({ title: `Delete ${fullName(c)}?`, text: 'Their notes, tasks and history are deleted too. This cannot be undone.', ok: 'Delete contact', danger: true })) { await s.remove('contacts', c.id); s.toast('Contact deleted'); go('/contacts'); } };
  const open = opps.filter(o => o.status === 'open').reduce((a, o) => a + o.value, 0);
  const won = opps.filter(o => o.status === 'won').reduce((a, o) => a + o.value, 0);

  return <>
    <div className="row rise"><a className="btn ghost sm" href="#/contacts"><LuArrowLeft />Contacts</a>{can('delete') && <button className="btn danger sm sp" onClick={del}><LuTrash2 />Delete</button>}</div>
    <div className="cd">
      <div className="cd-side rise">
        <div className="card cd-hero">
          <Avatar name={fullName(c)} size={72} />
          <div><h2>{fullName(c)}</h2><p className="muted" style={{ margin: '4px 0 0' }}>{c.company || 'No company'}{c.service ? ` · ${c.service}` : ''}</p></div>
          <div className="quick">
            {c.email && <a className="btn sm" href={`mailto:${c.email}`} title={c.email}><LuMail />Email</a>}
            {c.phone && <a className="btn sm" href={`tel:${c.phone.replace(/\s/g, '')}`} title={c.phone}><LuPhone />Call</a>}
            <button className="btn sm" onClick={() => setBooking(true)}><LuCalendarDays />Book</button>
            <Menu button={o => <button className="btn sm icon" onClick={o} aria-label="More actions"><LuEllipsis /></button>}>{close => <>
              <button onClick={() => { close(); setTab('messages'); }}><LuMessageSquare />Send a message</button>
              <button onClick={() => { close(); setNewTask(true); }}><LuSquareCheckBig />Add a task</button>
              <button onClick={async () => { close(); const d = newDoc('proposal', { contact_id: c.id, opportunity_id: opps.find(o => o.status === 'open')?.id || null, title: c.service ? `${c.service} for ${c.company || fullName(c)}` : 'Proposal' }); await s.insert('documents', d); go(`/documents/${d.id}`); }}><LuStickyNote />New proposal</button>
              <button onClick={async () => { close(); const d = newDoc('invoice', { contact_id: c.id, opportunity_id: opps.find(o => o.status !== 'lost')?.id || null }); await s.insert('documents', d); go(`/documents/${d.id}`); }}><LuReceipt />New invoice</button>
              <button onClick={() => { close(); setEnrolling(true); }}><LuZap />Add to an automation</button>
            </>}</Menu>
          </div>
          <div className="row" style={{ gap: 18, marginTop: 4 }}>
            <div><div className="faint" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '.08em' }}>Open</div><b className="num">{money(open)}</b></div>
            <div><div className="faint" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '.08em' }}>Won</div><b className="num" style={{ color: 'var(--good)' }}>{money(won)}</b></div>
          </div>
        </div>
        <div className="card kv">
          <div className="card-h" style={{ margin: 0 }}><h3>Contact details</h3></div>
          <div className="grid2" style={{ gap: 10 }}>
            <label><span>First name</span><input className="inline" value={c.first_name} onChange={e => upd({ first_name: e.target.value })} /></label>
            <label><span>Last name</span><input className="inline" value={c.last_name} onChange={e => upd({ last_name: e.target.value })} /></label>
          </div>
          <label><span>Email</span><input className="inline" type="email" value={c.email} placeholder="Add email" onChange={e => upd({ email: e.target.value })} /></label>
          <label><span>Phone</span><input className="inline" type="tel" value={c.phone} placeholder="Add phone" onChange={e => upd({ phone: e.target.value })} /></label>
          <label><span>Company</span><input className="inline" value={c.company} placeholder="Add company" onChange={e => upd({ company: e.target.value })} /></label>
          <label><span>Service</span><select className="inline" value={c.service} onChange={e => upd({ service: e.target.value })}><option value="">—</option>{SERVICES.map(x => <option key={x}>{x}</option>)}</select></label>
          <label><span>Source</span><select className="inline" value={c.source} onChange={e => upd({ source: e.target.value })}>{[...new Set([...SOURCES, c.source])].map(x => <option key={x}>{x}</option>)}</select></label>
          <label><span>Owner</span><PeopleSelect className="inline" value={c.owner_id} onChange={v => upd({ owner_id: v })} /></label>
          <div><span className="faint" style={{ font: '600 10.5px var(--f-head)', letterSpacing: '.09em', textTransform: 'uppercase' }}>Tags</span><div style={{ marginTop: 6 }}><TagInput tags={c.tags} onChange={t => upd({ tags: t })} suggestions={allTags()} /></div></div>
          <label className="dnd"><input type="checkbox" className="chk" checked={c.dnd} onChange={e => upd({ dnd: e.target.checked })} />Do not contact (blocks future emails and automations)</label>
          <p className="faint" style={{ fontSize: 12, margin: 0 }}>Added {dateStr(c.created_at)} · Changes save automatically</p>
        </div>
        {s.db.field_defs.length > 0 && <div className="card kv">
          <button className="card-h" style={{ margin: 0, border: 0, background: 'none', padding: 0, cursor: 'pointer', width: '100%' }} onClick={() => setShowCustom(x => !x)}><h3>Custom fields</h3>{showCustom ? <LuChevronDown className="sp" /> : <LuChevronRight className="sp" />}</button>
          {showCustom && [...s.db.field_defs].sort((a, b) => a.position - b.position).map(d => <label key={d.id}><span>{d.label}</span><FieldInput def={d} cls="inline" value={c.custom[d.key]} onChange={v => upd({ custom: { ...c.custom, [d.key]: v } })} /></label>)}
          {can('manage_fields') && showCustom && <a href="#/settings/fields" className="faint" style={{ fontSize: 12 }}>Manage custom fields →</a>}
        </div>}
      </div>

      <div className="stack rise" style={{ gap: 16 }}>
        <div className="tabs">
          {([['activity', `Activity`], ['messages', `Messages (${s.db.messages.filter(m => m.contact_id === c.id).length})`], ['opps', `Opportunities (${opps.length})`], ['appts', `Appointments (${appts.length})`], ['docs', `Proposals & invoices (${docs.length})`], ['tasks', `Tasks (${tasks.filter(t => t.status !== 'done').length})`], ['notes', `Notes (${notes.length})`]] as const).map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
        </div>
        {(tab === 'activity' || tab === 'notes') && <div className="card composer">
          <textarea className="textarea" placeholder={`Add a note about ${c.first_name || 'this contact'}…`} value={note} onChange={e => setNote(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) addNote(); }} />
          <div className="row"><span className="kbd-hint">Ctrl + Enter to save</span><button className="btn primary sm sp" disabled={!note.trim()} onClick={addNote}>Add note</button></div>
        </div>}
        {tab === 'activity' && (feed.length ? <div className="card timeline">{feed.map(f => <div className="tl" key={f.k}><span className={`ic ${f.ic}`}>{f.icon}</span><div style={{ display: 'grid', gap: 6 }}>{f.body}<span className="when">{f.who} · {when(f.at)}</span></div></div>)}</div> : <Empty icon={<LuActivity />} title="No activity yet" />)}
        {tab === 'notes' && (notes.length ? <div className="stack">{notes.map(n => <div key={n.id} className="card" style={{ display: 'grid', gap: 8 }}><div className="note-box">{n.body}</div><div className="row"><span className="faint" style={{ fontSize: 12 }}>{profileName(n.author_id)} · {when(n.created_at)}</span>{(can('delete') || n.author_id === s.me?.id) && <button className="btn ghost sm icon sp" onClick={() => s.remove('notes', n.id)} aria-label="Delete note"><LuTrash2 /></button>}</div></div>)}</div> : <Empty icon={<LuStickyNote />} title="No notes yet" />)}
        {tab === 'opps' && <div className="stack">
          <div className="row"><button className="btn primary sm sp" onClick={() => setNewOpp(true)}><LuPlus />New opportunity</button></div>
          {opps.length ? opps.map(o => { const st = s.db.stages.find(x => x.id === o.stage_id); const p = s.db.pipelines.find(x => x.id === o.pipeline_id); return <button key={o.id} className={`ocard ${o.status}`} style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => setOpenOpp(o.id)}>
            <div className="row"><b>{o.title}</b><span className="val sp">{money(o.value)}</span></div>
            <div className="m"><span className="dot" style={{ background: st?.color }} />{p?.name} · {st?.name}{o.status !== 'open' && <span className={`badge ${o.status === 'won' ? 'good' : 'bad'}`}>{o.status}</span>}<span className="sp">{when(o.updated_at)}</span></div>
          </button>; }) : <Empty icon={<LuKanban />} title="No opportunities" text="Open one to track this contact in a pipeline." />}
        </div>}
        {tab === 'messages' && <div className="card" style={{ padding: 0, overflow: 'hidden' }}><Thread c={c} /></div>}
        {tab === 'appts' && <div className="stack">
          <div className="row"><button className="btn primary sm sp" onClick={() => setBooking(true)}><LuPlus />Book appointment</button></div>
          {appts.length ? appts.map(a => { const cal = s.db.calendars.find(k => k.id === a.calendar_id); return <div key={a.id} className="task" style={{ gridTemplateColumns: '6px minmax(0,1fr) auto' }} onClick={() => setOpenAppt(a.id)}>
            <span style={{ width: 4, alignSelf: 'stretch', borderRadius: 4, background: cal?.color }} />
            <div><b>{cal?.name || 'Appointment'}</b><div className="meta"><span>{new Date(a.start_at).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span><span className={`badge ${APPT_STATUS[a.status].cls}`} style={{ height: 20 }}>{APPT_STATUS[a.status].label}</span></div></div>
            <PersonAvatar id={a.assignee_id} /></div>; }) : <Empty icon={<LuCalendarDays />} title="No appointments" />}
        </div>}
        {tab === 'docs' && <div className="stack">{docs.length ? docs.map(d => <a key={d.id} href={`#/documents/${d.id}`} className="task" style={{ gridTemplateColumns: '22px minmax(0,1fr) auto' }}>
          {d.kind === 'proposal' ? <LuStickyNote style={{ width: 18, color: 'var(--info)' }} /> : <LuReceipt style={{ width: 18, color: 'var(--accent)' }} />}
          <div><b>{d.number} · {d.title}</b><div className="meta"><span>{docTotalStr(d)}</span><span className={`badge ${DOC_STATUS[d.status].cls}`} style={{ height: 20 }}>{DOC_STATUS[d.status].label}</span><span>{when(d.created_at)}</span></div></div><span /></a>) : <Empty icon={<LuReceipt />} title="No proposals or invoices yet" text="Use the ⋯ menu above to create one." />}</div>}
        {tab === 'tasks' && <div className="stack">
          <div className="row"><button className="btn primary sm sp" onClick={() => setNewTask(true)}><LuPlus />New task</button></div>
          {tasks.length ? tasks.map(t => <TaskRow key={t.id} t={t} onOpen={() => setOpenTask(t.id)} />) : <Empty icon={<LuSquareCheckBig />} title="No tasks" />}
        </div>}
      </div>
    </div>
    {newOpp && <NewOppModal contactId={c.id} onClose={() => setNewOpp(false)} />}
    {newTask && <TaskModal preset={{ contact_id: c.id }} onClose={() => setNewTask(false)} />}
    {openTask && <TaskModal id={openTask} onClose={() => setOpenTask(null)} />}
    {openOpp && <OppDrawer id={openOpp} onClose={() => setOpenOpp(null)} />}
    {booking && <ApptModal preset={{ contact_id: c.id }} onClose={() => setBooking(false)} />}
    {openAppt && <ApptModal id={openAppt} onClose={() => setOpenAppt(null)} />}
    {enrolling && <Modal title={`Add ${c.first_name || 'contact'} to an automation`} onClose={() => setEnrolling(false)}>
      {s.db.automations.length ? <div className="list">{s.db.automations.map(a => <div key={a.id}><div style={{ minWidth: 0 }}><b style={{ fontSize: 13.5, display: 'block' }}>{a.name}</b><span className="faint" style={{ fontSize: 12 }}>{a.active ? 'On' : 'Off'} · {s.db.automation_runs.some(r => r.automation_id === a.id && r.contact_id === c.id && ['running', 'waiting'].includes(r.status)) ? 'already enrolled' : 'not enrolled'}</span></div>
        <button className="btn sm sp" onClick={() => { if (s.mode !== 'demo') { s.toast('Live enrolment starts once the server runner is connected', 'err'); return; } fire('manual', { contact_id: c.id, automation_id: a.id }); s.toast('Added to automation'); setEnrolling(false); }}><LuZap />Add</button></div>)}</div> : <Empty icon={<LuZap />} title="No automations yet" action={<a className="btn" href="#/automations">Create one</a>} />}
    </Modal>}
  </>;
}
