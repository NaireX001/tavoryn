import React, { useMemo, useState } from 'react';
import { LuPlus, LuChevronLeft, LuChevronRight, LuCopy, LuExternalLink, LuCalendarDays, LuList, LuTrash2, LuX, LuVideo, LuMapPin, LuPhone, LuLink, LuClock, LuPencil } from 'react-icons/lu';
import { store, useStore, uid, now, can } from '../data/store';
import { Calendar, Appointment, ApptStatus, LocationType, Weekday, Contact } from '../data/types';
import { Modal, PeopleSelect, PersonAvatar, Empty, fullName, useConfirm, Menu, toLocalInput, fromLocalInput, profileName } from '../ui/kit';
import { go } from '../ui/route';
import { WEEKDAYS, WEEKDAY_LABEL, TIMEZONES, slotsForDay, partsIn, fmtTime } from '../lib/time';
import { bookingLink } from '../automation/engine';

export const LOCATION: Record<LocationType, { label: string; icon: React.ReactNode; ph: string }> = {
  google_meet: { label: 'Google Meet', icon: <LuVideo />, ph: 'https://meet.google.com/…' },
  zoom: { label: 'Zoom', icon: <LuVideo />, ph: 'https://zoom.us/j/…' },
  phone: { label: 'Phone call', icon: <LuPhone />, ph: 'We call the number they give' },
  in_person: { label: 'In person', icon: <LuMapPin />, ph: 'Address' },
  custom: { label: 'Custom link', icon: <LuLink />, ph: 'https://…' },
};
export const STATUS: Record<ApptStatus, { label: string; cls: string }> = {
  booked: { label: 'Booked', cls: 'info' }, confirmed: { label: 'Confirmed', cls: 'acc' }, completed: { label: 'Completed', cls: 'good' }, no_show: { label: 'No-show', cls: 'warn' }, cancelled: { label: 'Cancelled', cls: 'bad' },
};
const HOURS = Array.from({ length: 14 }, (_, i) => i + 7); // 07:00–20:00
const startOfWeek = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };

