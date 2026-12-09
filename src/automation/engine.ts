import { store, uid, now } from '../data/store';
import { Automation, AutomationRun, Step, Contact, TriggerType, Appointment, Doc } from '../data/types';
import { renderEmail, toText, fill, MergeCtx } from '../email/render';

/* ------------------------------------------------------------------ *
 * Automations: "when this happens, do that".
 * Triggers enrol a contact into a workflow (a "run"). The runner walks the
 * steps in order, pausing on waits. In demo mode this runs in the browser;
 * in live mode the same steps run on the server every minute.
 * ------------------------------------------------------------------ */

export const TRIGGERS: { type: TriggerType; label: string; help: string }[] = [
  { type: 'lead_form', label: 'Website form submitted', help: 'Someone fills in the Start a Project form.' },
  { type: 'contact_created', label: 'Contact created', help: 'Any new contact, from any source.' },
  { type: 'tag_added', label: 'Tag added', help: 'A specific tag is added to a contact.' },
  { type: 'stage_changed', label: 'Opportunity enters a stage', help: 'An opportunity moves into a chosen stage.' },
  { type: 'opportunity_won', label: 'Opportunity won', help: 'A deal is marked as won.' },
  { type: 'appointment_booked', label: 'Appointment booked', help: 'A call is booked on a calendar.' },
  { type: 'message_received', label: 'Client sends a message', help: 'An email or message comes in from a contact.' },
  { type: 'manual', label: 'Added manually', help: 'You enrol contacts yourself from their page.' },
];

export const STEP_TYPES: { type: string; label: string; group: string; help: string }[] = [
  { type: 'send_email', label: 'Send email', group: 'Message', help: 'Send one of your email templates.' },
  { type: 'notify', label: 'Alert a team member', group: 'Team', help: 'In-app alert (and email once live).' },
  { type: 'create_task', label: 'Create a task', group: 'Team', help: 'Give someone a task with a due time.' },
  { type: 'assign_owner', label: 'Assign owner', group: 'Team', help: 'Set who owns the contact.' },
  { type: 'wait', label: 'Wait', group: 'Timing', help: 'Pause for minutes, hours or days.' },
  { type: 'wait_reply', label: 'Wait for a reply', group: 'Timing', help: 'Branch on whether a reply arrives in time.' },
  { type: 'if', label: 'If / else', group: 'Logic', help: 'Branch on a condition.' },
  { type: 'add_tag', label: 'Add tag', group: 'Contact', help: '' },
  { type: 'remove_tag', label: 'Remove tag', group: 'Contact', help: '' },
  { type: 'update_field', label: 'Update a field', group: 'Contact', help: 'Set a contact or custom field.' },
  { type: 'move_opp', label: 'Move opportunity', group: 'Pipeline', help: 'Move to a pipeline stage (creates one if needed).' },
];
export const BRANCHING = ['if', 'wait_reply'];

export const UNIT_MS: Record<string, number> = { minutes: 6e4, hours: 36e5, days: 864e5 };

