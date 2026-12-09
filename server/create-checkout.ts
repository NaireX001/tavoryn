// TAVORYN CRM · Stripe Checkout for an invoice. Needs STRIPE_SECRET_KEY.
import { admin, json, fail, CORS, env, docTotals, appUrl } from './_shared/core';
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (!env('STRIPE_SECRET_KEY')) return fail('Card payments are not switched on yet');
  const { token } = await req.json().catch(() => ({}));
  const sb = admin();
  const { data: d } = await sb.from('documents').select('*').eq('token', token || '').eq('kind', 'invoice').single();
  if (!d || !['sent', 'viewed'].includes(d.status)) return fail('This invoice cannot be paid online', 409);
  const { data: c } = d.contact_id ? await sb.from('contacts').select('email').eq('id', d.contact_id).single() : { data: null };
  const total = Math.round(docTotals(d).total * 100);
  const f = new URLSearchParams({
    mode: 'payment', success_url: `${appUrl()}/#/doc/${d.token}`, cancel_url: `${appUrl()}/#/doc/${d.token}`,
    'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': d.currency.toLowerCase(), 'line_items[0][price_data][unit_amount]': String(total),
    'line_items[0][price_data][product_data][name]': `${d.number} · ${d.title}`.slice(0, 250), 'metadata[token]': d.token, 'payment_intent_data[metadata][token]': d.token,
    ...(c?.email ? { customer_email: c.email } : {}),
  });
  const r = await fetch('https://api.stripe.com/v1/checkout/sessions', { method: 'POST', headers: { Authorization: `Bearer ${env('STRIPE_SECRET_KEY')}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: f });
  const out = await r.json();
  return r.ok ? json({ url: out.url }) : fail(out?.error?.message || 'Stripe error');
});
declare const Deno: any;
