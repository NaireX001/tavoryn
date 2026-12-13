import React, { useState } from 'react';
import { LuUserPlus, LuShield, LuPlus, LuTrash2, LuGripVertical, LuCheck, LuMinus, LuEllipsis, LuLogOut } from 'react-icons/lu';
import { store, useStore, uid, now, can, ROLE_INFO } from '../data/store';
import { FieldDef, FieldType, Role } from '../data/types';
import { Avatar, Modal, Empty, Menu, useConfirm, dateStr } from '../ui/kit';

const TABS: [string, string, (() => boolean)?][] = [
  ['profile', 'My profile'], ['team', 'Team'], ['roles', 'Roles & permissions'], ['fields', 'Custom fields'], ['workspace', 'Workspace'],
];

export function Settings({ tab }: { tab: string }) {
  return <>
    <div className="ph rise"><div><h2>Settings</h2><p>Your profile, the team, custom fields and workspace.</p></div></div>
    <div className="set">
      <nav className="set-nav">{TABS.map(([k, l]) => <a key={k} href={`#/settings/${k}`} className={tab === k ? 'on' : ''}>{l}</a>)}<button className="set-out" onClick={() => store.signOut()}><LuLogOut />Sign out</button></nav>
      <div className="stack rise" style={{ gap: 16 }}>
        {tab === 'profile' && <Profile />}
        {tab === 'team' && <Team />}
        {tab === 'roles' && <Roles />}
        {tab === 'fields' && <Fields />}
        {tab === 'workspace' && <Workspace />}
      </div>
    </div>
  </>;
}

const COLORS = ['#ec7a22', '#4aa3df', '#8b7cf6', '#5fb88c', '#e0607e', '#e8c547', '#9aa0a6'];
function Profile() {
  const s = useStore(); const me = s.me!;
  const upd = (p: any) => { s.updateSoon('profiles', me.id, p); s.me = { ...me, ...p }; };
  return <div className="card stack">
    <div className="row"><Avatar name={me.full_name} color={me.color} size={56} /><div><h3>{me.full_name}</h3><span className="muted">{me.email} · {ROLE_INFO[me.role].label}</span></div></div>
    <div className="grid2">
      <label className="field"><span>Full name</span><input className="input" value={me.full_name} onChange={e => upd({ full_name: e.target.value })} /></label>
      <label className="field"><span>Job title</span><input className="input" value={me.title} onChange={e => upd({ title: e.target.value })} /></label>
    </div>
    <div className="field"><span>Avatar colour</span><div className="swatches">{COLORS.map(c => <button key={c} className={me.color === c ? 'on' : ''} style={{ background: c, width: 28, height: 28 }} onClick={() => upd({ color: c })} aria-label={c} />)}</div></div>
    <div className="row"><button className="btn" onClick={async () => { if (s.mode === 'demo') return s.toast('Password changes work once Supabase is connected'); try { await s.adapter.resetPassword(me.email); s.toast('Password reset link sent to your email'); } catch (e: any) { s.toast(e.message, 'err'); } }}>Change password</button></div>
  </div>;
}

function Team() {
  const s = useStore(); const confirm = useConfirm(); const [inviting, setInviting] = useState(false);
  const people = [...s.db.profiles].sort((a, b) => Number(b.active) - Number(a.active) || a.created_at.localeCompare(b.created_at));
  const admin = can('manage_team');
  const admins = s.db.profiles.filter(p => p.role === 'admin' && p.active).length;
  const setRole = (id: string, role: Role) => { if (id === s.me?.id && role !== 'admin' && admins <= 1) return s.toast('You are the only admin. Make someone else admin first.', 'err'); s.update('profiles', id, { role }); };
  return <>
    <div className="card" style={{ padding: 0 }}>
      <div className="card-h" style={{ padding: '18px 18px 0' }}><h3>Team members</h3><span className="badge">{people.filter(p => p.active).length} active</span>{admin && <button className="btn primary sm sp" onClick={() => setInviting(true)}><LuUserPlus />Add member</button>}</div>
      {people.map(p => <div className="member" key={p.id} style={{ opacity: p.active ? 1 : .5 }}>
        <Avatar name={p.full_name} color={p.color} size={40} />
        <div style={{ minWidth: 0 }}><b style={{ fontFamily: 'var(--f-head)', display: 'block' }}>{p.full_name}{p.id === s.me?.id && <span className="faint"> (you)</span>}</b><span className="muted" style={{ fontSize: 12.5 }}>{p.title || '—'} · {p.email}</span></div>
        {admin ? <select className="select" style={{ height: 34 }} value={p.role} onChange={e => setRole(p.id, e.target.value as Role)}>{(['admin', 'manager', 'member'] as Role[]).map(r => <option key={r} value={r}>{ROLE_INFO[r].label}</option>)}</select> : <span className="badge">{ROLE_INFO[p.role].label}</span>}
        <span className={`badge ${p.active ? 'good' : ''}`}>{p.active ? 'Active' : 'Deactivated'}</span>
        {admin && p.id !== s.me?.id ? <Menu button={o => <button className="btn ghost sm icon" onClick={o} aria-label="More"><LuEllipsis /></button>}>{close => <>
          <button onClick={async () => { close(); if (!p.active || await confirm({ title: `Deactivate ${p.full_name}?`, text: 'They will no longer be able to sign in. Their records stay assigned to them until you reassign them.', ok: 'Deactivate', danger: true })) s.update('profiles', p.id, { active: !p.active }); }}>{p.active ? 'Deactivate' : 'Reactivate'}</button>
        </>}</Menu> : <span />}
      </div>)}
    </div>
    {!admin && <p className="muted">Only admins can add members or change roles.</p>}
    {inviting && <Invite onClose={() => setInviting(false)} />}
  </>;
}

