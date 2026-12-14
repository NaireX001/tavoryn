import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  LuLayoutDashboard, LuUsers, LuKanban, LuSquareCheckBig, LuSettings, LuSearch, LuBell, LuMenu,
  LuCalendarDays, LuMail, LuWorkflow, LuImages, LuFileText, LuMessageSquare, LuRefreshCw,
} from 'react-icons/lu';
import { store, useStore } from './data/store';
import { Avatar, ConfirmProvider, Toasts, TavorynMark, fullName, money, Menu, dateStr } from './ui/kit';
import { Login, SetPassword } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Contacts, ContactDetail } from './pages/Contacts';
import { Pipelines } from './pages/Pipelines';
import { Tasks } from './pages/Tasks';
import { Settings } from './pages/Settings';
import { Calendars } from './pages/Calendars';
import { BookingPage } from './pages/Booking';
import { Emails } from './pages/Emails';
import { MediaPage } from './pages/Media';
import { Automations } from './pages/Automations';
import { Conversations } from './pages/Conversations';
import { Documents, DocPublic } from './pages/Documents';
import { fire, startRunner } from './automation/engine';
import { useRoute, go } from './ui/route';
import './app.css';


const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: <LuLayoutDashboard /> },
  { to: '/contacts', label: 'Contacts', icon: <LuUsers /> },
  { to: '/pipelines', label: 'Opportunities', icon: <LuKanban /> },
  { to: '/tasks', label: 'Tasks', icon: <LuSquareCheckBig /> },
];
const NAV2 = [
  { to: '/conversations', label: 'Conversations', icon: <LuMessageSquare /> },
  { to: '/calendars', label: 'Calendars', icon: <LuCalendarDays /> },
  { to: '/emails', label: 'Email templates', icon: <LuMail /> },
  { to: '/media', label: 'Media library', icon: <LuImages /> },
  { to: '/automations', label: 'Automations', icon: <LuWorkflow /> },
  { to: '/documents', label: 'Proposals & invoices', icon: <LuFileText /> },
];
const TITLES: Record<string, string> = { dashboard: 'Dashboard', contacts: 'Contacts', pipelines: 'Opportunities', tasks: 'Tasks', settings: 'Settings', conversations: 'Conversations', calendars: 'Calendars', emails: 'Email templates', media: 'Media library', automations: 'Automations', documents: 'Proposals & invoices' };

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
  const notes = s.myNotifications().slice(0, 30); const unread = notes.filter(n => !n.read).length;
  const mine = s.db.tasks.filter(t => t.assignee_id === s.me?.id && t.status !== 'done' && t.due_at);
  const due = mine.filter(t => new Date(t.due_at!).getTime() < Date.now() + 864e5).sort((a, b) => a.due_at!.localeCompare(b.due_at!));
  const [tab, setTab] = useState<'alerts' | 'tasks'>('alerts');
  return <Menu button={open => <button className="btn icon bell" onClick={open} aria-label={`${unread} new alerts`}><LuBell />{(unread > 0 || due.some(t => new Date(t.due_at!) < new Date())) && <i />}</button>}>
    {close => <div style={{ width: 340, padding: 6 }}>
      <div className="row" style={{ padding: '4px 4px 10px' }}><div className="seg"><button className={tab === 'alerts' ? 'on' : ''} onClick={() => setTab('alerts')}>Alerts{unread ? ` · ${unread}` : ''}</button><button className={tab === 'tasks' ? 'on' : ''} onClick={() => setTab('tasks')}>Due soon · {due.length}</button></div>
        {tab === 'alerts' && unread > 0 && <button className="btn ghost sm sp" onClick={() => notes.filter(n => !n.read).forEach(n => s.update('notifications', n.id, { read: true }))}>Mark all read</button>}</div>
      <div style={{ maxHeight: 380, overflow: 'auto' }}>
      {tab === 'alerts' ? (notes.length ? notes.map(n => <a key={n.id} href={'#' + n.link} onClick={() => { if (!n.read) s.update('notifications', n.id, { read: true }); close(); }} style={{ display: 'grid', gap: 2, opacity: n.read ? .6 : 1 }}><b style={{ fontSize: 13, fontWeight: n.read ? 500 : 600 }}>{!n.read && <span className="dot" style={{ display: 'inline-block', background: 'var(--accent)', marginRight: 6 }} />}{n.text}</b><span className="faint" style={{ fontSize: 11.5 }}>{dateStr(n.created_at, true)}</span></a>) : <p className="muted" style={{ padding: 8, margin: 0 }}>No alerts yet. Automations and bookings will ping you here.</p>)
        : (due.length ? due.slice(0, 10).map(t => <a key={t.id} href={`#/tasks?t=${t.id}`} onClick={close} style={{ display: 'grid', gap: 2 }}><b style={{ fontSize: 13 }}>{t.title}</b><span style={{ fontSize: 12 }} className={new Date(t.due_at!) < new Date() ? 'overdue' : 'muted'}>{new Date(t.due_at!) < new Date() ? 'Overdue · ' : ''}{dateStr(t.due_at, true)}</span></a>) : <p className="muted" style={{ padding: 8, margin: 0 }}>Nothing due in the next 24 hours.</p>)}
      </div>
    </div>}
  </Menu>;
}

