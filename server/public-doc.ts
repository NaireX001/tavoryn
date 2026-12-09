// TAVORYN CRM · client view of a proposal or invoice (no login, secret link).
// GET ?token=…  → document;  POST { token, action: 'view'|'accept'|'decline', name }
import { admin, json, fail, CORS, now, settings, docTotals, fmtMoney } from './_shared/core';
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const sb = admin();
  const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
  const token = req.method === 'GET' ? new URL(req.url).searchParams.get('token') : body.token;
  if (!token || String(token).length < 16) return fail('Not found', 404);
  const { data: d } = await sb.from('documents').select('*').eq('token', token).neq('status', 'draft').single();
  if (!d) return fail('Not found', 404);
  if (req.method === 'GET') {
    const { data: c } = d.contact_id ? await sb.from('contacts').select('first_name,last_name,company,email').eq('id', d.contact_id).single() : { data: null };
    const st = await settings(sb);
    const { id, created_by, opportunity_id, contact_id, ...pub } = d;
    return json({ document: pub, contact: c, settings: { company_name: st.company_name, address: st.address, payment_details: st.payment_details }, can_pay: !!Deno.env.get('STRIPE_SECRET_KEY') });
  }
  const notify = async (text: string) => { if (d.created_by) await sb.from('notifications').insert({ user_id: d.created_by, text, link: `/documents/${d.id}` }); };
  if (body.action === 'view') { if (d.status === 'sent') await sb.from('documents').update({ status: 'viewed' }).eq('id', d.id); return json({ ok: true }); }
  if (d.kind !== 'proposal' || !['sent', 'viewed'].includes(d.status)) return fail('This proposal can no longer be changed', 409);
  if (body.action === 'accept') {
    const name = String(body.name || '').trim().slice(0, 120); if (!name) return fail('Type your full name to accept');
    await sb.from('documents').update({ status: 'accepted', accepted_name: name, accepted_at: now(), updated_at: now() }).eq('id', d.id);
    await sb.from('activities').insert({ contact_id: d.contact_id, opportunity_id: d.opportunity_id, type: 'proposal_accepted', summary: `Proposal ${d.number} accepted by ${name}` });
    await notify(`${name} accepted proposal ${d.number} (${fmtMoney(docTotals(d).total, d.currency)})`);
    return json({ ok: true, accepted_at: now() });
  }
  if (body.action === 'decline') { await sb.from('documents').update({ status: 'declined', updated_at: now() }).eq('id', d.id); await notify(`Proposal ${d.number} was declined`); return json({ ok: true }); }
  return fail('Unknown action');
});
declare const Deno: any;