function Invite({ onClose }: { onClose: () => void }) {
  const s = useStore(); const [email, setEmail] = useState(''); const [name, setName] = useState(''); const [title, setTitle] = useState(''); const [role, setRole] = useState<Role>('member'); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const go = async () => {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setErr('Enter a valid email.');
    if (s.db.profiles.some(p => p.email.toLowerCase() === email.trim().toLowerCase())) return setErr('This person is already on the team.');
    setBusy(true); try { await s.invite(email.trim(), name.trim() || email.split('@')[0], role, title.trim()); s.toast(s.mode === 'demo' ? 'Member added' : `Invite sent to ${email}`); onClose(); } catch (e: any) { setErr(e.message); } setBusy(false);
  };
  return <Modal title="Add a team member" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={busy} onClick={go}>{s.mode === 'demo' ? 'Add member' : 'Send invite'}</button></>}>
    <p className="muted" style={{ margin: 0 }}>{s.mode === 'demo' ? 'In demo mode the member is added straight away.' : 'They get an email with a link to set their password and sign in.'}</p>
    <div className="grid2">
      <label className="field"><span>Full name</span><input className="input" value={name} onChange={e => setName(e.target.value)} autoFocus /></label>
      <label className="field"><span>Email</span><input className="input" type="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label className="field"><span>Job title</span><input className="input" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. CRM Specialist" /></label>
      <label className="field"><span>Role</span><select className="select" value={role} onChange={e => setRole(e.target.value as Role)}>{(['member', 'manager', 'admin'] as Role[]).map(r => <option key={r} value={r}>{ROLE_INFO[r].label}</option>)}</select></label>
    </div>
    <p className="faint" style={{ fontSize: 12.5, margin: 0 }}>{ROLE_INFO[role].text}</p>
    {err && <div className="err">{err}</div>}
  </Modal>;
}

function Roles() {
  const rows: [string, boolean, boolean, boolean][] = [
    ['See all contacts, opportunities and tasks', true, true, true],
    ['Add and edit contacts, opportunities, notes and tasks', true, true, true],
    ['Move opportunities between stages and pipelines', true, true, true],
    ['Delete contacts, opportunities and tasks', true, true, false],
    ['Create and edit pipelines and stages', true, true, false],
    ['Create and edit custom fields', true, true, false],
    ['Add team members and change roles', true, false, false],
    ['Workspace settings', true, false, false],
  ];
  return <>
    <div className="roles">{(['admin', 'manager', 'member'] as Role[]).map(r => <div className="card" key={r}><div className="row"><LuShield style={{ width: 18, color: 'var(--accent)' }} /><h3>{ROLE_INFO[r].label}</h3></div><p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>{ROLE_INFO[r].text}</p></div>)}</div>
    <div className="card" style={{ overflowX: 'auto' }}><table className="perm"><thead><tr><th>Permission</th><th>Admin</th><th>Manager</th><th>Member</th></tr></thead><tbody>
      {rows.map(([l, ...v]) => <tr key={l}><td>{l}</td>{v.map((y, i) => <td key={i} className={y ? 'y' : 'n'}>{y ? <LuCheck style={{ width: 16 }} /> : <LuMinus style={{ width: 16 }} />}</td>)}</tr>)}
    </tbody></table></div>
    <p className="faint" style={{ fontSize: 12.5 }}>These rules are enforced by the database itself, not just hidden in the interface.</p>
  </>;
}