export function Calendars({ tab, openId }: { tab: string; openId: string | null }) {
  const s = useStore();
  const [view, setView] = useState<'week' | 'agenda'>(() => innerWidth < 900 ? 'agenda' : 'week');
  const [wk, setWk] = useState(() => startOfWeek(new Date()));
  const [calF, setCalF] = useState(''); const [person, setPerson] = useState<string | null>(null);
  const [creating, setCreating] = useState<Partial<Appointment> | null>(null); const [editCal, setEditCal] = useState<Calendar | null>(null);
  const appts = s.db.appointments.filter(a => (!calF || a.calendar_id === calF) && (!person || a.assignee_id === person));
  const days = Array.from({ length: 7 }, (_, i) => new Date(wk.getFullYear(), wk.getMonth(), wk.getDate() + i));
  const upcoming = appts.filter(a => +new Date(a.end_at) > Date.now() && a.status !== 'cancelled').sort((a, b) => a.start_at.localeCompare(b.start_at));
  const todayN = s.db.appointments.filter(a => new Date(a.start_at).toDateString() === new Date().toDateString() && a.status !== 'cancelled').length;
  return <>
    <div className="ph rise">
      <div><h2>Calendars</h2><p>{todayN} appointment{todayN === 1 ? '' : 's'} today · {upcoming.length} upcoming</p></div>
      <div className="actions">
        <div className="seg"><button className={tab !== 'calendars' ? 'on' : ''} onClick={() => go('/calendars')}>Schedule</button><button className={tab === 'calendars' ? 'on' : ''} onClick={() => go('/calendars/calendars')}>Booking calendars</button></div>
        {tab === 'calendars' ? can('manage_pipelines') && <button className="btn primary" onClick={() => setEditCal(newCalendar())}><LuPlus />New calendar</button>
          : <button className="btn primary" onClick={() => setCreating({})}><LuPlus />Appointment</button>}
      </div>
    </div>
    {tab === 'calendars' ? <CalendarList onEdit={setEditCal} /> : <>
      <div className="filters rise">
        <div className="seg"><button className={view === 'week' ? 'on' : ''} onClick={() => setView('week')}><LuCalendarDays />Week</button><button className={view === 'agenda' ? 'on' : ''} onClick={() => setView('agenda')}><LuList />Agenda</button></div>
        <select className="select" value={calF} onChange={e => setCalF(e.target.value)}><option value="">All calendars</option>{s.db.calendars.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <PeopleSelect value={person} onChange={setPerson} noneLabel="Everyone" />
        {view === 'week' && <div className="row sp"><button className="btn icon" onClick={() => setWk(w => new Date(w.getFullYear(), w.getMonth(), w.getDate() - 7))} aria-label="Previous week"><LuChevronLeft /></button>
          <b className="num" style={{ minWidth: 150, textAlign: 'center' }}>{days[0].toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} – {days[6].toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</b>
          <button className="btn icon" onClick={() => setWk(w => new Date(w.getFullYear(), w.getMonth(), w.getDate() + 7))} aria-label="Next week"><LuChevronRight /></button><button className="btn sm" onClick={() => setWk(startOfWeek(new Date()))}>This week</button></div>}
      </div>
      {view === 'week' ? <div className="wk rise">
        <div className="wk-h"><div />{days.map(d => <div key={+d} className={d.toDateString() === new Date().toDateString() ? 'today' : ''}><span>{d.toLocaleDateString('en-GB', { weekday: 'short' })}</span><b>{d.getDate()}</b></div>)}</div>
        <div className="wk-b">
          <div className="wk-t">{HOURS.map(h => <span key={h}>{String(h).padStart(2, '0')}:00</span>)}</div>
          {days.map(d => {
            const list = appts.filter(a => new Date(a.start_at).toDateString() === d.toDateString());
            return <div key={+d} className="wk-d" onDoubleClick={e => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); const h = 7 + Math.floor((e.clientY - r.top) / 52 * 2) / 2; const st = new Date(d); st.setHours(Math.floor(h), (h % 1) * 60); setCreating({ start_at: st.toISOString() }); }}>
              {HOURS.map(h => <i key={h} />)}
              {d.toDateString() === new Date().toDateString() && <div className="now-line" style={{ top: ((new Date().getHours() + new Date().getMinutes() / 60) - 7) * 52 }} />}
              {list.map(a => { const st = new Date(a.start_at), en = new Date(a.end_at); const top = ((st.getHours() + st.getMinutes() / 60) - 7) * 52; const h = Math.max((+en - +st) / 36e5 * 52, 24); const cal = s.db.calendars.find(c => c.id === a.calendar_id); const c = s.db.contacts.find(x => x.id === a.contact_id);
                return <button key={a.id} className={`appt ${a.status}${h < 44 ? ' short' : ''}`} title={`${fmtTime(a.start_at)} · ${cal?.name}`} style={{ top, height: h - 3, borderLeftColor: cal?.color }} onClick={() => go(`/calendars?a=${a.id}`)} onDoubleClick={e => e.stopPropagation()}>
                  <b>{h < 44 ? `${fmtTime(a.start_at)} ` : ''}{c ? fullName(c) : a.title}</b><span>{fmtTime(a.start_at)} · {cal?.name}</span></button>; })}
            </div>;
          })}
        </div>
      </div> : <Agenda list={upcoming} />}
      <p className="kbd-hint">{view === 'week' ? 'Double-click a time to add an appointment. ' : ''}Times shown in your time zone ({Intl.DateTimeFormat().resolvedOptions().timeZone}).</p>
    </>}
    {creating && <ApptModal preset={creating} onClose={() => setCreating(null)} />}
    {openId && <ApptModal id={openId} onClose={() => go('/calendars')} />}
    {editCal && <CalendarEditor cal={editCal} onClose={() => setEditCal(null)} />}
  </>;
}

