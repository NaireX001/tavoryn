import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  LuLayoutDashboard, LuUsers, LuKanban, LuSquareCheckBig, LuSettings, LuSearch, LuBell, LuLogOut, LuMenu,
  LuCalendarDays, LuMail, LuWorkflow, LuFileText, LuMessageSquare, LuRefreshCw,
} from 'react-icons/lu';
import { store, useStore } from './data/store';
import { Avatar, ConfirmProvider, Toasts, TavorynMark, fullName, money, Menu, dateStr } from './ui/kit';
import { Login, SetPassword } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Contacts, ContactDetail } from './pages/Contacts';
import { Pipelines } from './pages/Pipelines';
import { Tasks } from './pages/Tasks';
import { Settings } from './pages/Settings';
import { useRoute, go } from './ui/route';
import './app.css';


const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: <LuLayoutDashboard /> },
  { to: '/contacts', label: 'Contacts', icon: <LuUsers /> },
  { to: '/pipelines', label: 'Opportunities', icon: <LuKanban /> },
  { to: '/tasks', label: 'Tasks', icon: <LuSquareCheckBig /> },
];
const SOON = [
  { label: 'Calendars & booking', icon: <LuCalendarDays /> },
  { label: 'Conversations', icon: <LuMessageSquare /> },
  { label: 'Email templates', icon: <LuMail /> },
  { label: 'Automations', icon: <LuWorkflow /> },
  { label: 'Proposals & invoices', icon: <LuFileText /> },
];
const TITLES: Record<string, string> = { dashboard: 'Dashboard', contacts: 'Contacts', pipelines: 'Opportunities', tasks: 'Tasks', settings: 'Settings' };

function GlobalSearch() {
  const s = useStore(); const [q, setQ] = useState(''); const [open, setOpen] = useState(false); const [i, setI] = useState(0);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); ref.current?.focus(); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const res = useMemo(() => {
    const t = q.trim().toLowerCase(); if (!t) return [];
    const out: { to: string; label: string; sub: string; kind: string }[] = [];
    for (const c of s.db.contacts) if (`${fullName(c)} ${c.email} ${c.company} ${c.phone}`.toLowerCase().includes(t)) out.push({ to: `/contacts/${c.id}`, label: fullName(c), sub: c.company || c.email, kind: 'Contact' });
    for (const o of s.db.opportunities) if (o.title.toLowerCase().includes(t)) out.push({ to: `/pipelines?p=${o.pipeline_id}&o=${o.id}`, label: o.title, sub: money(o.value), kind: 'Opportunity' });
    for (const k of s.db.tasks) if (k.title.toLowerCase().includes(t)) out.push({ to: `/tasks?t=${k.id}`, label: k.title, sub: dateStr(k.due_at), kind: 'Task' });
    return out.slice(0, 12);
  }, [q, s.db]);
  const pick = (to: string) => { go(to); setQ(''); setOpen(false); ref.current?.blur(); };
  return <div className="search">
    <LuSearch />
    <input ref={ref} value={q} placeholder="Search contacts, deals, tasks…" aria-label="Search" onChange={e => { setQ(e.target.value); setOpen(true); setI(0); }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
      onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); setI(x => Math.min(x + 1, res.length - 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setI(x => Math.max(x - 1, 0)); } if (e.key === 'Enter' && res[i]) pick(res[i].to); if (e.key === 'Escape') ref.current?.blur(); }} />
    <kbd>Ctrl K</kbd>
    {open && q && <div className="sres">{res.length ? res.map((r, k) => <a key={r.to + k} className={k === i ? 'on' : ''} href={'#' + r.to} onMouseDown={e => { e.preventDefault(); pick(r.to); }}><div style={{ minWidth: 0 }}><b style={{ display: 'block', fontFamily: 'var(--f-head)', fontSize: 13 }}>{r.label}</b><span className="muted" style={{ fontSize: 12 }}>{r.sub}</span></div><small>{r.kind}</small></a>) : <div style={{ padding: 14 }} className="muted">No matches for “{q}”</div>}</div>}
  </div>;
}

