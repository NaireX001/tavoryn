// TAVORYN CRM · public booking pages (no login).
// GET  ?slug=discovery-call      → calendar details + busy times
// POST { slug, start, first, last, email, phone, answers } → books it
import { admin, json, fail, CORS, now, uid, sendTemplate } from './_shared/core';
import { slotsForDay, partsIn } from '../src/lib/time';

const PUBLIC = 'id,name,slug,description,owner_id,color,duration,buffer,min_notice_hours,max_days_ahead,slot_step,availability,timezone,location_type,questions,active';
async function load(sb: any, slug: string) {
  const { data: cal } = await sb.from('calendars').select(PUBLIC + ',location_value,pipeline_id,stage_id,confirmation_template_id').eq('slug', slug).eq('active', true).single();
  if (!cal) return null;
  const until = new Date(Date.now() + (cal.max_days_ahead + 2) * 864e5).toISOString();
  let q = sb.from('appointments').select('id,calendar_id,assignee_id,start_at,end_at,status').neq('status', 'cancelled').gte('end_at', new Date(Date.now() - 864e5).toISOString()).lte('start_at', until);
  q = cal.owner_id ? q.or(`calendar_id.eq.${cal.id},assignee_id.eq.${cal.owner_id}`) : q.eq('calendar_id', cal.id);
  const { data: busy } = await q;
  const { data: host } = cal.owner_id ? await sb.from('profiles').select('full_name').eq('id', cal.owner_id).single() : { data: null };
  return { cal, busy: busy || [], host: host?.full_name || 'TAVORYN' };
}
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const sb = admin();
  if (req.method === 'GET') {
    const slug = new URL(req.url).searchParams.get('slug') || '';
    const d = await load(sb, slug); if (!d) return fail('Not found', 404);
    const { location_value, pipeline_id, stage_id, confirmation_template_id, ...pub } = d.cal;
    return json({ calendar: pub, busy: d.busy.map((b: any) => ({ calendar_id: b.calendar_id, assignee_id: b.assignee_id, start_at: b.start_at, end_at: b.end_at, status: b.status })), host: d.host });
  }
  const b = await req.json().catch(() => ({}));
  const d = await load(sb, b.slug || ''); if (!d) return fail('This booking page is not active', 404);
  const cal = d.cal; const start = +new Date(b.start);
  const email = String(b.email || '').trim().toLowerCase();
  if (!String(b.first || '').trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail('Please add your name and a valid email.');
  for (const q of cal.questions || []) if (q.required && !String(b.answers?.[q.label] || '').trim()) return fail(`Please answer: ${q.label}`);
  const p = partsIn(start, cal.timezone);
  if (!slotsForDay(cal, p.y, p.m, p.d, d.busy).includes(start)) return fail('Sorry, that time was just taken. Please pick another.', 409);
  const first = String(b.first).trim().slice(0, 80), last = String(b.last || '').trim().slice(0, 80), phone = String(b.phone || '').trim().slice(0, 40);
  let { data: c } = await sb.from('contacts').select('*').ilike('email', email).limit(1).maybeSingle();
  if (!c) {
    const r = await sb.from('contacts').insert({ first_name: first, last_name: last, email, phone, source: 'Booking page', tags: ['booked-call'], owner_id: cal.owner_id }).select().single();
    if (r.error) return fail(r.error.message, 500); c = r.data;
    await sb.from('activities').insert({ contact_id: c.id, type: 'contact_created', summary: `Contact created from the ${cal.name} booking page` });
  } else if (!c.phone && phone) await sb.from('contacts').update({ phone, updated_at: now() }).eq('id', c.id);
  const apptId = uid(); const answers = Object.fromEntries((cal.questions || []).map((q: any) => [q.label, String(b.answers?.[q.label] || '').slice(0, 2000)]));
  const r = await sb.from('appointments').insert({ id: apptId, calendar_id: cal.id, contact_id: c.id, assignee_id: cal.owner_id, title: `${cal.name} · ${first} ${last}`.trim(), start_at: new Date(start).toISOString(), end_at: new Date(start + cal.duration * 6e4).toISOString(), status: 'booked', location: cal.location_type === 'phone' ? `Phone: ${phone}` : cal.location_value, answers, source: 'booking_page' });
  if (r.error) return fail(r.error.message, 500);
  const when = new Date(start).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: cal.timezone });
  await sb.from('activities').insert({ contact_id: c.id, type: 'appointment', summary: `Booked ${cal.name} for ${when}` });
  if (cal.pipeline_id && cal.stage_id) {
    const { count } = await sb.from('opportunities').select('id', { count: 'exact', head: true }).eq('contact_id', c.id).eq('pipeline_id', cal.pipeline_id).eq('status', 'open');
    if (!count) await sb.from('opportunities').insert({ title: `${first} ${last}`.trim() + ' · ' + cal.name, contact_id: c.id, pipeline_id: cal.pipeline_id, stage_id: cal.stage_id, value: 0, status: 'open', owner_id: cal.owner_id, position: -1 });
  }
  if (cal.owner_id) await sb.from('notifications').insert({ user_id: cal.owner_id, text: `${first} ${last} booked a ${cal.name} for ${when}`, link: `/calendars?a=${apptId}` });
  if (cal.confirmation_template_id) { try { await sendTemplate(sb, c, cal.confirmation_template_id, { extra: { appointment_id: apptId } }); } catch { /* booking still stands */ } }
  return json({ ok: true, start: new Date(start).toISOString(), location: cal.location_type === 'phone' ? '' : cal.location_value });
});
declare const Deno: any;
