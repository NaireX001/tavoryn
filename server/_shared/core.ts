// Shared helpers for TAVORYN CRM server functions (Supabase Edge Functions, Deno).
// Bundled into each function by build-functions.mjs, so every function is one file.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { renderEmail, toText, fill, MergeCtx } from '../../src/email/render';
import type { EmailTemplate } from '../../src/data/types';

declare const Deno: any;
export const env = (k: string) => Deno.env.get(k) || '';
// works with both the legacy service_role key and the newer sb_secret_ keys
export const secretKey = () => { if (env('SUPABASE_SERVICE_ROLE_KEY')) return env('SUPABASE_SERVICE_ROLE_KEY'); try { const k = JSON.parse(env('SUPABASE_SECRET_KEYS') || '{}'); return k.default || Object.values(k)[0] || ''; } catch { return ''; } };
export const admin = () => createClient(env('SUPABASE_URL'), secretKey(), { auth: { persistSession: false } });

export const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
export const json = (data: any, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
export const fail = (msg: string, status = 400) => json({ error: msg }, status);
export const now = () => new Date().toISOString();
export const uid = () => crypto.randomUUID();

/** the signed-in team member calling a function, or null */
export async function caller(req: Request) {
  const sb = admin(); const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!jwt) return null;
  const { data } = await sb.auth.getUser(jwt); if (!data?.user) return null;
  const { data: p } = await sb.from('profiles').select('*').eq('id', data.user.id).single();
  return p && p.active ? p : null;
}

export async function settings(sb = admin()) {
  const { data } = await sb.from('settings').select('*').eq('id', 'workspace').single();
  return data || { company_name: 'TAVORYN', currency: 'GBP' };
}
export const appUrl = () => env('APP_URL') || 'https://app.tavoryn.com';
export const fnUrl = (name: string) => `${env('SUPABASE_URL')}/functions/v1/${name}`;

/* ---------- unsubscribe links: signed so nobody can unsubscribe someone else ---------- */
async function hmac(text: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secretKey()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
}
export const unsubToken = (contactId: string) => hmac('unsub:' + contactId);
export async function unsubLink(contactId: string) { return `${fnUrl('unsubscribe')}?c=${contactId}&t=${await unsubToken(contactId)}`; }

/* ---------- money ---------- */
export const docTotals = (d: any) => { const sub = (d.items || []).reduce((a: number, i: any) => a + i.qty * i.price, 0); const disc = Math.min(d.discount || 0, sub); const tax = (sub - disc) * (d.tax_rate || 0) / 100; return { sub, disc, tax, total: sub - disc + tax }; };
export const fmtMoney = (n: number, c = 'GBP') => { try { return new Intl.NumberFormat('en-GB', { style: 'currency', currency: c }).format(n); } catch { return `${c} ${n.toFixed(2)}`; } };

/* ---------- merge fields for a contact ---------- */
export async function mergeCtx(sb: any, contact: any, extra: Record<string, any> = {}): Promise<MergeCtx> {
  const st = await settings(sb);
  const { data: owner } = contact?.owner_id ? await sb.from('profiles').select('full_name,title').eq('id', contact.owner_id).single() : { data: null };
  const { data: cal } = await sb.from('calendars').select('slug').eq('active', true).order('created_at').limit(1);
  const ctx: MergeCtx = {
    'contact.first_name': contact?.first_name || '', 'contact.last_name': contact?.last_name || '', 'contact.full_name': `${contact?.first_name || ''} ${contact?.last_name || ''}`.trim(),
    'contact.email': contact?.email || '', 'contact.phone': contact?.phone || '', 'contact.company': contact?.company || '', 'contact.service': contact?.service || '',
    'user.full_name': owner?.full_name || st.sender_name || 'TAVORYN', 'user.title': owner?.title || '', 'company.name': st.company_name || 'TAVORYN',
    'booking.link': cal?.[0] ? `${appUrl()}/#/book/${cal[0].slug}` : '',
  };
  for (const [k, v] of Object.entries(contact?.custom || {})) ctx['contact.' + k] = String(v ?? '');
  let appt: any = null;
  if (extra.appointment_id) appt = (await sb.from('appointments').select('*').eq('id', extra.appointment_id).single()).data;
  else if (contact) appt = (await sb.from('appointments').select('*').eq('contact_id', contact.id).neq('status', 'cancelled').gte('start_at', new Date(Date.now() - 864e5).toISOString()).order('start_at').limit(1)).data?.[0];
  if (appt) {
    const { data: c } = await sb.from('calendars').select('timezone').eq('id', appt.calendar_id).single(); const tz = c?.timezone || 'Europe/London';
    ctx['appointment.date'] = new Date(appt.start_at).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz });
    ctx['appointment.time'] = new Date(appt.start_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: tz }) + ` (${tz.split('/').pop()!.replace('_', ' ')} time)`;
    ctx['appointment.link'] = appt.location || '';
  }
  let doc: any = null;
  if (extra.document_id) doc = (await sb.from('documents').select('*').eq('id', extra.document_id).single()).data;
  else if (contact) doc = (await sb.from('documents').select('*').eq('contact_id', contact.id).neq('status', 'void').order('created_at', { ascending: false }).limit(1)).data?.[0];
  if (doc) { ctx['document.link'] = `${appUrl()}/#/doc/${doc.token}`; ctx['document.total'] = fmtMoney(docTotals(doc).total, doc.currency); }
  return ctx;
}