function Shell() {
  const s = useStore(); const { path, query } = useRoute(); const [side, setSide] = useState(false);
  const seg = path.split('/')[1] || 'dashboard';
  useEffect(() => setSide(false), [path]);
  useEffect(() => { document.title = `${TITLES[seg] || 'CRM'} · TAVORYN CRM`; }, [seg]);
  const myOpen = s.db.tasks.filter(t => t.assignee_id === s.me?.id && t.status !== 'done').length;
  const unreadMsgs = s.db.messages.filter(m => m.direction === 'in' && !m.read).length;
  let page: React.ReactNode;
  if (seg === 'contacts' && path.split('/')[2]) page = <ContactDetail id={path.split('/')[2]} />;
  else if (seg === 'contacts') page = <Contacts />;
  else if (seg === 'pipelines') page = <Pipelines pid={query.get('p')} oid={query.get('o')} />;
  else if (seg === 'tasks') page = <Tasks openId={query.get('t')} />;
  else if (seg === 'settings') page = <Settings tab={path.split('/')[2] || 'profile'} />;
  else if (seg === 'conversations') page = <Conversations cid={query.get('c')} />;
  else if (seg === 'calendars') page = <Calendars tab={path.split('/')[2] || 'schedule'} openId={query.get('a')} />;
  else if (seg === 'emails') page = <Emails id={path.split('/')[2]} />;
  else if (seg === 'media') page = <MediaPage />;
  else if (seg === 'automations') page = <Automations id={path.split('/')[2]} />;
  else if (seg === 'documents') page = <Documents id={path.split('/')[2]} kind={query.get('kind') || 'all'} />;
  else page = <Dashboard />;
  /* the email designer takes the whole screen, like GHL's builder */
  if (seg === 'emails' && path.split('/')[2]) return <div className="fullscreen" key={path}>{page}</div>;
  return <div className="shell">
    <aside className={`side${side ? ' open' : ''}`}>
      <a className="brand" href="#/dashboard"><TavorynMark /><div><b>TAVORYN</b><small>CRM</small></div></a>
      <nav className="nav">
        {NAV.map(n => <a key={n.to} href={'#' + n.to} className={seg === n.to.slice(1) ? 'on' : ''}>{n.icon}{n.label}{n.to === '/tasks' && myOpen > 0 && <span className="count">{myOpen}</span>}</a>)}
        <div className="nav-lab">Engage</div>
        {NAV2.map(n => <a key={n.to} href={'#' + n.to} className={seg === n.to.slice(1) ? 'on' : ''}>{n.icon}{n.label}{n.to === '/conversations' && unreadMsgs > 0 && <span className="count">{unreadMsgs}</span>}</a>)}
      </nav>
      <div className="side-foot">
        {s.mode === 'demo' && <div className="demo-pill"><b>Demo mode.</b> Sample data saved in this browser only. Connect Supabase to go live. <button className="btn ghost sm" style={{ marginTop: 6, paddingLeft: 0 }} onClick={() => s.resetDemo()}><LuRefreshCw />Reset demo data</button></div>}
        {s.me && <a href="#/settings" className={`me${seg === 'settings' ? ' on' : ''}`} title="Settings" aria-label="Settings"><Avatar name={s.me.full_name} color={s.me.color} size={34} /><div><b>{s.me.full_name}</b><span>{s.me.title || s.me.role}</span></div>
          <LuSettings className="me-cog" /></a>}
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
  const s = useStore(); const { path } = useRoute();
  const pub = path.startsWith('/book/') || path.startsWith('/doc/');
  useEffect(() => { s.onEvent = fire; startRunner(); if (pub) s.bootPublic(); else s.boot(); }, []);
  useEffect(() => { if (!pub && s.status === 'ready' && !s.me) s.boot(); }, [pub]);
  if (pub) {
    if (s.status === 'booting') return <div className="boot"><div className="spinner" aria-label="Loading" /></div>;
    return path.startsWith('/book/') ? <BookingPage slug={path.split('/')[2]} /> : <DocPublic token={path.split('/')[2]} />;
  }
  if (s.status === 'booting') return <div className="boot"><div className="spinner" aria-label="Loading" /></div>;
  if (s.status === 'signed-out') return <Login />;
  if (s.needsPassword) return <SetPassword />;
  if (s.status === 'error') return <div className="boot"><div className="auth-card"><TavorynMark /><h2>Something's not right</h2><p className="err">{s.error}</p><div className="row"><button className="btn" onClick={() => location.reload()}>Try again</button><button className="btn ghost" onClick={() => s.signOut()}>Sign out</button></div></div></div>;
  return <Shell />;
}

createRoot(document.getElementById('root')!).render(<ConfirmProvider><App /><Toasts /></ConfirmProvider>);