/* ---------- helpers ---------- */
export function findStep(steps: Step[], id: string): Step | null {
  for (const s of steps) { if (s.id === id) return s; const r = findStep(s.yes || [], id) || findStep(s.no || [], id); if (r) return r; }
  return null;
}
export function mergeCtx(c: Contact | null | undefined, extra: Record<string, any> = {}): MergeCtx {
  const s = store; const owner = s.db.profiles.find(p => p.id === c?.owner_id) || s.me;
  const ctx: MergeCtx = {
    'contact.first_name': c?.first_name || '', 'contact.last_name': c?.last_name || '', 'contact.full_name': c ? `${c.first_name} ${c.last_name}`.trim() : '',
    'contact.email': c?.email || '', 'contact.phone': c?.phone || '', 'contact.company': c?.company || '', 'contact.service': c?.service || '',
    'user.full_name': owner?.full_name || 'TAVORYN', 'user.title': owner?.title || '', 'company.name': s.settings.company_name || 'TAVORYN',
    'booking.link': bookingLink(s.db.calendars.find(k => k.active)?.slug || ''),
  };
  if (c) for (const [k, v] of Object.entries(c.custom || {})) ctx['contact.' + k] = v;
  const appt: Appointment | undefined = extra.appointment_id ? s.db.appointments.find(a => a.id === extra.appointment_id) : c ? s.db.appointments.filter(a => a.contact_id === c.id && a.status !== 'cancelled' && +new Date(a.start_at) > Date.now() - 864e5).sort((a, b) => a.start_at.localeCompare(b.start_at))[0] : undefined;
  if (appt) {
    const cal = s.db.calendars.find(k => k.id === appt.calendar_id); const tz = cal?.timezone;
    ctx['appointment.date'] = new Date(appt.start_at).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz });
    ctx['appointment.time'] = new Date(appt.start_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: tz }) + (tz ? ` (${tz.split('/').pop()!.replace('_', ' ')} time)` : '');
    ctx['appointment.link'] = appt.location;
  }
  const doc: Doc | undefined = extra.document_id ? s.db.documents.find(d => d.id === extra.document_id) : c ? s.db.documents.filter(d => d.contact_id === c.id && d.status !== 'void').sort((a, b) => b.created_at.localeCompare(a.created_at))[0] : undefined;
  if (doc) { ctx['document.link'] = docLink(doc.token); ctx['document.total'] = docTotalStr(doc); }
  return ctx;
}
export const appBase = () => location.origin + location.pathname;
export const bookingLink = (slug: string) => slug ? `${appBase()}#/book/${slug}` : '';
export const docLink = (token: string) => `${appBase()}#/doc/${token}`;
export const docTotals = (d: Doc) => { const sub = d.items.reduce((a, i) => a + i.qty * i.price, 0); const disc = Math.min(d.discount || 0, sub); const tax = (sub - disc) * (d.tax_rate || 0) / 100; return { sub, disc, tax, total: sub - disc + tax }; };
export const docTotalStr = (d: Doc) => { try { return new Intl.NumberFormat('en-GB', { style: 'currency', currency: d.currency || 'GBP' }).format(docTotals(d).total); } catch { return String(docTotals(d).total); } };

/* ---------- sending email (demo: logged only; live: via the send-email function) ---------- */
export async function sendTemplateEmail(contact: Contact, templateId: string, opts: { automation_id?: string | null; extra?: Record<string, any>; subject?: string } = {}) {
  const s = store; const tpl = s.db.email_templates.find(t => t.id === templateId);
  if (!tpl) throw new Error('Email template not found');
  if (contact.dnd) throw new Error(`${contact.first_name || 'Contact'} is marked Do not contact`);
  if (!contact.email) throw new Error('Contact has no email address');
  const ctx = mergeCtx(contact, opts.extra);
  const subject = fill(opts.subject || tpl.subject, ctx);
  const html = renderEmail(tpl.design, ctx, { subject, preheader: tpl.preheader });
  const id = uid();
  await s.insert('messages', { id, contact_id: contact.id, direction: 'out', channel: 'email', subject, body: toText(tpl.design, ctx), html, status: s.mode === 'demo' ? 'sent' : 'queued', template_id: tpl.id, automation_id: opts.automation_id || null, sent_by: opts.automation_id ? null : s.me?.id || null, read: true, created_at: now() });
  if (s.mode === 'live') await s.sendEmail(id);
  s.log('email_sent', `Email sent: “${subject}”`, { contact_id: contact.id });
  return id;
}