function Bell() {
  const s = useStore();
  const mine = s.db.tasks.filter(t => t.assignee_id === s.me?.id && t.status !== 'done' && t.due_at);
  const due = mine.filter(t => new Date(t.due_at!).getTime() < Date.now() + 864e5).sort((a, b) => a.due_at!.localeCompare(b.due_at!));
  return <Menu button={open => <button className="btn icon bell" onClick={open} aria-label={`${due.length} tasks due`}><LuBell />{due.length > 0 && <i />}</button>}>
    {close => <div style={{ width: 300, padding: 6 }}>
      <div className="row" style={{ padding: '6px 6px 10px' }}><b style={{ fontFamily: 'var(--f-head)' }}>Due soon</b><span className="badge acc sp">{due.length}</span></div>
      {due.length ? due.slice(0, 8).map(t => <a key={t.id} href={`#/tasks?t=${t.id}`} onClick={close} style={{ display: 'grid', gap: 2 }}><b style={{ fontSize: 13 }}>{t.title}</b><span style={{ fontSize: 12 }} className={new Date(t.due_at!) < new Date() ? 'overdue' : 'muted'}>{new Date(t.due_at!) < new Date() ? 'Overdue · ' : ''}{dateStr(t.due_at, true)}</span></a>) : <p className="muted" style={{ padding: 8, margin: 0 }}>Nothing due in the next 24 hours.</p>}
    </div>}
  </Menu>;
}

function Shell() {
  const s = useStore(); const { path, query } = useRoute(); const [side, setSide] = useState(false);
  const seg = path.split('/')[1] || 'dashboard';
  useEffect(() => setSide(false), [path]);
  useEffect(() => { document.title = `${TITLES[seg] || 'CRM'} · TAVORYN CRM`; }, [seg]);
  const myOpen = s.db.tasks.filter(t => t.assignee_id === s.me?.id && t.status !== 'done').length;
  let page: React.ReactNode;
  if (seg === 'contacts' && path.split('/')[2]) page = <ContactDetail id={path.split('/')[2]} />;
  else if (seg === 'contacts') page = <Contacts />;
  else if (seg === 'pipelines') page = <Pipelines pid={query.get('p')} oid={query.get('o')} />;
  else if (seg === 'tasks') page = <Tasks openId={query.get('t')} />;
  else if (seg === 'settings') page = <Settings tab={path.split('/')[2] || 'profile'} />;
  else page = <Dashboard />;
  return <div className="shell">
    <aside className={`side${side ? ' open' : ''}`}>
      <a className="brand" href="#/dashboard"><TavorynMark /><div><b>TAVORYN</b><small>CRM</small></div></a>
      <nav className="nav">
        {NAV.map(n => <a key={n.to} href={'#' + n.to} className={seg === n.to.slice(1) ? 'on' : ''}>{n.icon}{n.label}{n.to === '/tasks' && myOpen > 0 && <span className="count">{myOpen}</span>}</a>)}
        <div className="nav-lab">Coming next</div>
        {SOON.map(n => <div key={n.label} className="soon" title="Phase 2 and 3">{n.icon}{n.label}<em>Soon</em></div>)}
        <div className="nav-lab">Workspace</div>
        <a href="#/settings" className={seg === 'settings' ? 'on' : ''}><LuSettings />Settings</a>
      </nav>
      <div className="side-foot">
        {s.mode === 'demo' && <div className="demo-pill"><b>Demo mode.</b> Sample data saved in this browser only. Connect Supabase to go live. <button className="btn ghost sm" style={{ marginTop: 6, paddingLeft: 0 }} onClick={() => s.resetDemo()}><LuRefreshCw />Reset demo data</button></div>}
        {s.me && <div className="me"><Avatar name={s.me.full_name} color={s.me.color} size={34} /><div><b>{s.me.full_name}</b><span>{s.me.title || s.me.role}</span></div>
          <button className="btn ghost sm icon sp" onClick={() => s.signOut()} aria-label="Sign out" title="Sign out"><LuLogOut /></button></div>}
      </div>
    </aside>
    {side && <div className="drawer-scrim" style={{ zIndex: 25 }} onClick={() => setSide(false)} />}
    <div className="main">
      <header className="top">
        <button className="btn icon menu-btn" onClick={() => setSide(true)} aria-label="Open menu"><LuMenu /></button>
        <h1>{TITLES[seg] || 'CRM'}</h1>
        <GlobalSearch />
        <Bell />
      </header>
      <main className="page" key={path}>{page}</main>
    </div>
  </div>;
}

function App() {
  const s = useStore();
  useEffect(() => { s.boot(); }, []);
  if (s.status === 'booting') return <div className="boot"><div className="spinner" aria-label="Loading" /></div>;
  if (s.status === 'signed-out') return <Login />;
  if (s.needsPassword) return <SetPassword />;
  if (s.status === 'error') return <div className="boot"><div className="auth-card"><TavorynMark /><h2>Something's not right</h2><p className="err">{s.error}</p><div className="row"><button className="btn" onClick={() => location.reload()}>Try again</button><button className="btn ghost" onClick={() => s.signOut()}>Sign out</button></div></div></div>;
  return <Shell />;
}

createRoot(document.getElementById('root')!).render(<ConfirmProvider><App /><Toasts /></ConfirmProvider>);