function Agenda({ list }: { list: Appointment[] }) {
  const s = useStore();
  if (!list.length) return <Empty icon={<LuCalendarDays />} title="Nothing booked" text="Share a booking link so clients can pick a time." />;
  const groups: Record<string, Appointment[]> = {}; list.forEach(a => { const k = new Date(a.start_at).toDateString(); (groups[k] ||= []).push(a); });
  return <div className="stack rise" style={{ gap: 18 }}>{Object.entries(groups).map(([k, l]) => <div className="tgroup" key={k}>
    <h4>{new Date(k).toDateString() === new Date().toDateString() ? 'Today' : new Date(k).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}<span className="badge">{l.length}</span></h4>
    {l.map(a => { const c = s.db.contacts.find(x => x.id === a.contact_id); const cal = s.db.calendars.find(x => x.id === a.calendar_id); return <div key={a.id} className="task" style={{ gridTemplateColumns: '64px minmax(0,1fr) auto' }} onClick={() => go(`/calendars?a=${a.id}`)}>
      <b className="num" style={{ color: cal?.color }}>{fmtTime(a.start_at)}</b>
      <div style={{ minWidth: 0 }}><b>{c ? fullName(c) : a.title}</b><div className="meta"><span>{cal?.name}</span><span><LuClock />{Math.round((+new Date(a.end_at) - +new Date(a.start_at)) / 6e4)} min</span><span className={`badge ${STATUS[a.status].cls}`} style={{ height: 20 }}>{STATUS[a.status].label}</span></div></div>
      <PersonAvatar id={a.assignee_id} /></div>; })}
  </div>)}</div>;
}

