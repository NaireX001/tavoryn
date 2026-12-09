// TAVORYN CRM · Stripe webhook: marks invoices paid. Needs STRIPE_WEBHOOK_SECRET.
// In Stripe: Developers → Webhooks → add endpoint <this function URL>, event checkout.session.completed.
import { admin, env, now, docTotals, fmtMoney } from './_shared/core';
async function valid(payload: string, header: string, secret: string) {
  const parts = Object.fromEntries(header.split(',').map(p => p.split('=') as [string, string]));
  if (!parts.t || !parts.v1 || Math.abs(Date.now() / 1000 - +parts.t) > 600) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${parts.t}.${payload}`));
  const hex = [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
  return header.split(',').some(p => p === `v1=${hex}`);
}
Deno.serve(async (req: Request) => {
  const raw = await req.text();
  if (!env('STRIPE_WEBHOOK_SECRET') || !(await valid(raw, req.headers.get('stripe-signature') || '', env('STRIPE_WEBHOOK_SECRET')))) return new Response('bad signature', { status: 400 });
  const ev = JSON.parse(raw);
  if (ev.type === 'checkout.session.completed' && ev.data?.object?.payment_status === 'paid') {
    const token = ev.data.object.metadata?.token; const sb = admin();
    const { data: d } = await sb.from('documents').select('*').eq('token', token).single();
    if (d && d.status !== 'paid') {
      await sb.from('documents').update({ status: 'paid', paid_at: now(), updated_at: now() }).eq('id', d.id);
      await sb.from('activities').insert({ contact_id: d.contact_id, opportunity_id: d.opportunity_id, type: 'invoice_paid', summary: `Invoice ${d.number} paid by card · ${fmtMoney(docTotals(d).total, d.currency)}` });
      if (d.created_by) await sb.from('notifications').insert({ user_id: d.created_by, text: `Invoice ${d.number} was paid (${fmtMoney(docTotals(d).total, d.currency)})`, link: `/documents/${d.id}` });
    }
  }
  return new Response('ok');
});
declare const Deno: any;
