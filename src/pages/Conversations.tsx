import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LuMessageSquare, LuSend, LuMail, LuPhone, LuMessageCircle, LuArrowLeft, LuFileText, LuReply, LuSearch, LuEye } from 'react-icons/lu';
import { store, useStore, uid, now } from '../data/store';
import { Channel, Contact, Message } from '../data/types';
import { Avatar, Modal, Empty, fullName, when, Menu } from '../ui/kit';
import { go } from '../ui/route';
import { sendTemplateEmail, mergeCtx } from '../automation/engine';
import { fill } from '../email/render';

const CH: Record<Channel, { label: string; icon: React.ReactNode }> = {
  email: { label: 'Email', icon: <LuMail /> }, whatsapp: { label: 'WhatsApp', icon: <LuMessageCircle /> }, sms: { label: 'SMS', icon: <LuMessageSquare /> }, call: { label: 'Call', icon: <LuPhone /> },
};

export function Conversations({ cid }: { cid: string | null }) {
  const s = useStore(); const [q, setQ] = useState(''); const [filter, setFilter] = useState<'all' | 'unread' | 'mine'>('all');
  const threads = useMemo(() => {
    const m = new Map<string, Message[]>();
    for (const x of s.db.messages) { const l = m.get(x.contact_id) || []; l.push(x); m.set(x.contact_id, l); }
    return [...m.entries()].map(([id, l]) => { l.sort((a, b) => a.created_at.localeCompare(b.created_at)); const c = s.db.contacts.find(x => x.id === id); return { c, last: l[l.length - 1], unread: l.filter(x => x.direction === 'in' && !x.read).length }; })
      .filter(t => t.c && (!q || `${fullName(t.c)} ${t.c.company} ${t.last.body}`.toLowerCase().includes(q.toLowerCase())) && (filter !== 'unread' || t.unread) && (filter !== 'mine' || t.c.owner_id === s.me?.id))
      .sort((a, b) => b.last.created_at.localeCompare(a.last.created_at));
  }, [s.db.messages, s.db.contacts, q, filter]);
  const active = s.db.contacts.find(c => c.id === cid);
  const [starting, setStarting] = useState(false);
  return <>
    <div className="ph rise"><div><h2>Conversations</h2><p>Every email and message with your contacts, in one inbox.</p></div><div className="actions"><button className="btn primary" onClick={() => setStarting(true)}><LuSend />New message</button></div></div>
    <div className={`inbox rise${active ? ' open' : ''}`}>
      <aside className="inbox-list">
        <div className="stack" style={{ gap: 8, padding: 12, borderBottom: '1px solid var(--line)' }}>
          <input className="input" placeholder="Search conversations…" value={q} onChange={e => setQ(e.target.value)} />
          <div className="seg">{(['all', 'unread', 'mine'] as const).map(k => <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{k === 'mine' ? 'My contacts' : k[0].toUpperCase() + k.slice(1)}</button>)}</div>
        </div>
        <div className="inbox-scroll">{threads.length ? threads.map(t => <a key={t.c!.id} href={`#/conversations?c=${t.c!.id}`} className={`thread${cid === t.c!.id ? ' on' : ''}${t.unread ? ' unread' : ''}`}>
          <Avatar name={fullName(t.c)} size={38} />
          <div style={{ minWidth: 0 }}><div className="row" style={{ gap: 6 }}><b>{fullName(t.c)}</b><span className="faint sp" style={{ fontSize: 11 }}>{when(t.last.created_at)}</span></div>
            <span className="snip">{t.last.direction === 'out' ? 'You: ' : ''}{t.last.subject && t.last.channel === 'email' ? t.last.subject + ' · ' : ''}{t.last.body}</span></div>
          {t.unread > 0 && <span className="count">{t.unread}</span>}
        </a>) : <p className="muted" style={{ padding: 16 }}>No conversations{q || filter !== 'all' ? ' match' : ' yet'}.</p>}</div>
      </aside>
      <section className="inbox-thread">{active ? <Thread c={active} back /> : <Empty icon={<LuMessageSquare />} title="Pick a conversation" text="Or start a new message to any contact." />}</section>
    </div>
    {starting && <PickContact onClose={() => setStarting(false)} onPick={id => { setStarting(false); go(`/conversations?c=${id}`); }} />}
  </>;
}

