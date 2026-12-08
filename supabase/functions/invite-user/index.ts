// TAVORYN CRM · invite a team member (admins only)
// Sends Supabase's invite email and creates the member's profile with their role.
// Deploy: supabase functions deploy invite-user
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const h = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Content-Type': 'application/json' };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h });
  const url = Deno.env.get('SUPABASE_URL')!;
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  // who is calling? must be an active admin
  const jwt = (req.headers.get('authorization') || '').replace('Bearer ', '');
  const { data: caller } = await admin.auth.getUser(jwt);
  if (!caller?.user) return new Response(JSON.stringify({ error: 'Not signed in' }), { status: 401, headers: h });
  const { data: me } = await admin.from('profiles').select('role,active').eq('id', caller.user.id).single();
  if (me?.role !== 'admin' || !me.active) return new Response(JSON.stringify({ error: 'Only admins can invite' }), { status: 403, headers: h });

  const { email, full_name = '', role = 'member', title = '', redirectTo } = await req.json();
  if (!email || !['admin', 'manager', 'member'].includes(role)) return new Response(JSON.stringify({ error: 'Email and a valid role are required' }), { status: 422, headers: h });

  const inv = await admin.auth.admin.inviteUserByEmail(email, { redirectTo, data: { full_name } });
  if (inv.error) return new Response(JSON.stringify({ error: inv.error.message }), { status: 400, headers: h });
  const id = inv.data.user.id;
  const p = await admin.from('profiles').upsert({ id, email, full_name, role, title, active: true });
  if (p.error) return new Response(JSON.stringify({ error: p.error.message }), { status: 400, headers: h });
  return new Response(JSON.stringify({ id }), { headers: h });
});