/* ---------- enrolment ---------- */
export function fire(type: TriggerType, p: { contact_id?: string | null; opportunity_id?: string | null; tag?: string; stage_id?: string; pipeline_id?: string; calendar_id?: string; appointment_id?: string; automation_id?: string }) {
  const s = store;
  if (s.mode !== 'demo') {
    // live: the database records events itself; only manual enrolment comes from here
    if (type === 'manual') s.rawInsert('events', { type: 'manual', payload: { contact_id: p.contact_id, automation_id: p.automation_id } }).then(() => s.call('automation-runner', {})).catch((e: any) => s.toast(e.message, 'err'));
    return;
  }
  for (const a of s.db.automations) {
    if (!a.active && type !== 'manual') continue;
    if (a.trigger.type !== type) continue;
    if (type === 'manual' && a.id !== p.automation_id) continue;
    const c = a.trigger.config || {};
    if (type === 'tag_added' && c.tag && c.tag !== p.tag) continue;
    if (type === 'stage_changed' && c.stage_id && c.stage_id !== p.stage_id) continue;
    if (type === 'opportunity_won' && c.pipeline_id && c.pipeline_id !== p.pipeline_id) continue;
    if (type === 'appointment_booked' && c.calendar_id && c.calendar_id !== p.calendar_id) continue;
    if (type === 'contact_created' && c.source && s.db.contacts.find(x => x.id === p.contact_id)?.source !== c.source) continue;
    // don't double-enrol a contact that's already in this workflow
    if (s.db.automation_runs.some(r => r.automation_id === a.id && r.contact_id === p.contact_id && (r.status === 'running' || r.status === 'waiting'))) continue;
    const run: AutomationRun = { id: uid(), automation_id: a.id, contact_id: p.contact_id || null, opportunity_id: p.opportunity_id || null, status: 'running', queue: a.steps.map(x => x.id), wake_at: null, wait_for: null, context: { started_at: now(), appointment_id: p.appointment_id }, log: [{ at: now(), text: `Enrolled: ${TRIGGERS.find(t => t.type === type)?.label}`, kind: 'ok' }], created_at: now(), updated_at: now() };
    s.insert('automation_runs', run).then(() => tick());
  }
}

/* ---------- the runner ---------- */
let busy = false;
export async function tick(force?: string) {
  if (store.mode === 'live') { if (force) { await store.update('automation_runs', force, { wake_at: new Date().toISOString() }); await store.call('automation-runner', { force_run_id: force }).catch((e: any) => store.toast(e.message, 'err')); } return; }
  const s = store; if (busy || s.status !== 'ready') return; busy = true;
  try {
    for (const r0 of s.db.automation_runs) {
      if (r0.status !== 'running' && r0.status !== 'waiting') continue;
      const a = s.db.automations.find(x => x.id === r0.automation_id);
      if (!a) { await s.update('automation_runs', r0.id, { status: 'stopped' }); continue; }
      let r: AutomationRun = { ...r0, queue: [...r0.queue], log: [...r0.log] };
      const log = (text: string, kind: RunLogKind = 'ok') => r.log.push({ at: now(), text, kind });
      if (r.status === 'waiting') {
        const due = r.wake_at && (+new Date(r.wake_at) <= Date.now() || force === r.id);
        if (r.wait_for) {
          const step = findStep(a.steps, r.wait_for);
          const since = r.context.wait_since || r.created_at;
          const who = step?.config.who || 'contact';
          const got = s.db.messages.some(m => m.contact_id === r.contact_id && +new Date(m.created_at) > +new Date(since) && (who === 'contact' ? m.direction === 'in' : m.direction === 'out' && !m.automation_id));
          if (got || due) {
            log(got ? (who === 'contact' ? 'Reply received → Yes branch' : 'Team replied → Yes branch') : 'No reply in time → No branch', 'branch');
            r.queue = [...((got ? step?.yes : step?.no) || []).map(x => x.id), ...r.queue]; r.wait_for = null; r.wake_at = null; r.status = 'running';
          } else continue;
        } else if (due) { r.status = 'running'; r.wake_at = null; log('Wait finished'); }
        else continue;
      }
      // execute until we hit a wait or run out of steps
      let guard = 0;
      while (r.status === 'running' && r.queue.length && guard++ < 60) {
        const step = findStep(a.steps, r.queue.shift()!); if (!step) continue;
        try { await runStep(a, r, step, log); }
        catch (e: any) { log(`${STEP_TYPES.find(x => x.type === step.type)?.label || step.type} failed: ${e.message}`, 'err'); }
      }
      if (r.status === 'running' && !r.queue.length) { r.status = 'done'; log('Workflow finished'); }
      r.updated_at = now();
      await s.update('automation_runs', r.id, { status: r.status, queue: r.queue, wake_at: r.wake_at, wait_for: r.wait_for, context: r.context, log: r.log, updated_at: r.updated_at });
    }
  } finally { busy = false; }
}
type RunLogKind = 'ok' | 'wait' | 'err' | 'branch';

