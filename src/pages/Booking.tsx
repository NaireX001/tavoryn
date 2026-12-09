import React, { useEffect, useMemo, useState } from 'react';
import { LuClock, LuChevronLeft, LuChevronRight, LuGlobe, LuCircleCheck, LuArrowLeft, LuCalendarPlus } from 'react-icons/lu';
import { store, useStore, uid, now } from '../data/store';
import { Calendar, Contact } from '../data/types';
import { TavorynMark } from '../ui/kit';
import { slotsForDay, partsIn, localTz, TIMEZONES, fmtTime } from '../lib/time';
import { LOCATION } from './Calendars';
import { sendTemplateEmail } from '../automation/engine';

/* Public booking page: #/book/<slug>. No login needed. */
export function BookingPage({ slug }: { slug: string }) {
  const s = useStore(); const live = s.mode === 'live';
  const [remote, setRemote] = useState<any>(null); // live: { calendar, busy, host } from the public-booking function
  const [reload, setReload] = useState(0);
  useEffect(() => { if (live) s.publicFetch('public-booking', { query: { slug } }).then(setRemote).catch(() => setRemote('missing')); }, [slug, reload]);
  const cal: Calendar | undefined = live ? (remote && remote !== 'missing' ? remote.calendar : undefined) : s.db.calendars.find(c => c.slug === slug && c.active);
  const busyList = live ? (remote?.busy || []) : s.db.appointments;
  const [tz, setTz] = useState(localTz());
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [day, setDay] = useState<string | null>(null); // y-m-d in the calendar's zone
  const [slot, setSlot] = useState<number | null>(null);
  const [form, setForm] = useState<Record<string, string>>({ first: '', last: '', email: '', phone: '' });
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [done, setDone] = useState<number | null>(null);

  // available slots grouped by the visitor's local date
  const byDay = useMemo(() => {
    const m: Record<string, number[]> = {}; if (!cal) return m;
    const start = Date.now(); const end = start + cal.max_days_ahead * 864e5 + 864e5;
    for (let t = start - 864e5; t < end; t += 864e5) {
      const p = partsIn(t, cal.timezone);
      for (const x of slotsForDay(cal, p.y, p.m, p.d, busyList)) {
        const q = partsIn(x, tz); const k = `${q.y}-${q.m}-${q.d}`;
        (m[k] ||= []).includes(x) || m[k].push(x);
      }
    }
    Object.values(m).forEach(l => l.sort((a, b) => a - b));
    return m;
  }, [cal, busyList, tz]);

  if (live && remote === null) return <div className="boot"><div className="spinner" aria-label="Loading" /></div>;
  if (!cal) return <PublicShell><div className="book-card" style={{ padding: 40, textAlign: 'center' }}><h2>This booking link isn't active</h2><p className="muted">It may have been renamed or paused. Please contact TAVORYN directly.</p></div></PublicShell>;
  const host = live ? { full_name: remote.host } : s.db.profiles.find(p => p.id === cal.owner_id);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (!form.first.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) return setErr('Please add your name and a valid email.');
    for (const q of cal.questions) if (q.required && !form[q.id]?.trim()) return setErr(`Please answer: ${q.label}`);
    if (slot === null) return;
    if (live) {
      setBusy(true);
      try { await s.publicFetch('public-booking', { body: { slug, start: new Date(slot).toISOString(), first: form.first, last: form.last, email: form.email, phone: form.phone, answers: Object.fromEntries(cal.questions.map(q => [q.label, form[q.id] || ''])) } }); setDone(slot); }
      catch (x: any) { setErr(x.message); if (/taken/i.test(x.message)) { setSlot(null); setReload(n => n + 1); } }
      setBusy(false); return;
    }
    // the slot might have been taken while they were typing
    const p = partsIn(slot, cal.timezone);
    if (!slotsForDay(cal, p.y, p.m, p.d, store.db.appointments).includes(slot)) { setErr('Sorry, that time was just taken. Please pick another.'); setSlot(null); return; }
    setBusy(true);
    try {
      const email = form.email.trim().toLowerCase();
      let c: Contact | undefined = store.db.contacts.find(x => x.email.toLowerCase() === email);
      if (!c) {
        c = { id: uid(), first_name: form.first.trim(), last_name: form.last.trim(), email, phone: form.phone.trim(), company: '', source: 'Booking page', service: '', tags: ['booked-call'], owner_id: cal.owner_id, custom: {}, dnd: false, created_at: now(), updated_at: now() };
        await store.insert('contacts', c);
        store.log('contact_created', `Contact created from the ${cal.name} booking page`, { contact_id: c.id });
      } else if (!c.phone && form.phone) await store.update('contacts', c.id, { phone: form.phone.trim(), updated_at: now() });
      const answers = Object.fromEntries(cal.questions.map(q => [q.label, form[q.id] || '']));
      const apptId = uid();
      await store.insert('appointments', { id: apptId, calendar_id: cal.id, contact_id: c.id, assignee_id: cal.owner_id, title: `${cal.name} · ${form.first.trim()} ${form.last.trim()}`.trim(), start_at: new Date(slot).toISOString(), end_at: new Date(slot + cal.duration * 6e4).toISOString(), status: 'booked', location: cal.location_type === 'phone' ? `Phone: ${form.phone}` : cal.location_value, notes: '', answers, source: 'booking_page', created_at: now() });
      store.log('appointment', `Booked ${cal.name} for ${new Date(slot).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: cal.timezone })}`, { contact_id: c.id });
      if (cal.pipeline_id && cal.stage_id && !store.db.opportunities.some(o => o.contact_id === c!.id && o.pipeline_id === cal.pipeline_id && o.status === 'open')) {
        const oid = uid();
        await store.insert('opportunities', { id: oid, title: `${form.first.trim()} ${form.last.trim()}`.trim() + ' · ' + cal.name, contact_id: c.id, pipeline_id: cal.pipeline_id, stage_id: cal.stage_id, value: 0, status: 'open', owner_id: cal.owner_id, service: '', close_date: null, position: -1, created_at: now(), updated_at: now(), stage_changed_at: now() });
      }
      if (cal.confirmation_template_id) await sendTemplateEmail(c, cal.confirmation_template_id, { extra: { appointment_id: apptId } }).catch(() => { });
      if (cal.owner_id) await store.insert('notifications', { id: uid(), user_id: cal.owner_id, text: `${form.first} ${form.last} booked a ${cal.name} for ${new Date(slot).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: cal.timezone })}`, link: `/calendars?a=${apptId}`, read: false, created_at: now() });
      setDone(slot);
    } catch (x: any) { setErr(x.message || 'Something went wrong. Please try again.'); }
    setBusy(false);
  };

  const first = new Date(month); const lead = (first.getDay() + 6) % 7;
  const cells = Array.from({ length: 42 }, (_, i) => new Date(month.getFullYear(), month.getMonth(), 1 - lead + i));
  const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  const loc = LOCATION[cal.location_type];

  if (done !== null) {
    const end = done + cal.duration * 6e4;
    const g = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, '');
    const gcal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(cal.name + ' with TAVORYN')}&dates=${g(done)}/${g(end)}&details=${encodeURIComponent(cal.location_value || '')}`;
    return <PublicShell><div className="book-card rise" style={{ padding: '44px 32px', textAlign: 'center', display: 'grid', gap: 14, justifyItems: 'center', maxWidth: 560 }}>
      <LuCircleCheck style={{ width: 54, height: 54, color: 'var(--good)' }} />
      <h2>You're booked in, {form.first}.</h2>
      <p className="muted" style={{ margin: 0 }}>{cal.name} with {host?.full_name || 'TAVORYN'}</p>
      <div className="card" style={{ background: 'var(--bg-2)' }}><b className="num" style={{ fontSize: 18 }}>{new Date(done).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz })}</b><div className="muted">{fmtTime(done, tz)} – {fmtTime(end, tz)} ({tz.replace('_', ' ')})</div></div>
      <p className="muted" style={{ margin: 0, fontSize: 13 }}>A confirmation has been sent to {form.email}.{cal.location_type === 'phone' ? ' We will call you on the number you gave.' : ''}</p>
      <a className="btn" href={gcal} target="_blank" rel="noopener"><LuCalendarPlus />Add to Google Calendar</a>
    </div></PublicShell>;
  }

  return <PublicShell>
    <div className="book-card rise">
      <div className="book-info">
        <div className="row" style={{ gap: 10 }}><span style={{ width: 40, display: 'inline-flex' }}><TavorynMark /></span><b style={{ font: '600 14px var(--f-head)', letterSpacing: '.22em' }}>TAVORYN</b></div>
        <div><p className="faint" style={{ margin: '0 0 4px', fontSize: 13 }}>{host?.full_name}</p><h2 style={{ fontSize: 26 }}>{cal.name}</h2></div>
        <div className="stack" style={{ gap: 8, fontSize: 14 }}>
          <span className="row muted"><LuClock style={{ width: 17 }} />{cal.duration} minutes</span>
          <span className="row muted"><span style={{ width: 17, display: 'inline-flex' }}>{loc.icon}</span>{loc.label}</span>
          {slot !== null && <span className="row" style={{ color: 'var(--accent)' }}><LuCalendarPlus style={{ width: 17 }} />{new Date(slot).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: tz })}, {fmtTime(slot, tz)}</span>}
        </div>
        {cal.description && <p className="muted" style={{ margin: 0, fontSize: 14 }}>{cal.description}</p>}
        {s.mode === 'demo' && <div className="demo-pill" style={{ marginTop: 'auto' }}><b>Demo.</b> Bookings made here appear in your CRM straight away.</div>}
      </div>
      {slot === null ? <div className="book-pick">
        <div className="book-cal">
          <div className="row"><h3 style={{ fontSize: 16 }}>{month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h3>
            <button className="btn ghost sm icon sp" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} disabled={month <= new Date(new Date().getFullYear(), new Date().getMonth(), 1)} aria-label="Previous month"><LuChevronLeft /></button>
            <button className="btn ghost sm icon" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Next month"><LuChevronRight /></button></div>
          <div className="mini">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className="dh">{d}</span>)}
            {cells.map(d => { const k = key(d); const n = byDay[k]?.length || 0; return <button key={k} className={`${d.getMonth() !== month.getMonth() ? 'out ' : ''}${n ? 'has ' : ''}${day === k ? 'on' : ''}`} disabled={!n} onClick={() => setDay(k)}>{d.getDate()}</button>; })}
          </div>
          <label className="row" style={{ gap: 6, marginTop: 10, fontSize: 13 }}><LuGlobe style={{ width: 16, color: 'var(--faint)' }} /><select className="select" style={{ height: 34, fontSize: 13 }} value={tz} onChange={e => setTz(e.target.value)}>{[...new Set([tz, localTz(), ...TIMEZONES])].map(t => <option key={t}>{t}</option>)}</select></label>
        </div>
        <div className="book-times">
          {day ? <><b style={{ fontFamily: 'var(--f-head)' }}>{(() => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m, d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); })()}</b>
            <div className="slots">{(byDay[day] || []).map(t => <button key={t} className="btn" onClick={() => setSlot(t)}>{fmtTime(t, tz)}</button>)}</div></>
            : <p className="muted" style={{ margin: 0 }}>{Object.keys(byDay).length ? 'Pick a day to see available times.' : 'No times are available right now. Please check back soon.'}</p>}
        </div>
      </div> : <form className="book-form" onSubmit={submit}>
        <button type="button" className="btn ghost sm" style={{ justifySelf: 'start' }} onClick={() => setSlot(null)}><LuArrowLeft />Change time</button>
        <h3>Your details</h3>
        <div className="grid2">
          <label className="field"><span>First name *</span><input className="input" autoComplete="given-name" value={form.first} onChange={e => setForm({ ...form, first: e.target.value })} /></label>
          <label className="field"><span>Last name</span><input className="input" autoComplete="family-name" value={form.last} onChange={e => setForm({ ...form, last: e.target.value })} /></label>
          <label className="field"><span>Email *</span><input className="input" type="email" autoComplete="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
          <label className="field"><span>Phone{cal.location_type === 'phone' ? ' *' : ''}</span><input className="input" type="tel" autoComplete="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></label>
        </div>
        {cal.questions.map(q => <label key={q.id} className="field"><span>{q.label}{q.required ? ' *' : ''}</span><textarea className="textarea" style={{ minHeight: 70 }} value={form[q.id] || ''} onChange={e => setForm({ ...form, [q.id]: e.target.value })} /></label>)}
        {err && <div className="err">{err}</div>}
        <button className="btn primary" style={{ height: 46 }} disabled={busy}>{busy ? 'Booking…' : 'Confirm booking'}</button>
        <p className="faint" style={{ fontSize: 12, margin: 0 }}>By booking, you agree that TAVORYN may contact you about this call.</p>
      </form>}
    </div>
  </PublicShell>;
}

export function PublicShell({ children }: { children: React.ReactNode }) {
  return <div className="public"><div className="public-in">{children}</div><p className="faint" style={{ textAlign: 'center', fontSize: 12 }}>TAVORYN · We Build Digital Possibilities.</p></div>;
}
