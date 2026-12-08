import { DB, Contact, Opportunity, Task, Activity, Note, Stage } from './types';
import { SERVICES, SOURCES } from './types';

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
  const settings = [{ id: 'workspace', company_name: 'TAVORYN', currency: 'GBP', intake_pipeline_id: sales.id, created_at: now }];
  return { profiles, settings, field_defs, pipelines, stages, contacts, opportunities, tasks, notes, activities };
}