async function runStep(a: Automation, r: AutomationRun, step: Step, log: (t: string, k?: RunLogKind) => void) {
  const s = store; const c = step.config || {};
  const contact = s.db.contacts.find(x => x.id === r.contact_id) || null;
  const ownerOf = (who: string) => who === 'owner' ? (contact?.owner_id || s.db.profiles.find(p => p.role === 'admin')?.id || null) : who;
  switch (step.type) {
    case 'send_email': {
      if (!contact) throw new Error('No contact');
      await sendTemplateEmail(contact, c.template_id, { automation_id: a.id, extra: r.context });
      log(`Email sent: ${s.db.email_templates.find(t => t.id === c.template_id)?.name}`); break;
    }
    case 'wait': {
      const ms = (+c.amount || 1) * (UNIT_MS[c.unit] || 36e5);
      r.status = 'waiting'; r.wake_at = new Date(Date.now() + ms).toISOString(); log(`Waiting ${c.amount} ${c.unit}`, 'wait'); break;
    }
    case 'wait_reply': {
      const ms = (+c.amount || 1) * (UNIT_MS[c.unit] || 36e5);
      r.status = 'waiting'; r.wait_for = step.id; r.wake_at = new Date(Date.now() + ms).toISOString(); r.context = { ...r.context, wait_since: now() };
      log(`Waiting up to ${c.amount} ${c.unit} for ${c.who === 'team' ? 'a team reply' : 'a reply'}`, 'wait'); break;
    }
    case 'if': {
      const ok = checkCondition(c, contact, r);
      log(`Condition “${describeCondition(c)}” is ${ok ? 'true → Yes' : 'false → No'}`, 'branch');
      r.queue = [...((ok ? step.yes : step.no) || []).map(x => x.id), ...r.queue]; break;
    }
    case 'add_tag': case 'remove_tag': {
      if (!contact) throw new Error('No contact'); const t = String(c.tag || '').trim().toLowerCase(); if (!t) break;
      const tags = step.type === 'add_tag' ? [...new Set([...contact.tags, t])] : contact.tags.filter(x => x !== t);
      await s.update('contacts', contact.id, { tags, updated_at: now() }); log(`${step.type === 'add_tag' ? 'Added' : 'Removed'} tag “${t}”`); break;
    }
    case 'update_field': {
      if (!contact) throw new Error('No contact'); const k = c.key as string; if (!k) break;
      const std = ['first_name', 'last_name', 'email', 'phone', 'company', 'service', 'source'];
      await s.update('contacts', contact.id, std.includes(k) ? { [k]: fill(c.value || '', mergeCtx(contact)), updated_at: now() } as any : { custom: { ...contact.custom, [k]: fill(c.value || '', mergeCtx(contact)) }, updated_at: now() });
      log(`Set ${k} to “${c.value}”`); break;
    }
    case 'assign_owner': {
      if (!contact) throw new Error('No contact');
      let uidv = c.user_id;
      if (uidv === 'round_robin') { const team = s.db.profiles.filter(p => p.active).sort((x, y) => x.created_at.localeCompare(y.created_at)); const n = (s.db.automation_runs.filter(x => x.automation_id === a.id).length) % Math.max(team.length, 1); uidv = team[n]?.id; }
      await s.update('contacts', contact.id, { owner_id: uidv || null, updated_at: now() }); log(`Owner set to ${s.db.profiles.find(p => p.id === uidv)?.full_name || 'nobody'}`); break;
    }
    case 'create_task': {
      const assignee = ownerOf(c.assignee || 'owner');
      await s.insert('tasks', { id: uid(), title: fill(c.title || 'Follow up', mergeCtx(contact)), description: `Created by automation “${a.name}”`, due_at: new Date(Date.now() + (+c.due_hours || 1) * 36e5).toISOString(), priority: c.priority || 'high', status: 'todo', assignee_id: assignee, contact_id: contact?.id || null, opportunity_id: r.opportunity_id, recurrence: 'none', checklist: [], created_by: null, created_at: now(), completed_at: null });
      log(`Task created for ${s.db.profiles.find(p => p.id === assignee)?.full_name || 'unassigned'}`); break;
    }
    case 'notify': {
      const ids = c.user === 'admins' ? s.db.profiles.filter(p => p.role === 'admin' && p.active).map(p => p.id) : [ownerOf(c.user || 'owner')].filter(Boolean) as string[];
      const text = fill(c.text || 'Heads up about {{contact.full_name}}', mergeCtx(contact));
      await s.insert('notifications', ids.map(u => ({ id: uid(), user_id: u, text, link: contact ? `/contacts/${contact.id}` : '/dashboard', read: false, created_at: now() })));
      log(`Alerted ${ids.map(i => s.db.profiles.find(p => p.id === i)?.full_name).join(', ') || 'nobody'}`); break;
    }
    case 'move_opp': {
      if (!c.pipeline_id || !c.stage_id) throw new Error('Pick a pipeline and stage');
      let opp = s.db.opportunities.find(o => o.id === r.opportunity_id) || s.db.opportunities.filter(o => o.contact_id === contact?.id && o.status === 'open').sort((x, y) => y.updated_at.localeCompare(x.updated_at))[0];
      const { moveOpp } = await import('../ui/editors');
      if (opp) await moveOpp(opp, c.pipeline_id, c.stage_id);
      else if (contact) { const id = uid(); await s.insert('opportunities', { id, title: `${contact.company || `${contact.first_name} ${contact.last_name}`.trim()}${contact.service ? ' · ' + contact.service : ''}`, contact_id: contact.id, pipeline_id: c.pipeline_id, stage_id: c.stage_id, value: 0, status: 'open', owner_id: contact.owner_id, service: contact.service, close_date: null, position: -1, created_at: now(), updated_at: now(), stage_changed_at: now() }); r.opportunity_id = id; }
      log(`Opportunity moved to ${s.db.stages.find(x => x.id === c.stage_id)?.name}`); break;
    }
    default: log(`Unknown step ${step.type}`, 'err');
  }
}

