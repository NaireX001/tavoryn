// TAVORYN CRM · automation runner. Called every minute by pg_cron (see supabase/live-setup.sql).
// 1. turns new database events into workflow enrolments
// 2. walks every due workflow until it finishes or reaches a wait
// Safe to call any time: rows are claimed before work, so overlapping calls don't double-send.
import { admin, json, CORS, now, uid, sendTemplate, mergeCtx } from './_shared/core';
import { fill } from '../src/email/render';

const UNIT_MS: Record<string, number> = { minutes: 6e4, hours: 36e5, days: 864e5 };
const findStep = (l: any[], id: string): any => { for (const s of l || []) { if (s.id === id) return s; const r = findStep(s.yes, id) || findStep(s.no, id); if (r) return r; } return null; };
const LABEL: Record<string, string> = { lead_form: 'Website form submitted', contact_created: 'Contact created', tag_added: 'Tag added', stage_changed: 'Opportunity entered a stage', opportunity_won: 'Opportunity won', appointment_booked: 'Appointment booked', message_received: 'Client sent a message', manual: 'Added manually' };

async function enrol(sb: any) {
  const { data: events } = await sb.rpc('claim_events', { max_rows: 200 });
  if (!events?.length) return 0;
  const { data: autos } = await sb.from('automations').select('*');
  for (const ev of events) {
    const p = ev.payload || {};
    for (const a of autos || []) {
      if (a.trigger?.type !== ev.type) continue;
      if (ev.type === 'manual' ? a.id !== p.automation_id : !a.active) continue;
      const c = a.trigger.config || {};
      if (ev.type === 'tag_added' && c.tag && c.tag !== p.tag) continue;
      if (ev.type === 'stage_changed' && c.stage_id && c.stage_id !== p.stage_id) continue;
      if (ev.type === 'opportunity_won' && c.pipeline_id && c.pipeline_id !== p.pipeline_id) continue;
      if (ev.type === 'appointment_booked' && c.calendar_id && c.calendar_id !== p.calendar_id) continue;
      if (ev.type === 'contact_created' && c.source && c.source !== p.source) continue;
      if (p.contact_id) {
        const { count } = await sb.from('automation_runs').select('id', { count: 'exact', head: true }).eq('automation_id', a.id).eq('contact_id', p.contact_id).in('status', ['running', 'waiting']);
        if (count) continue;
      }
      await sb.from('automation_runs').insert({ automation_id: a.id, contact_id: p.contact_id || null, opportunity_id: p.opportunity_id || null, status: 'running', queue: (a.steps || []).map((s: any) => s.id), context: { started_at: now(), appointment_id: p.appointment_id || null }, log: [{ at: now(), text: `Enrolled: ${LABEL[ev.type] || ev.type}`, kind: 'ok' }] });
    }
  }
  return events.length;
}

async function runAll(sb: any, force?: string) {
  const { data: runs } = await sb.rpc('claim_runs', { max_rows: 100, force_id: force || null });
  let n = 0;
  for (const r0 of runs || []) {
    n++;
    const { data: a } = await sb.from('automations').select('*').eq('id', r0.automation_id).single();
    const r = { ...r0, queue: [...(r0.queue || [])], log: [...(r0.log || [])] };
    const log = (text: string, kind = 'ok') => r.log.push({ at: now(), text, kind });
    if (!a) { await sb.from('automation_runs').update({ status: 'stopped', locked_until: null }).eq('id', r.id); continue; }
    try {
      if (r.status === 'waiting') {
        const due = !r.wake_at || +new Date(r.wake_at) <= Date.now() || force === r.id;
        if (r.wait_for) {
          const step = findStep(a.steps, r.wait_for); const who = step?.config?.who || 'contact';
          let q = sb.from('messages').select('id', { count: 'exact', head: true }).eq('contact_id', r.contact_id).gt('created_at', r.context?.wait_since || r.created_at);
          q = who === 'contact' ? q.eq('direction', 'in') : q.eq('direction', 'out').is('automation_id', null);
          const { count } = await q; const got = (count || 0) > 0;
          if (got || due) { log(got ? (who === 'contact' ? 'Reply received → Yes branch' : 'Team replied → Yes branch') : 'No reply in time → No branch', 'branch'); r.queue = [...((got ? step?.yes : step?.no) || []).map((x: any) => x.id), ...r.queue]; r.wait_for = null; r.wake_at = null; r.status = 'running'; }
        } else if (due) { r.status = 'running'; r.wake_at = null; log('Wait finished'); }
      }
      let guard = 0;
      while (r.status === 'running' && r.queue.length && guard++ < 60) {
        const step = findStep(a.steps, r.queue.shift()); if (!step) continue;
        try { await runStep(sb, a, r, step, log); } catch (e: any) { log(`${step.type} failed: ${e.message}`, 'err'); }
      }
      if (r.status === 'running' && !r.queue.length) { r.status = 'done'; log('Workflow finished'); }
    } catch (e: any) { log(`Runner error: ${e.message}`, 'err'); r.status = 'failed'; }
    await sb.from('automation_runs').update({ status: r.status, queue: r.queue, wake_at: r.wake_at, wait_for: r.wait_for, context: r.context, log: r.log, opportunity_id: r.opportunity_id, updated_at: now(), locked_until: null }).eq('id', r.id);
  }
  return n;
}