/* ---------- sending through Resend ---------- */
export async function deliver(sb: any, messageId: string) {
  const { data: m } = await sb.from('messages').select('*').eq('id', messageId).single();
  if (!m) throw new Error('Message not found');
  if (m.direction !== 'out' || m.channel !== 'email') return m;
  if (['sent', 'delivered', 'opened'].includes(m.status)) return m;
  const { data: c } = await sb.from('contacts').select('*').eq('id', m.contact_id).single();
  if (!c?.email) { await sb.from('messages').update({ status: 'failed' }).eq('id', m.id); throw new Error('Contact has no email'); }
  if (c.dnd) { await sb.from('messages').update({ status: 'failed' }).eq('id', m.id); throw new Error('Contact is marked Do not contact'); }
  const st = await settings(sb);
  if (!env('RESEND_API_KEY')) throw new Error('RESEND_API_KEY is not set in Supabase secrets');
  if (!st.sender_email) throw new Error('Set the From address in Settings → Workspace');
  const unsub = await unsubLink(c.id);
  const html = (m.html || `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;white-space:pre-wrap">${m.body.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</div>`).replace(/\{\{unsubscribe_link\}\}/g, unsub);
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: `${st.sender_name || st.company_name} <${st.sender_email}>`, to: [c.email], subject: m.subject || `Message from ${st.company_name}`, html, text: m.body, reply_to: env('REPLY_TO_EMAIL') || st.sender_email, headers: { 'List-Unsubscribe': `<${unsub}>` }, tags: [{ name: 'message_id', value: m.id }] }),
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) { await sb.from('messages').update({ status: 'failed' }).eq('id', m.id); throw new Error(out.message || `Resend error ${r.status}`); }
  await sb.from('messages').update({ status: 'sent', provider_id: out.id || null }).eq('id', m.id);
  return m;
}

/** render a template for a contact, store it as a message, and send it */
export async function sendTemplate(sb: any, contact: any, templateId: string, opts: { automation_id?: string | null; extra?: Record<string, any>; sent_by?: string | null } = {}) {
  const { data: t } = await sb.from('email_templates').select('*').eq('id', templateId).single() as { data: EmailTemplate | null };
  if (!t) throw new Error('Email template not found');
  if (contact.dnd) throw new Error('Contact is marked Do not contact');
  if (!contact.email) throw new Error('Contact has no email address');
  const ctx = await mergeCtx(sb, contact, opts.extra);
  const subject = fill(t.subject, ctx);
  const html = renderEmail(t.design, ctx, { subject, preheader: t.preheader });
  const id = uid();
  await sb.from('messages').insert({ id, contact_id: contact.id, direction: 'out', channel: 'email', subject, body: toText(t.design, ctx), html, status: 'queued', template_id: t.id, automation_id: opts.automation_id || null, sent_by: opts.sent_by || null, read: true });
  await deliver(sb, id);
  await sb.from('activities').insert({ contact_id: contact.id, type: 'email_sent', summary: `Email sent: “${subject}”` });
  return id;
}