/* ---------- create / edit appointment ---------- */
export function ApptModal({ id, preset, onClose }: { id?: string; preset?: Partial<Appointment>; onClose: () => void }) {
  const s = useStore(); const confirm = useConfirm();
  const ex = id ? s.db.appointments.find(a => a.id === id) : undefined;
  const cal0 = s.db.calendars.find(c => c.id === (ex?.calendar_id || preset?.calendar_id)) || s.db.calendars[0];
  const [a, setA] = useState<Appointment>(ex ? { ...ex } : (() => {
    const st = preset?.start_at ? new Date(preset.start_at) : (() => { const d = new Date(Date.now() + 864e5); d.setHours(10, 0, 0, 0); return d; })();
    return { id: uid(), calendar_id: cal0?.id || '', contact_id: null, assignee_id: cal0?.owner_id || s.me?.id || null, title: '', start_at: st.toISOString(), end_at: new Date(+st + (cal0?.duration || 30) * 6e4).toISOString(), status: 'booked', location: cal0?.location_value || '', notes: '', answers: {}, source: 'manual', created_at: now(), ...preset } as Appointment;
  })());
  const [cq, setCq] = useState(''); const [err, setErr] = useState('');
  if (id && !ex) return null;
  if (!s.db.calendars.length) return <Modal title="No calendars yet" onClose={onClose}><p className="muted">Create a booking calendar first.</p></Modal>;
  const cal = s.db.calendars.find(c => c.id === a.calendar_id);
  const set = (p: Partial<Appointment>) => setA(x => ({ ...x, ...p }));
  const c = s.db.contacts.find(x => x.id === a.contact_id);
  const matches = cq.trim() ? s.db.contacts.filter(x => `${fullName(x)} ${x.email} ${x.company}`.toLowerCase().includes(cq.toLowerCase())).slice(0, 6) : [];
  const dur = Math.round((+new Date(a.end_at) - +new Date(a.start_at)) / 6e4);
  const clash = s.db.appointments.some(o => o.id !== a.id && o.status !== 'cancelled' && o.assignee_id && o.assignee_id === a.assignee_id && +new Date(o.start_at) < +new Date(a.end_at) && +new Date(o.end_at) > +new Date(a.start_at));
  const save = async () => {
    if (!a.calendar_id) return setErr('Choose a calendar.');
    const row = { ...a, title: a.title || `${cal?.name || 'Appointment'}${c ? ' · ' + fullName(c) : ''}` };
    if (ex) { const { id: _, ...p } = row; await s.update('appointments', a.id, p); if (ex.status !== a.status && c) s.log('appointment', `Appointment marked ${STATUS[a.status].label.toLowerCase()}`, { contact_id: c.id }); }
    else { await s.insert('appointments', row); if (c) s.log('appointment', `Appointment booked: ${new Date(a.start_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}`, { contact_id: c.id }); }
    s.toast(ex ? 'Appointment saved' : 'Appointment booked'); onClose();
  };
  const del = async () => { if (await confirm({ title: 'Delete this appointment?', text: 'It will be removed from the calendar. To keep a record, mark it as cancelled instead.', ok: 'Delete', danger: true })) { await s.remove('appointments', a.id); onClose(); } };
  return <Modal title={ex ? 'Appointment' : 'New appointment'} onClose={onClose} wide footer={<>
    {ex && can('delete') && <button className="btn danger" style={{ marginRight: 'auto' }} onClick={del}><LuTrash2 />Delete</button>}
    <button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={save}>{ex ? 'Save' : 'Book'}</button></>}>
    <div className="grid2">
      <label className="field"><span>Calendar</span><select className="select" value={a.calendar_id} onChange={e => { const k = s.db.calendars.find(x => x.id === e.target.value)!; set({ calendar_id: k.id, assignee_id: k.owner_id, location: k.location_value, end_at: new Date(+new Date(a.start_at) + k.duration * 6e4).toISOString() }); }}>{s.db.calendars.map(k => <option key={k.id} value={k.id}>{k.name}</option>)}</select></label>
      <div className="field"><span>Contact</span>{c ? <div className="row" style={{ height: 40 }}><a href={`#/contacts/${c.id}`} onClick={onClose}><b>{fullName(c)}</b></a><span className="muted">{c.company}</span><button className="btn ghost sm icon sp" onClick={() => set({ contact_id: null })} aria-label="Remove contact"><LuX /></button></div> :
        <div style={{ position: 'relative' }}><input className="input" placeholder="Search contacts…" value={cq} onChange={e => setCq(e.target.value)} />{matches.length > 0 && <div className="pop" style={{ top: 44, left: 0, right: 0 }}>{matches.map(x => <button key={x.id} onClick={() => { set({ contact_id: x.id }); setCq(''); }}>{fullName(x)} <span className="muted">{x.company}</span></button>)}</div>}</div>}</div>
      <label className="field"><span>Starts</span><input className="input" type="datetime-local" value={toLocalInput(a.start_at)} onChange={e => { const st = fromLocalInput(e.target.value); if (st) set({ start_at: st, end_at: new Date(+new Date(st) + dur * 6e4).toISOString() }); }} /></label>
      <label className="field"><span>Length (minutes)</span><input className="input" type="number" min="5" step="5" value={dur} onChange={e => set({ end_at: new Date(+new Date(a.start_at) + (+e.target.value || 30) * 6e4).toISOString() })} /></label>
      <label className="field"><span>With</span><PeopleSelect value={a.assignee_id} onChange={v => set({ assignee_id: v })} /></label>
      <label className="field"><span>Status</span><select className="select" value={a.status} onChange={e => set({ status: e.target.value as ApptStatus })}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></label>
    </div>
    <label className="field"><span>Meeting link or location</span><input className="input" value={a.location} onChange={e => set({ location: e.target.value })} /></label>
    {Object.keys(a.answers || {}).length > 0 && <div className="field"><span>Their answers</span>{Object.entries(a.answers).map(([q, v]) => <div key={q} className="card" style={{ padding: 12 }}><div className="faint" style={{ fontSize: 12 }}>{q}</div>{v || '—'}</div>)}</div>}
    <label className="field"><span>Notes</span><textarea className="textarea" value={a.notes} onChange={e => set({ notes: e.target.value })} /></label>
    {clash && <div className="err">{profileName(a.assignee_id)} already has an appointment at this time.</div>}
    {err && <div className="err">{err}</div>}
  </Modal>;
}