function PickContact({ onClose, onPick }: { onClose: () => void; onPick: (id: string) => void }) {
  const s = useStore(); const [q, setQ] = useState('');
  const list = s.db.contacts.filter(c => !q || `${fullName(c)} ${c.email} ${c.company}`.toLowerCase().includes(q.toLowerCase())).slice(0, 10);
  return <Modal title="Message a contact" onClose={onClose}><input className="input" autoFocus placeholder="Search contacts…" value={q} onChange={e => setQ(e.target.value)} />
    <div className="list">{list.map(c => <div key={c.id} style={{ cursor: 'pointer' }} onClick={() => onPick(c.id)}><Avatar name={fullName(c)} size={30} /><div><b style={{ fontSize: 13.5, display: 'block' }}>{fullName(c)}</b><span className="muted" style={{ fontSize: 12 }}>{c.email || c.phone}</span></div></div>)}</div></Modal>;
}

/* a single conversation, used here and on the contact page */
export function Thread({ c, back }: { c: Contact; back?: boolean }) {
  const s = useStore(); const ref = useRef<HTMLDivElement>(null);
  const msgs = s.db.messages.filter(m => m.contact_id === c.id).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const [ch, setCh] = useState<Channel>(c.email ? 'email' : 'whatsapp'); const [subject, setSubject] = useState(''); const [body, setBody] = useState(''); const [view, setView] = useState<Message | null>(null);
  const [tplPick, setTplPick] = useState(false);
  useEffect(() => { ref.current?.scrollTo({ top: 1e9 }); }, [msgs.length, c.id]);
  useEffect(() => { msgs.filter(m => m.direction === 'in' && !m.read).forEach(m => s.update('messages', m.id, { read: true })); }, [c.id, msgs.length]);
  const lastIn = [...msgs].reverse().find(m => m.direction === 'in' && m.channel === 'email');
  const send = async () => {
    if (!body.trim()) return;
    if (ch === 'email') {
      if (!c.email) return s.toast('This contact has no email address', 'err');
      if (c.dnd) return s.toast(`${c.first_name} is marked Do not contact`, 'err');
    }
    const ctx = mergeCtx(c); const text = fill(body, ctx);
    const id = uid();
    const subj = ch === 'email' ? fill(subject || (lastIn ? (lastIn.subject.startsWith('Re:') ? lastIn.subject : 'Re: ' + lastIn.subject) : `Message from ${s.settings.company_name}`), ctx) : '';
    await s.insert('messages', { id, contact_id: c.id, direction: 'out', channel: ch, subject: subj, body: text, html: '', status: ch === 'email' ? (s.mode === 'demo' ? 'sent' : 'queued') : 'sent', template_id: null, automation_id: null, sent_by: s.me?.id || null, read: true, created_at: now() });
    if (ch === 'email' && s.mode === 'live') await s.sendEmail(id);
    s.log(ch === 'call' ? 'call' : 'message', ch === 'call' ? `Call logged: ${text.slice(0, 60)}` : `${CH[ch].label} sent${subj ? `: “${subj}”` : ''}`, { contact_id: c.id });
    setBody(''); setSubject('');
    if (ch === 'email' && s.mode === 'demo') s.toast('Logged as sent. Real sending switches on in the Supabase step');
  };
  const simulateReply = async () => {
    const lines = ['Thanks, that sounds great. When can we start?', 'Could you send the price for the full package?', 'Perfect, Thursday works for me.', 'Got it, I will review and get back to you tomorrow.'];
    await s.insert('messages', { id: uid(), contact_id: c.id, direction: 'in', channel: ch === 'call' ? 'email' : ch, subject: lastIn?.subject || (msgs.at(-1)?.subject ? 'Re: ' + msgs.at(-1)!.subject : ''), body: lines[Math.floor(Math.random() * lines.length)], html: '', status: 'received', template_id: null, automation_id: null, sent_by: null, read: true, created_at: now() });
    if (c.owner_id && c.owner_id !== s.me?.id) await s.insert('notifications', { id: uid(), user_id: c.owner_id, text: `${fullName(c)} replied`, link: `/conversations?c=${c.id}`, read: false, created_at: now() });
  };
  return <div className="thread-wrap">
    <div className="thread-h">
      {back && <a className="btn ghost sm icon thread-back" href="#/conversations" aria-label="Back"><LuArrowLeft /></a>}
      <Avatar name={fullName(c)} size={36} /><div style={{ minWidth: 0 }}><a href={`#/contacts/${c.id}`}><b style={{ fontFamily: 'var(--f-head)' }}>{fullName(c)}</b></a><div className="faint" style={{ fontSize: 12 }}>{[c.email, c.phone].filter(Boolean).join(' · ')}</div></div>
      {s.mode === 'demo' && <button className="btn sm sp" onClick={simulateReply} title="Demo only"><LuReply />Simulate a reply</button>}
    </div>
    <div className="thread-b" ref={ref}>
      {msgs.length ? msgs.map(m => <div key={m.id} className={`bubble ${m.direction}${m.channel === 'call' ? ' call' : ''}`}>
        <div className="bubble-meta">{CH[m.channel].icon}{CH[m.channel].label}{m.automation_id && ' · automation'}{m.direction === 'out' && m.sent_by ? ` · ${s.db.profiles.find(p => p.id === m.sent_by)?.full_name.split(' ')[0]}` : ''}</div>
        {m.subject && <b className="bubble-sub">{m.subject}</b>}
        <div className="bubble-text">{m.body}</div>
        <div className="bubble-foot">{when(m.created_at)}{m.direction === 'out' && <span className={m.status === 'failed' ? 'overdue' : ''}> · {m.status}</span>}{m.html && <button className="linklike" onClick={() => setView(m)}><LuEye />View email</button>}</div>
      </div>) : <p className="muted" style={{ textAlign: 'center', margin: 'auto' }}>No messages yet. Say hello below.</p>}
    </div>
    <div className="composer2">
      <div className="row wrap" style={{ gap: 6 }}>
        <div className="seg">{(Object.keys(CH) as Channel[]).map(k => <button key={k} className={ch === k ? 'on' : ''} onClick={() => setCh(k)}>{CH[k].icon}{CH[k].label}</button>)}</div>
        {ch === 'email' && <button className="btn sm sp" onClick={() => setTplPick(true)}><LuFileText />Send a template</button>}
      </div>
      {ch === 'email' && <input className="input" placeholder={lastIn ? `Re: ${lastIn.subject.replace(/^Re:\s*/, '')}` : 'Subject'} value={subject} onChange={e => setSubject(e.target.value)} />}
      <textarea className="textarea" placeholder={ch === 'call' ? 'What was discussed on the call?' : ch === 'email' ? `Write to ${c.first_name || 'them'}… ({{contact.first_name}} works here)` : `Log a ${CH[ch].label} message you sent`} value={body} onChange={e => setBody(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send(); }} />
      <div className="row"><span className="kbd-hint">{ch === 'email' ? 'Ctrl + Enter to send' : `Logs the ${CH[ch].label.toLowerCase()} on the timeline (sending through ${CH[ch].label} comes later)`}</span><button className="btn primary sp" disabled={!body.trim()} onClick={send}><LuSend />{ch === 'email' ? 'Send' : 'Log'}</button></div>
    </div>
    {view && <Modal title={view.subject || 'Email'} onClose={() => setView(null)} wide><iframe title="Email" className="preview-frame" srcDoc={view.html} sandbox="" /></Modal>}
    {tplPick && <Modal title="Send a template" onClose={() => setTplPick(false)}>
      <div className="list">{s.db.email_templates.map(t => <div key={t.id}><div style={{ minWidth: 0 }}><b style={{ fontSize: 13.5, display: 'block' }}>{t.name}</b><span className="muted" style={{ fontSize: 12 }}>{fill(t.subject, mergeCtx(c))}</span></div>
        <button className="btn sm primary sp" onClick={async () => { try { await sendTemplateEmail(c, t.id); s.toast(s.mode === 'demo' ? 'Logged as sent (demo)' : 'Email sent'); setTplPick(false); } catch (e: any) { s.toast(e.message, 'err'); } }}><LuSend />Send</button></div>)}</div>
    </Modal>}
  </div>;
}
