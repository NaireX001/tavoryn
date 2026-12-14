import { DB, Contact, Opportunity, Task, Activity, Note, Stage } from './types';
import { SERVICES, SOURCES, Calendar, Appointment, Message, EmailTemplate, Automation, Doc, Weekday } from './types';
import { STARTERS } from '../email/starters';

const uid = () => crypto.randomUUID();
const DAY = 864e5;
const ago = (d: number, h = 0) => new Date(Date.now() - d * DAY - h * 36e5).toISOString();
const ahead = (d: number, h = 10) => { const t = new Date(Date.now() + d * DAY); t.setHours(h, 0, 0, 0); return t.toISOString(); };

// Demo data only: fictional people and companies, so the demo can be shown to anyone.
export function seed(): DB {
  const now = new Date().toISOString();
  const me = { id: 'demo-admin', full_name: 'TAVORYN Admin', email: 'admin@tavoryn.com', role: 'admin' as const, title: 'Founder & Creative Director', color: '#ec7a22', active: true, created_at: ago(120) };
  const profiles = [
    me,
    { id: uid(), full_name: 'Co-Founder', email: 'cofounder@tavoryn.com', role: 'manager' as const, title: 'Business Development Lead', color: '#4aa3df', active: true, created_at: ago(110) },
    { id: uid(), full_name: 'CRM Specialist', email: 'crm@tavoryn.com', role: 'member' as const, title: 'CRM Specialist', color: '#8b7cf6', active: true, created_at: ago(90) },
    { id: uid(), full_name: 'App Developer', email: 'apps@tavoryn.com', role: 'member' as const, title: 'Mobile & Web App Developer', color: '#5fb88c', active: true, created_at: ago(80) },
    { id: uid(), full_name: 'Client Support', email: 'support@tavoryn.com', role: 'member' as const, title: 'Virtual Assistant & Client Support Lead', color: '#e0607e', active: true, created_at: ago(70) },
  ];
  const P = (name: string, position: number) => ({ id: uid(), name, position, created_at: ago(100) });
  const sales = P('Sales', 0), webD = P('Website Delivery', 1), appD = P('App Delivery', 2), care = P('Client Care & Upsell', 3);
  const pipelines = [sales, webD, appD, care];
  const mk = (p: { id: string }, names: string[], colors: string[]): Stage[] =>
    names.map((name, i) => ({ id: uid(), pipeline_id: p.id, name, position: i, color: colors[i % colors.length], created_at: ago(100) }));
  const stages = [
    ...mk(sales, ['New lead', 'Contacted', 'Discovery call', 'Proposal sent', 'Negotiation', 'Won'], ['#9aa0a6', '#4aa3df', '#8b7cf6', '#e8c547', '#f2a65a', '#5fb88c']),
    ...mk(webD, ['Kickoff', 'Design', 'Build', 'Client review', 'Launched'], ['#4aa3df', '#8b7cf6', '#ec7a22', '#e8c547', '#5fb88c']),
    ...mk(appD, ['Discovery', 'UX & screens', 'Development', 'Testing', 'Store launch'], ['#4aa3df', '#8b7cf6', '#ec7a22', '#e8c547', '#5fb88c']),
    ...mk(care, ['Onboarded', 'Monthly check-in', 'Upsell offered', 'Retained'], ['#4aa3df', '#e8c547', '#f2a65a', '#5fb88c']),
  ];
  const field_defs = [
    { id: uid(), key: 'budget', label: 'Budget', type: 'select' as const, options: ['Under £1k', '£1k–£3k', '£3k–£7k', '£7k+'], position: 0, created_at: ago(100) },
    { id: uid(), key: 'website', label: 'Website', type: 'url' as const, options: [], position: 1, created_at: ago(100) },
    { id: uid(), key: 'industry', label: 'Industry', type: 'text' as const, options: [], position: 2, created_at: ago(100) },
    { id: uid(), key: 'country', label: 'Country', type: 'select' as const, options: ['United Kingdom', 'United States', 'Canada', 'Australia', 'UAE', 'Other'], position: 3, created_at: ago(100) },
  ];
  const first = ['Oliver', 'Amelia', 'Harry', 'Isla', 'Jack', 'Ava', 'Noah', 'Mia', 'Leo', 'Grace', 'Ethan', 'Chloe', 'Lucas', 'Ella', 'Mason', 'Ruby', 'Logan', 'Sofia', 'Owen', 'Zara', 'Henry', 'Lily', 'Daniel', 'Freya', 'Samuel', 'Hannah', 'Adam', 'Layla'];
  const last = ['Bennett', 'Hughes', 'Carter', 'Fletcher', 'Morgan', 'Price', 'Walsh', 'Hayes', 'Brooks', 'Ellis', 'Reid', 'Shaw', 'Grant', 'Lowe', 'Marsh', 'Fox', 'Hart', 'Lane', 'Stone', 'Wade', 'Bishop', 'Cole', 'Dunn', 'Frost', 'Hale', 'Kemp', 'Nash', 'Pike'];
  const cos = ['Northgate Roofing', 'Brightside Dental', 'Kestrel Logistics', 'Maple & Oak Interiors', 'Harbour Fitness', 'Summit Legal', 'Bluefin Cafe', 'Crestview Homes', 'Ironbridge Motors', 'Willow Skin Clinic', 'Atlas Plumbing', 'Pinehurst Academy', 'Riverbank Florist', 'Copperline Studio', 'Evergreen Lawn Care', 'Orbit Tech Repairs', 'Saffron Kitchen', 'Lumen Photography', 'Granite Build Co', 'Velvet Bridal', 'Peak Physio', 'Nova Realty', 'Thistle Accountants', 'Echo Events', 'Quarry Landscapes', 'Ember Coffee Roasters', 'Harlow Pet Care', 'Cobalt Security'];
  const ind = ['Roofing', 'Dental', 'Logistics', 'Interiors', 'Fitness', 'Legal', 'Hospitality', 'Real estate', 'Automotive', 'Beauty'];
  const tagsPool = ['hot', 'follow-up', 'referral', 'uk', 'us', 'retainer', 'priority'];
  const contacts: Contact[] = first.map((f, i) => {
    const c = ago(Math.floor(i * 3.3) + 1, i);
    return {
      id: uid(), first_name: f, last_name: last[i], email: `${f.toLowerCase()}@${cos[i].toLowerCase().replace(/[^a-z]/g, '')}.co.uk`,
      phone: `+44 7${(700 + i * 13).toString().padStart(3, '0')} ${(100000 + i * 7919).toString().slice(0, 6)}`,
      company: cos[i], source: SOURCES[i % SOURCES.length], service: SERVICES[i % 5],
      tags: [tagsPool[i % 7], ...(i % 3 === 0 ? [tagsPool[(i + 2) % 7]] : [])], owner_id: profiles[i % profiles.length].id,
      custom: { budget: field_defs[0].options[i % 4], industry: ind[i % ind.length], country: field_defs[3].options[i % 3], website: i % 2 ? `https://${cos[i].toLowerCase().replace(/[^a-z]/g, '')}.co.uk` : '' },
      dnd: false, created_at: c, updated_at: c,
    };
  });
  const st = (p: { id: string }) => stages.filter(s => s.pipeline_id === p.id);
  const values = [1200, 2400, 3800, 950, 5600, 1800, 7200, 2900, 4100, 1500, 6400, 2200, 3300, 8800, 1100, 4700, 2600, 5200, 1900, 3600];
  const opportunities: Opportunity[] = [];
  contacts.forEach((c, i) => {
    let pipe = sales, idx = i % 6, status: Opportunity['status'] = 'open';
    if (i >= 18 && i < 22) { pipe = webD; idx = i % 5; }
    if (i >= 22 && i < 25) { pipe = appD; idx = i % 5; }
    if (i >= 25) { pipe = care; idx = i % 4; }
    if (pipe === sales && idx === 5) status = 'won';
    if (i === 7 || i === 13) status = 'lost';
    const s = st(pipe)[idx];
    const created = ago(Math.floor(i * 3.1) + 2);
    opportunities.push({
      id: uid(), title: `${c.company} · ${c.service}`, contact_id: c.id, pipeline_id: pipe.id, stage_id: s.id,
      value: values[i % values.length], status, owner_id: c.owner_id, service: c.service,
      close_date: status !== 'open' ? ago(i % 25) : ahead((i % 20) + 3), position: i, created_at: created, updated_at: created,
      stage_changed_at: ago(i % 5 === 2 ? 16 + i : i % 9),
    });
  });
  // a few extra won deals spread over past months so the revenue chart has history
  for (let m = 1; m <= 5; m++) for (let k = 0; k < 2; k++) {
    const c = contacts[(m * 5 + k) % contacts.length];
    const d = ago(m * 30 + k * 7);
    opportunities.push({
      id: uid(), title: `${c.company} · ${SERVICES[(m + k) % 5]} (past)`, contact_id: c.id, pipeline_id: sales.id, stage_id: st(sales)[5].id,
      value: 1500 + m * 700 + k * 900, status: 'won', owner_id: c.owner_id, service: SERVICES[(m + k) % 5], close_date: d,
      position: 100 + m * 2 + k, created_at: d, updated_at: d, stage_changed_at: d,
    });
  }
  const titles = ['Call back about the proposal', 'Send discovery call recap', 'Prepare website mockups', 'Chase signed contract', 'Upload brand assets to drive', 'Book kickoff meeting', 'Review app screens with client', 'Send monthly report', 'Check GHL workflow errors', 'Follow up on unpaid invoice', 'Draft social calendar for next month', 'Record Loom walkthrough'];
  const pr: Task['priority'][] = ['medium', 'high', 'low', 'urgent'];
  const tasks: Task[] = titles.map((t, i) => {
    const c = contacts[i * 2];
    const due = i < 3 ? ago(i + 1) : i < 6 ? ahead(0, 11 + i) : ahead(i - 4);
    return {
      id: uid(), title: t, description: '', due_at: due, priority: pr[i % 4], status: i === 9 ? 'done' : i % 4 === 1 ? 'in_progress' : 'todo',
      assignee_id: i % 2 ? profiles[(i % 4) + 1].id : me.id, contact_id: c.id, opportunity_id: opportunities[i * 2].id,
      recurrence: i === 7 ? 'monthly' : 'none', checklist: i === 2 ? [{ id: uid(), text: 'Homepage', done: true }, { id: uid(), text: 'Services page', done: false }, { id: uid(), text: 'Contact page', done: false }] : [],
      created_by: me.id, created_at: ago(5), completed_at: i === 9 ? ago(1) : null,
    };
  });
  const notes: Note[] = contacts.slice(0, 10).map((c, i) => ({
    id: uid(), contact_id: c.id, author_id: profiles[i % 3].id, created_at: ago(i, 3),
    body: ['Wants the site live before the spring season.', 'Prefers WhatsApp over email.', 'Budget approved by their director.', 'Asked for examples of roofing sites we built.', 'Currently on Wix, wants to move.'][i % 5],
  }));
  const activities: Activity[] = [];
  contacts.forEach((c, i) => {
    activities.push({ id: uid(), contact_id: c.id, opportunity_id: null, type: 'contact_created', summary: `Contact created from ${c.source}`, actor_id: null, created_at: c.created_at });
  });
  opportunities.slice(0, 20).forEach((o, i) => {
    const s = stages.find(x => x.id === o.stage_id)!;
    activities.push({ id: uid(), contact_id: o.contact_id, opportunity_id: o.id, type: 'stage_changed', summary: `Moved to ${s.name}`, actor_id: profiles[i % 5].id, created_at: o.stage_changed_at });
  });
  const settings = [{ id: 'workspace', company_name: 'TAVORYN', currency: 'GBP', intake_pipeline_id: sales.id, created_at: now, sender_name: 'TAVORYN', sender_email: 'hello@tavoryn.com', address: 'TAVORYN Ltd · London, United Kingdom', tax_rate: 20, invoice_prefix: 'TAV', payment_details: 'Pay by card using the button on this invoice, or by bank transfer using the details we send you.', timezone: 'Europe/London' }];

  /* ---------- phase 2 & 3 demo data ---------- */
  const email_templates: EmailTemplate[] = STARTERS.filter(x => x.name !== 'Blank').map((t, i) => ({ id: uid(), name: t.name, subject: t.subject, preheader: t.preheader, design: t.design(), category: t.category, created_by: me.id, created_at: ago(30 - i), updated_at: ago(10 - i) }));
  const tpl = (n: string) => email_templates.find(t => t.name === n)!.id;
  const week = (ranges: { start: string; end: string }[], days: Weekday[]) => Object.fromEntries((['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as Weekday[]).map(d => [d, days.includes(d) ? ranges : []])) as Calendar['availability'];
  const calendars: Calendar[] = [
    { id: uid(), name: 'Discovery call', slug: 'discovery-call', description: 'A free 30-minute call to talk through your goals and how TAVORYN can help.', owner_id: me.id, color: '#ec7a22', active: true, duration: 30, buffer: 10, min_notice_hours: 4, max_days_ahead: 30, slot_step: 30, availability: week([{ start: '09:00', end: '12:30' }, { start: '14:00', end: '17:30' }], ['mon', 'tue', 'wed', 'thu', 'fri']), timezone: 'Europe/London', location_type: 'google_meet', location_value: 'https://meet.google.com/tav-oryn-call', questions: [{ id: uid(), label: 'What would you like help with?', required: true }, { id: uid(), label: 'Your website (if you have one)', required: false }], pipeline_id: sales.id, stage_id: stages.find(x => x.pipeline_id === sales.id && x.name === 'Discovery call')!.id, confirmation_template_id: tpl('Discovery call booked'), created_at: ago(60) },
    { id: uid(), name: 'Project kickoff', slug: 'project-kickoff', description: 'A 60-minute kickoff for new clients: goals, access, timeline and next steps.', owner_id: profiles[1].id, color: '#4aa3df', active: true, duration: 60, buffer: 15, min_notice_hours: 24, max_days_ahead: 45, slot_step: 30, availability: week([{ start: '10:00', end: '16:00' }], ['tue', 'wed', 'thu']), timezone: 'Europe/London', location_type: 'zoom', location_value: 'https://zoom.us/j/0000000000', questions: [], pipeline_id: null, stage_id: null, confirmation_template_id: null, created_at: ago(50) },
  ];
  const at = (dayOffset: number, h: number, m = 0) => { const d = new Date(); d.setDate(d.getDate() + dayOffset); d.setHours(h, m, 0, 0); return d; };
  const appointments: Appointment[] = [[-6, 10], [-3, 15], [-1, 11], [0, 14], [1, 10], [1, 15], [2, 11], [3, 16], [6, 9]].map(([dd, h], i) => {
    const cal = calendars[i % 3 === 2 ? 1 : 0]; const st = at(dd, h, i % 2 ? 30 : 0); const c = contacts[(i * 3) % contacts.length];
    return { id: uid(), calendar_id: cal.id, contact_id: c.id, assignee_id: cal.owner_id, title: `${cal.name} · ${c.first_name} ${c.last_name}`, start_at: st.toISOString(), end_at: new Date(+st + cal.duration * 6e4).toISOString(), status: dd < 0 ? (i === 1 ? 'no_show' : 'completed') : 'booked', location: cal.location_value, notes: '', answers: {}, source: i % 2 ? 'manual' : 'booking_page', created_at: ago(8 - i) } as Appointment;
  });
  const messages: Message[] = [];
  contacts.slice(0, 8).forEach((c, i) => {
    messages.push({ id: uid(), contact_id: c.id, direction: 'out', channel: 'email', subject: `Thanks for reaching out, ${c.first_name}`, body: `Hi ${c.first_name}, thanks for getting in touch about ${c.service}. Someone from the team will reply within one working day.`, html: '', status: 'opened', template_id: tpl('Thanks for your enquiry'), automation_id: null, sent_by: null, read: true, created_at: ago(i + 2, 2) });
    if (i % 2 === 0) messages.push({ id: uid(), contact_id: c.id, direction: 'in', channel: i % 4 === 0 ? 'whatsapp' : 'email', subject: i % 4 === 0 ? '' : `Re: Thanks for reaching out, ${c.first_name}`, body: ['Thanks! Could we do a call on Thursday?', 'Great, what does a typical website project cost?', 'Can you send over a few examples of your work?', 'We need it live before March, is that doable?'][i / 2], html: '', status: 'received', template_id: null, automation_id: null, sent_by: null, read: i > 3, created_at: ago(i + 1, i) });
    if (i === 2) messages.push({ id: uid(), contact_id: c.id, direction: 'out', channel: 'email', subject: 'Examples of our work', body: 'Of course, here are three recent projects: tavoryn.com/work', html: '', status: 'delivered', template_id: null, automation_id: null, sent_by: me.id, read: true, created_at: ago(2) });
  });
  const salesStage = (n: string) => stages.find(x => x.pipeline_id === sales.id && x.name === n)!.id;
  const S = (type: string, config: any = {}, yes?: any[], no?: any[]) => ({ id: uid(), type, config, ...(yes ? { yes } : {}), ...(no ? { no } : {}) });
  const automations: Automation[] = [
    { id: uid(), name: 'New website lead: welcome and follow-up', active: true, trigger: { type: 'lead_form', config: {} }, created_by: me.id, created_at: ago(20), updated_at: ago(3), steps: [
      S('send_email', { template_id: tpl('Thanks for your enquiry') }),
      S('create_task', { title: 'Reply to {{contact.first_name}} ({{contact.company}})', due_hours: 1, assignee: 'owner', priority: 'high' }),
      S('wait_reply', { amount: 2, unit: 'days', who: 'contact' }, [S('add_tag', { tag: 'engaged' })], [S('send_email', { template_id: tpl('Proposal follow-up') }), S('notify', { user: 'owner', text: '{{contact.full_name}} hasn\'t replied in 2 days. Worth a call?' })]),
    ] },
    { id: uid(), name: 'Client message not answered: alert the team', active: true, trigger: { type: 'message_received', config: {} }, created_by: me.id, created_at: ago(18), updated_at: ago(2), steps: [
      S('wait_reply', { amount: 2, unit: 'hours', who: 'team' }, [], [S('notify', { user: 'owner', text: '{{contact.full_name}} messaged 2 hours ago and is still waiting for a reply.' }), S('create_task', { title: 'Reply to {{contact.first_name}} now', due_hours: 0.5, assignee: 'owner', priority: 'urgent' })]),
    ] },
    { id: uid(), name: 'Discovery call booked: confirm and move deal', active: true, trigger: { type: 'appointment_booked', config: { calendar_id: calendars[0].id } }, created_by: me.id, created_at: ago(15), updated_at: ago(5), steps: [
      S('move_opp', { pipeline_id: sales.id, stage_id: salesStage('Discovery call') }),
      S('add_tag', { tag: 'call-booked' }),
      S('notify', { user: 'owner', text: '{{contact.full_name}} booked a discovery call.' }),
    ] },
    { id: uid(), name: 'Deal won: start delivery', active: false, trigger: { type: 'opportunity_won', config: { pipeline_id: sales.id } }, created_by: me.id, created_at: ago(12), updated_at: ago(12), steps: [
      S('add_tag', { tag: 'client' }), S('create_task', { title: 'Book the kickoff call with {{contact.first_name}}', due_hours: 24, assignee: 'owner', priority: 'high' }),
    ] },
  ];
  const tok = () => uid().replace(/-/g, '').slice(0, 20);
  const items = (k: number) => [{ id: uid(), description: 'Website design (5 pages)', qty: 1, price: 1800 + k * 200 }, { id: uid(), description: 'SEO setup and Google Business Profile', qty: 1, price: 450 }, { id: uid(), description: 'Monthly care plan', qty: 3, price: 120 }];
  const documents: Doc[] = [
    { id: uid(), kind: 'proposal', number: 'TAV-P-0001', title: 'Website redesign and local SEO', contact_id: contacts[3].id, opportunity_id: opportunities[3].id, intro: 'Thank you for the chance to work together. Below is the scope we discussed: a fast, modern website that brings in enquiries, set up so Google can find you.', items: items(0), tax_rate: 20, discount: 0, currency: 'GBP', terms: '50% deposit to start, 50% on launch. Includes two rounds of revisions. Valid for 30 days.', status: 'sent', issue_date: ago(4), due_date: ahead(26), token: tok(), accepted_name: '', accepted_at: null, paid_at: null, created_by: me.id, created_at: ago(4), updated_at: ago(4) },
    { id: uid(), kind: 'invoice', number: 'TAV-0001', title: 'Website build: deposit', contact_id: contacts[5].id, opportunity_id: opportunities[5].id, intro: '', items: [{ id: uid(), description: 'Website build: 50% deposit', qty: 1, price: 1400 }], tax_rate: 20, discount: 0, currency: 'GBP', terms: 'Payment due within 14 days.', status: 'paid', issue_date: ago(20), due_date: ago(6), token: tok(), accepted_name: '', accepted_at: null, paid_at: ago(9), created_by: me.id, created_at: ago(20), updated_at: ago(9) },
    { id: uid(), kind: 'invoice', number: 'TAV-0002', title: 'CRM setup', contact_id: contacts[2].id, opportunity_id: null, intro: '', items: [{ id: uid(), description: 'GoHighLevel CRM setup and pipeline build', qty: 1, price: 950 }, { id: uid(), description: 'Automation workflows', qty: 3, price: 150 }], tax_rate: 20, discount: 100, currency: 'GBP', terms: 'Payment due within 14 days.', status: 'sent', issue_date: ago(18), due_date: ago(4), token: tok(), accepted_name: '', accepted_at: null, paid_at: null, created_by: me.id, created_at: ago(18), updated_at: ago(18) },
  ];
  const notifications = [
    { id: uid(), user_id: me.id, text: `${contacts[0].first_name} ${contacts[0].last_name} replied on WhatsApp.`, link: `/conversations?c=${contacts[0].id}`, read: false, created_at: ago(0, 2) },
    { id: uid(), user_id: me.id, text: `${contacts[3].first_name} ${contacts[3].last_name} booked a discovery call.`, link: `/contacts/${contacts[3].id}`, read: true, created_at: ago(1) },
  ];
  return { profiles, settings, field_defs, pipelines, stages, contacts, opportunities, tasks, notes, activities, calendars, appointments, messages, email_templates, automations, automation_runs: [], documents, notifications, media: [] };
}
