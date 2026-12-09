// TAVORYN CRM · incoming email replies (Resend "email.received" webhook).
// Matches the sender to a contact and adds the message to their conversation,
// which also triggers "Client sends a message" automations.
import { admin, json, env, now } from './_shared/core';
Deno.serve(async (req: Request) => {
  const u = new URL(req.url);
  if (env('INBOUND_SECRET') && u.searchParams.get('key') !== env('INBOUND_SECRET')) return new Response('forbidden', { status: 403 });
  const ev = await req.json().catch(() => ({}));
  const m = ev.data || ev;
  const fromRaw: string = (typeof m.from === 'string' ? m.from : m.from?.email || m.from?.address || '') || '';
  const email = (fromRaw.match(/<([^>]+)>/)?.[1] || fromRaw).trim().toLowerCase();
  if (!email) return json({ ok: false, reason: 'no sender' });
  const sb = admin();
  let { data: c } = await sb.from('contacts').select('*').ilike('email', email).limit(1).maybeSingle();
  if (!c) {
    const name = fromRaw.replace(/<[^>]+>/, '').replace(/"/g, '').trim();
    const [first, ...rest] = (name && !name.includes('@') ? name : email.split('@')[0]).split(' ');
    c = (await sb.from('contacts').insert({ first_name: first, last_name: rest.join(' '), email, source: 'Email', tags: ['inbound-email'] }).select().single()).data;
  }
  let text = String(m.text || m.text_body || '').trim();
  if (!text && m.html) text = String(m.html).replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
  text = text.split(/\n(?:On .+wrote:|-{2,}\s*Original Message|From: )/)[0].trim(); // drop the quoted thread
  await sb.from('messages').insert({ contact_id: c.id, direction: 'in', channel: 'email', subject: String(m.subject || '').slice(0, 300), body: text.slice(0, 20000), status: 'received', read: false, created_at: now() });
  if (c.owner_id) await sb.from('notifications').insert({ user_id: c.owner_id, text: `${c.first_name || email} replied: “${(m.subject || text).slice(0, 80)}”`, link: `/conversations?c=${c.id}` });
  return json({ ok: true });
});
declare const Deno: any;