/* ---------- booking calendars ---------- */
export function newCalendar(): Calendar {
  const avail = Object.fromEntries(WEEKDAYS.map(d => [d, ['sat', 'sun'].includes(d) ? [] : [{ start: '09:00', end: '17:00' }]])) as Calendar['availability'];
  return { id: uid(), name: 'New calendar', slug: 'new-calendar-' + Math.random().toString(36).slice(2, 6), description: '', owner_id: store.me?.id || null, color: '#ec7a22', active: true, duration: 30, buffer: 10, min_notice_hours: 4, max_days_ahead: 30, slot_step: 30, availability: avail, timezone: store.settings.timezone || 'Europe/London', location_type: 'google_meet', location_value: '', questions: [], pipeline_id: null, stage_id: null, confirmation_template_id: null, created_at: now() };
}
function CalendarList({ onEdit }: { onEdit: (c: Calendar) => void }) {
  const s = useStore();
  if (!s.db.calendars.length) return <Empty icon={<LuCalendarDays />} title="No booking calendars" text="Create one, then share its link so people can book time with you." action={<button className="btn primary" onClick={() => onEdit(newCalendar())}><LuPlus />New calendar</button>} />;
  return <div className="cards-grid rise">{s.db.calendars.map(c => {
    const link = bookingLink(c.slug); const n = s.db.appointments.filter(a => a.calendar_id === c.id && +new Date(a.start_at) > Date.now() && a.status !== 'cancelled').length;
    const days = WEEKDAYS.filter(d => c.availability[d]?.length).map(d => d.slice(0, 1).toUpperCase() + d.slice(1)).join(', ');
    return <div key={c.id} className="card stack" style={{ borderTop: `3px solid ${c.color}`, opacity: c.active ? 1 : .6 }}>
      <div className="row"><h3>{c.name}</h3><span className={`badge sp ${c.active ? 'good' : ''}`}>{c.active ? 'Taking bookings' : 'Paused'}</span></div>
      <p className="muted" style={{ margin: 0, fontSize: 13 }}>{c.description || 'No description'}</p>
      <div className="row wrap" style={{ gap: 6 }}><span className="badge"><LuClock style={{ width: 12 }} />{c.duration} min</span><span className="badge">{LOCATION[c.location_type].label}</span><span className="badge">{days || 'No hours set'}</span><span className="badge">{n} upcoming</span></div>
      <div className="row"><PersonAvatar id={c.owner_id} /><span className="muted" style={{ fontSize: 13 }}>{profileName(c.owner_id)}</span></div>
      <div className="linkbox"><code>{link}</code><button className="btn sm icon" onClick={async () => { try { await navigator.clipboard.writeText(link); s.toast('Booking link copied'); } catch { s.toast('Select the link and copy it', 'err'); } }} aria-label="Copy link"><LuCopy /></button></div>
      <div className="row"><a className="btn sm" href={`#/book/${c.slug}`} target="_blank" rel="noopener"><LuExternalLink />Open booking page</a>{can('manage_pipelines') && <button className="btn sm sp" onClick={() => onEdit(c)}><LuPencil />Edit</button>}</div>
    </div>;
  })}</div>;
}