async function runStep(sb: any, a: any, r: any, step: any, log: (t: string, k?: string) => void) {
  const c = step.config || {};
  const { data: contact } = r.contact_id ? await sb.from('contacts').select('*').eq('id', r.contact_id).single() : { data: null };
  const firstAdmin = async () => (await sb.from('profiles').select('id').eq('role', 'admin').eq('active', true).order('created_at').limit(1)).data?.[0]?.id || null;
  const ownerOf = async (who: string) => who === 'owner' ? (contact?.owner_id || await firstAdmin()) : who;
  const ctx = async () => mergeCtx(sb, contact, r.context);
  switch (step.type) {
    case 'send_email': if (!contact) throw new Error('No contact'); await sendTemplate(sb, contact, c.template_id, { automation_id: a.id, extra: r.context }); log('Email sent'); break;
    case 'wait': { const ms = (+c.amount || 1) * (UNIT_MS[c.unit] || 36e5); r.status = 'waiting'; r.wake_at = new Date(Date.now() + ms).toISOString(); log(`Waiting ${c.amount} ${c.unit}`, 'wait'); break; }
    case 'wait_reply': { const ms = (+c.amount || 1) * (UNIT_MS[c.unit] || 36e5); r.status = 'waiting'; r.wait_for = step.id; r.wake_at = new Date(Date.now() + ms).toISOString(); r.context = { ...r.context, wait_since: now() }; log(`Waiting up to ${c.amount} ${c.unit} for ${c.who === 'team' ? 'a team reply' : 'a reply'}`, 'wait'); break; }
    case 'if': {
      let ok = false;
      if (contact) switch (c.cond) {
        case 'has_tag': ok = (contact.tags || []).includes(String(c.tag || '').toLowerCase()); break;
        case 'replied': ok = ((await sb.from('messages').select('id', { count: 'exact', head: true }).eq('contact_id', contact.id).eq('direction', 'in').gt('created_at', r.created_at)).count || 0) > 0; break;
        case 'has_appointment': ok = ((await sb.from('appointments').select('id', { count: 'exact', head: true }).eq('contact_id', contact.id).neq('status', 'cancelled').gt('start_at', now())).count || 0) > 0; break;
        case 'stage_is': ok = ((await sb.from('opportunities').select('id', { count: 'exact', head: true }).eq('contact_id', contact.id).eq('stage_id', c.stage_id)).count || 0) > 0; break;
        case 'field_equals': ok = String(contact[c.key] ?? contact.custom?.[c.key] ?? '').toLowerCase() === String(c.value || '').toLowerCase(); break;
        case 'has_email': ok = !!contact.email; break;
      }
      log(`Condition is ${ok ? 'true → Yes' : 'false → No'}`, 'branch');
      r.queue = [...((ok ? step.yes : step.no) || []).map((x: any) => x.id), ...r.queue]; break;
    }
    case 'add_tag': case 'remove_tag': {
      if (!contact) throw new Error('No contact'); const t = String(c.tag || '').trim().toLowerCase(); if (!t) break;
      const tags = step.type === 'add_tag' ? [...new Set([...(contact.tags || []), t])] : (contact.tags || []).filter((x: string) => x !== t);
      await sb.from('contacts').update({ tags, updated_at: now() }).eq('id', contact.id); log(`${step.type === 'add_tag' ? 'Added' : 'Removed'} tag “${t}”`); break;
    }
    case 'update_field': {
      if (!contact || !c.key) break; const v = fill(c.value || '', await ctx());
      const std = ['first_name', 'last_name', 'email', 'phone', 'company', 'service', 'source'];
      await sb.from('contacts').update(std.includes(c.key) ? { [c.key]: v, updated_at: now() } : { custom: { ...contact.custom, [c.key]: v }, updated_at: now() }).eq('id', contact.id); log(`Set ${c.key}`); break;
    }
    case 'assign_owner': {
      if (!contact) break; let u = c.user_id;
      if (u === 'round_robin') { const { data: team } = await sb.from('profiles').select('id').eq('active', true).order('created_at'); const { count } = await sb.from('automation_runs').select('id', { count: 'exact', head: true }).eq('automation_id', a.id); u = team?.[(count || 0) % Math.max(team.length, 1)]?.id; }
      await sb.from('contacts').update({ owner_id: u || null, updated_at: now() }).eq('id', contact.id); log('Owner assigned'); break;
    }
    case 'create_task': {
      const assignee = await ownerOf(c.assignee || 'owner');
      await sb.from('tasks').insert({ title: fill(c.title || 'Follow up', await ctx()), description: `Created by automation “${a.name}”`, due_at: new Date(Date.now() + (+c.due_hours || 1) * 36e5).toISOString(), priority: c.priority || 'high', status: 'todo', assignee_id: assignee, contact_id: contact?.id || null, opportunity_id: r.opportunity_id, recurrence: 'none', checklist: [] });
      log('Task created'); break;
    }
    case 'notify': {
      const ids = c.user === 'admins' ? ((await sb.from('profiles').select('id').eq('role', 'admin').eq('active', true)).data || []).map((p: any) => p.id) : [await ownerOf(c.user || 'owner')].filter(Boolean);
      const text = fill(c.text || 'Heads up about {{contact.full_name}}', await ctx());
      if (ids.length) await sb.from('notifications').insert(ids.map((u: string) => ({ user_id: u, text, link: contact ? `/contacts/${contact.id}` : '/dashboard' })));
      log(`Alerted ${ids.length} team member${ids.length === 1 ? '' : 's'}`); break;
    }
    case 'move_opp': {
      if (!c.pipeline_id || !c.stage_id) throw new Error('Pick a pipeline and stage');
      let opp = r.opportunity_id ? (await sb.from('opportunities').select('*').eq('id', r.opportunity_id).single()).data : null;
      if (!opp && contact) opp = (await sb.from('opportunities').select('*').eq('contact_id', contact.id).eq('status', 'open').order('updated_at', { ascending: false }).limit(1)).data?.[0];
      if (opp) { if (opp.stage_id !== c.stage_id) await sb.from('opportunities').update({ pipeline_id: c.pipeline_id, stage_id: c.stage_id, updated_at: now(), stage_changed_at: now() }).eq('id', opp.id); }
      else if (contact) { const id = uid(); await sb.from('opportunities').insert({ id, title: `${contact.company || `${contact.first_name} ${contact.last_name}`.trim()}${contact.service ? ' · ' + contact.service : ''}`, contact_id: contact.id, pipeline_id: c.pipeline_id, stage_id: c.stage_id, value: 0, status: 'open', owner_id: contact.owner_id, service: contact.service, position: -1 }); r.opportunity_id = id; }
      log('Opportunity moved'); break;
    }
    default: log(`Unknown step ${step.type}`, 'err');
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const sb = admin(); let force: string | undefined;
  try { const b = await req.json(); force = b?.force_run_id; } catch { /* cron sends an empty body */ }
  const enrolled = await enrol(sb);
  const ran = await runAll(sb, force);
  return json({ ok: true, events: enrolled, runs: ran });
});
declare const Deno: any;
