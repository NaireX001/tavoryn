// TAVORYN CRM · lead intake
// The website's "Start a Project" form posts here. Creates (or updates) the
// contact, opens an opportunity in the intake pipeline's first stage, saves the
// message as a note and gives the contact owner a follow-up task due in 1 hour.
//
// Deploy:  supabase functions deploy lead-intake --no-verify-jwt
// Secrets: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
//          ALLOWED_ORIGINS (optional) = "https://tavoryn.com,https://www.tavoryn.com"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const allowed = (Deno.env.get('ALLOWED_ORIGINS') || '*').split(',').map(s => s.trim());
const cors = (origin: string | null) => ({
  'Access-Control-Allow-Origin': allowed.includes('*') ? '*' : (origin && allowed.includes(origin) ? origin : allowed[0]),
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type',
});
const clean = (v: unknown, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

Deno.serve(async (req) => {
  const h = cors(req.headers.get('origin'));
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h });
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: h });

  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { return new Response('Bad JSON', { status: 400, headers: h }); }
  if (clean(body.company_website_hp)) return new Response(JSON.stringify({ ok: true }), { headers: h }); // honeypot: bots fill hidden fields

  const email = clean(body.email, 200).toLowerCase();
  const name = clean(body.name, 200);
  const [first_name, ...rest] = (clean(body.first_name) || name).split(' ');
  const last_name = clean(body.last_name) || rest.join(' ');
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return new Response('A valid email is required', { status: 422, headers: h });

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const now = new Date().toISOString();
  const service = clean(body.service, 120);
  const message = clean(body.message, 5000);
  const custom: Record<string, string> = {};
  for (const k of ['budget', 'timeline', 'website', 'country', 'industry']) if (clean(body[k])) custom[k] = clean(body[k]);

  const { data: settings } = await sb.from('settings').select('*').eq('id', 'workspace').single();
  const { data: admins } = await sb.from('profiles').select('id').eq('role', 'admin').eq('active', true).order('created_at').limit(1);
  const owner = admins?.[0]?.id ?? null;

  // contact: reuse if the email already exists
  const { data: existing } = await sb.from('contacts').select('*').ilike('email', email).limit(1);
  let contact = existing?.[0];
  if (contact) {
    await sb.from('contacts').update({ phone: contact.phone || clean(body.phone, 60), company: contact.company || clean(body.company, 200), service: service || contact.service, custom: { ...contact.custom, ...custom }, updated_at: now }).eq('id', contact.id);
  } else {
    const r = await sb.from('contacts').insert({ first_name, last_name, email, phone: clean(body.phone, 60), company: clean(body.company, 200), source: clean(body.source, 60) || 'Website form', service, tags: ['website-lead'], owner_id: owner, custom, created_at: now, updated_at: now }).select().single();
    if (r.error) return new Response(r.error.message, { status: 500, headers: h });
    contact = r.data;
    await sb.from('activities').insert({ contact_id: contact.id, type: 'contact_created', summary: 'Contact created from the website form', created_at: now });
  }

  // opportunity in the first stage of the intake pipeline
  const pipeline_id = settings?.intake_pipeline_id;
  if (pipeline_id) {
    const { data: stage } = await sb.from('stages').select('id,name').eq('pipeline_id', pipeline_id).order('position').limit(1).single();
    if (stage) {
      const o = await sb.from('opportunities').insert({ title: `${contact.company || `${contact.first_name} ${contact.last_name}`.trim()} · ${service || 'New enquiry'}`, contact_id: contact.id, pipeline_id, stage_id: stage.id, value: 0, status: 'open', owner_id: contact.owner_id ?? owner, service, created_at: now, updated_at: now, stage_changed_at: now }).select().single();
      if (o.data) await sb.from('activities').insert({ contact_id: contact.id, opportunity_id: o.data.id, type: 'opportunity_created', summary: `New opportunity in ${stage.name}`, created_at: now });
    }
  }
  if (message) await sb.from('notes').insert({ contact_id: contact.id, body: `Website enquiry:\n${message}`, created_at: now });
  await sb.from('tasks').insert({ title: `Reply to ${first_name || 'new lead'}'s enquiry`, description: message.slice(0, 500), due_at: new Date(Date.now() + 36e5).toISOString(), priority: 'high', status: 'todo', assignee_id: contact.owner_id ?? owner, contact_id: contact.id, created_at: now });

  return new Response(JSON.stringify({ ok: true }), { headers: { ...h, 'content-type': 'application/json' } });
});