export const CONDITIONS = [
  { k: 'has_tag', label: 'Contact has tag' },
  { k: 'replied', label: 'Contact has replied since enrolling' },
  { k: 'has_appointment', label: 'Contact has an upcoming appointment' },
  { k: 'stage_is', label: 'Opportunity is in stage' },
  { k: 'field_equals', label: 'Field equals' },
  { k: 'has_email', label: 'Contact has an email address' },
];
export function describeCondition(c: Record<string, any>) {
  const s = store;
  switch (c.cond) {
    case 'has_tag': return `has tag “${c.tag || '…'}”`;
    case 'replied': return 'has replied';
    case 'has_appointment': return 'has an upcoming appointment';
    case 'stage_is': return `opportunity is in ${s.db.stages.find(x => x.id === c.stage_id)?.name || '…'}`;
    case 'field_equals': return `${c.key || 'field'} = “${c.value || ''}”`;
    case 'has_email': return 'has an email';
    default: return 'choose a condition';
  }
}
function checkCondition(c: Record<string, any>, contact: Contact | null, r: AutomationRun) {
  const s = store; if (!contact) return false;
  switch (c.cond) {
    case 'has_tag': return contact.tags.includes(String(c.tag || '').toLowerCase());
    case 'replied': return s.db.messages.some(m => m.contact_id === contact.id && m.direction === 'in' && +new Date(m.created_at) > +new Date(r.created_at));
    case 'has_appointment': return s.db.appointments.some(a => a.contact_id === contact.id && a.status !== 'cancelled' && +new Date(a.start_at) > Date.now());
    case 'stage_is': return s.db.opportunities.some(o => o.contact_id === contact.id && o.stage_id === c.stage_id);
    case 'field_equals': return String((contact as any)[c.key] ?? contact.custom[c.key] ?? '').toLowerCase() === String(c.value || '').toLowerCase();
    case 'has_email': return !!contact.email;
    default: return false;
  }
}

/* start the in-browser runner (demo mode only) */
let started = false;
export function startRunner() { if (started) return; started = true; setInterval(() => { if (store.mode === 'demo') tick(); }, 5000); }