const TYPES: [FieldType, string][] = [['text', 'Text'], ['textarea', 'Long text'], ['number', 'Number'], ['date', 'Date'], ['select', 'Dropdown'], ['url', 'Link']];
function Fields() {
  const s = useStore(); const confirm = useConfirm(); const [edit, setEdit] = useState<FieldDef | null>(null);
  const defs = [...s.db.field_defs].sort((a, b) => a.position - b.position);
  const ok = can('manage_fields');
  const [dragI, setDragI] = useState<number | null>(null);
  const reorder = (from: number, to: number) => { const l = [...defs]; const [m] = l.splice(from, 1); l.splice(to, 0, m); l.forEach((d, i) => d.position !== i && s.update('field_defs', d.id, { position: i })); };
  return <>
    <div className="card" style={{ padding: 0 }}>
      <div className="card-h" style={{ padding: '18px 18px 6px' }}><h3>Contact custom fields</h3>{ok && <button className="btn primary sm sp" onClick={() => setEdit({ id: uid(), key: '', label: '', type: 'text', options: [], position: defs.length, created_at: now() })}><LuPlus />New field</button>}</div>
      <p className="muted" style={{ padding: '0 18px', margin: '0 0 10px', fontSize: 13 }}>Extra details you want on every contact. They show on the contact page, in imports and exports, and can be filled by the website form. Each has a key like <code>{'{{contact.budget}}'}</code> for email templates later.</p>
      {defs.length === 0 ? <div style={{ padding: 18 }}><Empty icon={<LuPlus />} title="No custom fields yet" /></div> : defs.map((d, i) => <div key={d.id} className="member" style={{ gridTemplateColumns: '24px minmax(0,1fr) 130px 40px' }} draggable={ok} onDragStart={() => setDragI(i)} onDragOver={e => e.preventDefault()} onDrop={() => { if (dragI !== null && dragI !== i) reorder(dragI, i); setDragI(null); }}>
        <span className="grip"><LuGripVertical /></span>
        <div><b style={{ fontFamily: 'var(--f-head)' }}>{d.label}</b><div className="faint" style={{ fontSize: 12 }}><code>{`{{contact.${d.key}}}`}</code>{d.options.length > 0 && ` · ${d.options.join(', ')}`}</div></div>
        <span className="badge">{TYPES.find(t => t[0] === d.type)?.[1]}</span>
        {ok ? <Menu button={o => <button className="btn ghost sm icon" onClick={o} aria-label="More"><LuEllipsis /></button>}>{close => <>
          <button onClick={() => { setEdit(d); close(); }}>Edit</button>
          <button onClick={async () => { close(); if (await confirm({ title: `Delete “${d.label}”?`, text: 'The field is removed from all contacts. Values already saved stay in the database but are hidden.', ok: 'Delete field', danger: true })) s.remove('field_defs', d.id); }} style={{ color: 'var(--bad)' }}>Delete</button>
        </>}</Menu> : <span />}
      </div>)}
    </div>
    {edit && <FieldEditor def={edit} onClose={() => setEdit(null)} />}
  </>;
}
function FieldEditor({ def, onClose }: { def: FieldDef; onClose: () => void }) {
  const s = useStore(); const isNew = !s.db.field_defs.some(d => d.id === def.id);
  const [d, setD] = useState(def); const [opts, setOpts] = useState(def.options.join('\n')); const [err, setErr] = useState('');
  const key = (l: string) => l.toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const save = async () => {
    if (!d.label.trim()) return setErr('Give the field a name.');
    const k = isNew ? key(d.label) : d.key;
    if (!k) return setErr('Use letters or numbers in the name.');
    if (isNew && s.db.field_defs.some(x => x.key === k)) return setErr('A field with this name already exists.');
    const row = { ...d, key: k, label: d.label.trim(), options: d.type === 'select' ? opts.split('\n').map(x => x.trim()).filter(Boolean) : [] };
    if (isNew) await s.insert('field_defs', row); else { const { id, ...p } = row; await s.update('field_defs', d.id, p); }
    s.toast('Field saved'); onClose();
  };
  return <Modal title={isNew ? 'New custom field' : 'Edit field'} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={save}>Save</button></>}>
    <label className="field"><span>Field name</span><input className="input" autoFocus value={d.label} onChange={e => setD({ ...d, label: e.target.value })} placeholder="e.g. Budget" /></label>
    {isNew && d.label && <span className="faint" style={{ fontSize: 12 }}>Key: <code>{`{{contact.${key(d.label)}}}`}</code></span>}
    <label className="field"><span>Type</span><select className="select" value={d.type} onChange={e => setD({ ...d, type: e.target.value as FieldType })}>{TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
    {d.type === 'select' && <label className="field"><span>Options · one per line</span><textarea className="textarea" value={opts} onChange={e => setOpts(e.target.value)} /></label>}
    {err && <div className="err">{err}</div>}
  </Modal>;
}

