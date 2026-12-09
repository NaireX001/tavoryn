// TAVORYN CRM · send a queued email message (called by the app after it stores the message)
import { admin, json, fail, CORS, caller, deliver } from './_shared/core';
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const me = await caller(req); if (!me) return fail('Not signed in', 401);
  const { message_id } = await req.json().catch(() => ({}));
  if (!message_id) return fail('message_id is required');
  try { await deliver(admin(), message_id); return json({ ok: true }); } catch (e: any) { return fail(e.message, 400); }
});
declare const Deno: any;
