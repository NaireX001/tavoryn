// TAVORYN CRM · invite a team member (admins only)
import { admin, json, fail, CORS, caller, appUrl } from './_shared/core';
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const me = await caller(req); if (!me || me.role !== 'admin') return fail('Only admins can invite', 403);
  const { email, full_name = '', role = 'member', title = '' } = await req.json().catch(() => ({}));
  if (!email || !['admin', 'manager', 'member'].includes(role)) return fail('Email and a valid role are required', 422);
  const sb = admin();
  const inv = await sb.auth.admin.inviteUserByEmail(email, { redirectTo: appUrl(), data: { full_name } });
  if (inv.error) return fail(inv.error.message);
  const id = inv.data.user.id;
  const p = await sb.from('profiles').upsert({ id, email, full_name, role, title, active: true });
  if (p.error) return fail(p.error.message);
  return json({ id });
});
declare const Deno: any;