function Workspace() {
  const s = useStore(); const st = s.settings; const ok = can('manage_settings');
  const pipes = [...s.db.pipelines].sort((a, b) => a.position - b.position);
  return <>
    <div className="card stack">
      <h3>Workspace</h3>
      <div className="grid2">
        <label className="field"><span>Company name</span><input className="input" disabled={!ok} value={st.company_name} onChange={e => s.updateSoon('settings', 'workspace', { company_name: e.target.value })} /></label>
        <label className="field"><span>Currency</span><select className="select" disabled={!ok} value={st.currency} onChange={e => s.update('settings', 'workspace', { currency: e.target.value })}>{['GBP', 'USD', 'EUR', 'CAD', 'AUD', 'AED', 'NGN'].map(c => <option key={c}>{c}</option>)}</select></label>
        <label className="field"><span>New website leads go to</span><select className="select" disabled={!ok} value={st.intake_pipeline_id || ''} onChange={e => s.update('settings', 'workspace', { intake_pipeline_id: e.target.value || null })}><option value="">Don't create an opportunity</option>{pipes.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      </div>
      {!ok && <p className="muted" style={{ margin: 0 }}>Only admins can change workspace settings.</p>}
    </div>
    <div className="card stack">
      <h3>Emails, proposals & invoices</h3>
      <div className="grid2">
        <label className="field"><span>Send emails as (name)</span><input className="input" disabled={!ok} value={st.sender_name || ''} onChange={e => s.updateSoon('settings', 'workspace', { sender_name: e.target.value })} /></label>
        <label className="field"><span>From address</span><input className="input" disabled={!ok} value={st.sender_email || ''} placeholder="hello@tavoryn.com" onChange={e => s.updateSoon('settings', 'workspace', { sender_email: e.target.value })} /></label>
        <label className="field"><span>Business address (on invoices and email footers)</span><input className="input" disabled={!ok} value={st.address || ''} onChange={e => s.updateSoon('settings', 'workspace', { address: e.target.value })} /></label>
        <label className="field"><span>Default time zone</span><select className="select" disabled={!ok} value={st.timezone || 'Europe/London'} onChange={e => s.update('settings', 'workspace', { timezone: e.target.value })}>{['Europe/London', 'Africa/Lagos', 'America/New_York', 'America/Los_Angeles', 'Asia/Dubai', 'Australia/Sydney', 'UTC'].map(t => <option key={t}>{t}</option>)}</select></label>
        <label className="field"><span>Default VAT / tax %</span><input className="input" type="number" min="0" max="50" disabled={!ok} value={st.tax_rate ?? 20} onChange={e => s.updateSoon('settings', 'workspace', { tax_rate: +e.target.value })} /></label>
        <label className="field"><span>Number prefix</span><input className="input" disabled={!ok} value={st.invoice_prefix || 'TAV'} onChange={e => s.updateSoon('settings', 'workspace', { invoice_prefix: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })} /></label>
      </div>
      <label className="field"><span>How to pay (shown on invoices)</span><textarea className="textarea" disabled={!ok} value={st.payment_details || ''} onChange={e => s.updateSoon('settings', 'workspace', { payment_details: e.target.value })} /></label>
    </div>
    <div className="card stack">
      <div className="row"><h3>Database connection</h3><span className={`badge sp ${s.mode === 'live' ? 'good' : 'warn'}`}>{s.mode === 'live' ? 'Live · Supabase' : 'Demo mode'}</span></div>
      {s.mode === 'demo' ? <>
        <p className="muted" style={{ margin: 0 }}>Everything you see is sample data stored only in this browser. To go live, create a Supabase project, run <code>supabase/schema.sql</code>, then put the project URL and anon key in <code>config.js</code>. The README has the steps.</p>
        <div><button className="btn danger" onClick={() => s.resetDemo()}>Reset demo data</button></div>
      </> : <p className="muted" style={{ margin: 0 }}>Connected. Changes save to the database and appear for the whole team in real time.</p>}
    </div>
  </>;
}