function CalendarEditor({ cal, onClose }: { cal: Calendar; onClose: () => void }) {
  const s = useStore(); const confirm = useConfirm(); const isNew = !s.db.calendars.some(c => c.id === cal.id);
  const [c, setC] = useState<Calendar>(structuredClone(cal)); const [err, setErr] = useState('');
  const set = (p: Partial<Calendar>) => setC(x => ({ ...x, ...p }));
  const setDay = (d: Weekday, r: Calendar['availability'][Weekday]) => set({ availability: { ...c.availability, [d]: r } });
  const pipes = [...s.db.pipelines].sort((a, b) => a.position - b.position);
  const save = async () => {
    const slug = c.slug.toLowerCase().trim().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '');
    if (!c.name.trim()) return setErr('Give the calendar a name.');
    if (!slug) return setErr('The link name needs letters or numbers.');
    if (s.db.calendars.some(x => x.slug === slug && x.id !== c.id)) return setErr('Another calendar already uses this link.');
    for (const d of WEEKDAYS) for (const r of c.availability[d] || []) if (r.start >= r.end) return setErr(`${WEEKDAY_LABEL[d]}: the end time must be after the start time.`);
    const row = { ...c, slug, name: c.name.trim() };
    if (isNew) await s.insert('calendars', row); else { const { id, ...p } = row; await s.update('calendars', c.id, p); }
    s.toast('Calendar saved'); onClose();
  };
  const del = async () => { if (await confirm({ title: `Delete “${c.name}”?`, text: 'Its booking link stops working and its appointments are deleted.', ok: 'Delete calendar', danger: true })) { await s.remove('calendars', c.id); onClose(); } };
  return <Modal title={isNew ? 'New booking calendar' : `Edit ${cal.name}`} onClose={onClose} wide footer={<>{!isNew && can('delete') && <button className="btn danger" style={{ marginRight: 'auto' }} onClick={del}><LuTrash2 />Delete</button>}<button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={save}>Save calendar</button></>}>
    <div className="grid2">
      <label className="field"><span>Name</span><input className="input" value={c.name} onChange={e => set({ name: e.target.value })} /></label>
      <label className="field"><span>Booking link</span><div className="row" style={{ gap: 6 }}><span className="faint" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>…/book/</span><input className="input" value={c.slug} onChange={e => set({ slug: e.target.value })} /></div></label>
    </div>
    <label className="field"><span>Description (shown on the booking page)</span><textarea className="textarea" style={{ minHeight: 70 }} value={c.description} onChange={e => set({ description: e.target.value })} /></label>
    <div className="grid3">
      <label className="field"><span>Host</span><PeopleSelect value={c.owner_id} onChange={v => set({ owner_id: v })} allowNone={false} /></label>
      <label className="field"><span>Meeting length</span><select className="select" value={c.duration} onChange={e => set({ duration: +e.target.value, slot_step: Math.min(c.slot_step, +e.target.value) || +e.target.value })}>{[15, 20, 30, 45, 60, 90, 120].map(m => <option key={m} value={m}>{m} minutes</option>)}</select></label>
      <label className="field"><span>Start times every</span><select className="select" value={c.slot_step} onChange={e => set({ slot_step: +e.target.value })}>{[15, 30, 45, 60].map(m => <option key={m} value={m}>{m} minutes</option>)}</select></label>
      <label className="field"><span>Gap between meetings</span><select className="select" value={c.buffer} onChange={e => set({ buffer: +e.target.value })}>{[0, 5, 10, 15, 30].map(m => <option key={m} value={m}>{m ? `${m} minutes` : 'None'}</option>)}</select></label>
      <label className="field"><span>Minimum notice</span><select className="select" value={c.min_notice_hours} onChange={e => set({ min_notice_hours: +e.target.value })}>{[0, 1, 2, 4, 12, 24, 48].map(m => <option key={m} value={m}>{m ? `${m} hour${m > 1 ? 's' : ''}` : 'None'}</option>)}</select></label>
      <label className="field"><span>Book up to</span><select className="select" value={c.max_days_ahead} onChange={e => set({ max_days_ahead: +e.target.value })}>{[7, 14, 30, 60, 90].map(m => <option key={m} value={m}>{m} days ahead</option>)}</select></label>
      <label className="field"><span>Where</span><select className="select" value={c.location_type} onChange={e => set({ location_type: e.target.value as LocationType })}>{Object.entries(LOCATION).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></label>
      <label className="field" style={{ gridColumn: 'span 2' }}><span>{c.location_type === 'phone' ? 'Note' : 'Link or address'}</span><input className="input" value={c.location_value} placeholder={LOCATION[c.location_type].ph} onChange={e => set({ location_value: e.target.value })} /></label>
    </div>
    <div className="field"><span>Weekly hours · time zone</span>
      <select className="select" style={{ maxWidth: 260 }} value={c.timezone} onChange={e => set({ timezone: e.target.value })}>{[...new Set([c.timezone, ...TIMEZONES])].map(t => <option key={t}>{t}</option>)}</select>
      <div className="avail">{WEEKDAYS.map(d => { const r = c.availability[d] || []; return <div key={d} className="avail-row">
        <label className="row" style={{ cursor: 'pointer', width: 130 }}><input type="checkbox" className="chk" checked={r.length > 0} onChange={e => setDay(d, e.target.checked ? [{ start: '09:00', end: '17:00' }] : [])} /><b style={{ fontFamily: 'var(--f-head)', fontSize: 13 }}>{WEEKDAY_LABEL[d]}</b></label>
        <div className="stack" style={{ gap: 6 }}>{r.length ? r.map((x, i) => <div key={i} className="row" style={{ gap: 6 }}>
          <input className="input" type="time" style={{ width: 120 }} value={x.start} onChange={e => setDay(d, r.map((y, j) => j === i ? { ...y, start: e.target.value } : y))} /><span className="faint">to</span>
          <input className="input" type="time" style={{ width: 120 }} value={x.end} onChange={e => setDay(d, r.map((y, j) => j === i ? { ...y, end: e.target.value } : y))} />
          <button className="btn ghost sm icon" onClick={() => setDay(d, r.filter((_, j) => j !== i))} aria-label="Remove hours"><LuX /></button>
          {i === r.length - 1 && <button className="btn ghost sm" onClick={() => setDay(d, [...r, { start: '14:00', end: '17:00' }])}><LuPlus />Add</button>}
        </div>) : <span className="faint" style={{ fontSize: 13, lineHeight: '40px' }}>Unavailable</span>}</div>
      </div>; })}</div>
    </div>
    <div className="field"><span>Questions on the booking form</span>
      <p className="faint" style={{ fontSize: 12.5, margin: 0 }}>Name, email and phone are always asked.</p>
      {c.questions.map((q, i) => <div key={q.id} className="row"><input className="input" value={q.label} onChange={e => set({ questions: c.questions.map(x => x.id === q.id ? { ...x, label: e.target.value } : x) })} />
        <label className="row" style={{ whiteSpace: 'nowrap', fontSize: 13, cursor: 'pointer' }}><input type="checkbox" className="chk" checked={q.required} onChange={e => set({ questions: c.questions.map(x => x.id === q.id ? { ...x, required: e.target.checked } : x) })} />Required</label>
        <button className="btn ghost sm icon" onClick={() => set({ questions: c.questions.filter(x => x.id !== q.id) })} aria-label="Remove question"><LuX /></button></div>)}
      <div><button className="btn sm" onClick={() => set({ questions: [...c.questions, { id: uid(), label: 'Your question', required: false }] })}><LuPlus />Add question</button></div>
    </div>
    <div className="grid3">
      <label className="field"><span>When booked, put the deal in</span><select className="select" value={c.pipeline_id || ''} onChange={e => set({ pipeline_id: e.target.value || null, stage_id: s.db.stages.filter(x => x.pipeline_id === e.target.value).sort((a, b) => a.position - b.position)[0]?.id || null })}><option value="">Don't create a deal</option>{pipes.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      {c.pipeline_id && <label className="field"><span>Stage</span><select className="select" value={c.stage_id || ''} onChange={e => set({ stage_id: e.target.value })}>{s.db.stages.filter(x => x.pipeline_id === c.pipeline_id).sort((a, b) => a.position - b.position).map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}
      <label className="field"><span>Confirmation email</span><select className="select" value={c.confirmation_template_id || ''} onChange={e => set({ confirmation_template_id: e.target.value || null })}><option value="">Don't send</option>{s.db.email_templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
    </div>
    <div className="row"><label className="row" style={{ cursor: 'pointer' }}><input type="checkbox" className="chk" checked={c.active} onChange={e => set({ active: e.target.checked })} />Taking bookings</label>
      <div className="swatches sp">{['#ec7a22', '#4aa3df', '#8b7cf6', '#5fb88c', '#e0607e', '#e8c547'].map(col => <button key={col} className={c.color === col ? 'on' : ''} style={{ background: col }} onClick={() => set({ color: col })} aria-label={col} />)}</div></div>
    {err && <div className="err">{err}</div>}
  </Modal>;
}
