// TAVORYN CRM · send a template preview to the signed-in team member
import { json, fail, CORS, caller, settings, env } from './_shared/core';
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const me = await caller(req); if (!me) return fail('Not signed in', 401);
  const { subject, html } = await req.json().catch(() => ({}));
  const st = await settings();
  if (!env('RESEND_API_KEY')) return fail('RESEND_API_KEY is not set in Supabase secrets');
  if (!st.sender_email) return fail('Set the From address in Settings → Workspace');
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: `${st.sender_name || st.company_name} <${st.sender_email}>`, to: [me.email], subject: `[TEST] ${subject || 'Template preview'}`, html: String(html || '').replace(/\{\{unsubscribe_link\}\}/g, '#') }) });
  const out = await r.json().catch(() => ({}));
  return r.ok ? json({ ok: true }) : fail(out.message || `Resend error ${r.status}`);
});
declare const Deno: any;
