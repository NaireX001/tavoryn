import React, { useState } from 'react';
import { LuPlus, LuArrowLeft, LuZap, LuTrash2, LuCopy, LuPlay, LuPause, LuChevronUp, LuChevronDown, LuMail, LuClock, LuGitBranch, LuTag, LuBell, LuSquareCheckBig, LuUser, LuKanban, LuPencil, LuMessageSquare, LuSkipForward, LuCircleStop, LuWorkflow, LuSave } from 'react-icons/lu';
import { store, useStore, uid, now, can } from '../data/store';
import { Automation, Step, TriggerType, AutomationRun } from '../data/types';
import { Modal, Empty, Menu, useConfirm, when, fullName, PeopleSelect } from '../ui/kit';
import { go } from '../ui/route';
import { TRIGGERS, STEP_TYPES, BRANCHING, CONDITIONS, describeCondition, tick, fire } from '../automation/engine';

const STEP_ICON: Record<string, React.ReactNode> = { send_email: <LuMail />, wait: <LuClock />, wait_reply: <LuMessageSquare />, if: <LuGitBranch />, add_tag: <LuTag />, remove_tag: <LuTag />, notify: <LuBell />, create_task: <LuSquareCheckBig />, assign_owner: <LuUser />, move_opp: <LuKanban />, update_field: <LuPencil /> };

export function Automations({ id }: { id?: string }) {
  if (id) return <Flow id={id} />;
  return <AutomationList />;
}

function AutomationList() {
  const s = useStore(); const confirm = useConfirm();
  const create = async () => { const a: Automation = { id: uid(), name: 'New automation', active: false, trigger: { type: 'lead_form', config: {} }, steps: [], created_by: s.me?.id || null, created_at: now(), updated_at: now() }; await s.insert('automations', a); go(`/automations/${a.id}`); };
  const list = [...s.db.automations].sort((a, b) => Number(b.active) - Number(a.active) || b.updated_at.localeCompare(a.updated_at));
  return <>
    <div className="ph rise">
      <div><h2>Automations</h2><p>Simple rules that send messages, wait, branch and alert the team for you.</p></div>
      <div className="actions">{s.mode === 'demo' && <button className="btn" onClick={() => simulateLead()}><LuZap />Simulate a website lead</button>}{can('manage_pipelines') && <button className="btn primary" onClick={create}><LuPlus />New automation</button>}</div>
    </div>
    {list.length === 0 ? <Empty icon={<LuWorkflow />} title="No automations yet" text="Start with a welcome email for new website leads." action={<button className="btn primary" onClick={create}><LuPlus />New automation</button>} /> :
      <div className="stack rise">{list.map(a => {
        const runs = s.db.automation_runs.filter(r => r.automation_id === a.id); const live = runs.filter(r => r.status === 'running' || r.status === 'waiting').length;
        return <div key={a.id} className="auto-row" onClick={() => go(`/automations/${a.id}`)}>
          <span className={`auto-ic${a.active ? ' on' : ''}`}><LuZap /></span>
          <div style={{ minWidth: 0 }}><b>{a.name}</b><div className="meta"><span>When: {TRIGGERS.find(t => t.type === a.trigger.type)?.label}</span><span>{countSteps(a.steps)} steps</span><span>{runs.length} enrolled · {live} in progress</span><span>edited {when(a.updated_at)}</span></div></div>
          <div className="row" onClick={e => e.stopPropagation()}>
            <label className="switch" title={a.active ? 'On' : 'Off'}><input type="checkbox" checked={a.active} disabled={!can('manage_pipelines')} onChange={e => s.update('automations', a.id, { active: e.target.checked, updated_at: now() })} /><i /></label>
            <Menu button={o => <button className="btn ghost sm icon" onClick={o} aria-label="More">⋯</button>}>{close => <>
              <button onClick={async () => { close(); const c = { ...structuredClone(a), id: uid(), name: a.name + ' (copy)', active: false, steps: cloneSteps(a.steps), created_at: now(), updated_at: now() }; await s.insert('automations', c); s.toast('Duplicated'); }}><LuCopy />Duplicate</button>
              {can('delete') && <button style={{ color: 'var(--bad)' }} onClick={async () => { close(); if (await confirm({ title: `Delete “${a.name}”?`, text: 'Contacts currently in it will stop where they are.', ok: 'Delete', danger: true })) s.remove('automations', a.id); }}><LuTrash2 />Delete</button>}
            </>}</Menu>
          </div>
        </div>;
      })}</div>}
  </>;
}
const countSteps = (l: Step[]): number => l.reduce((n, x) => n + 1 + countSteps(x.yes || []) + countSteps(x.no || []), 0);
/* each If/else path ends on its own: anything placed after a branching step is copied into both paths (same behaviour as before) */
function splitAfterBranches(l: Step[]): Step[] {
  const out: Step[] = [];
  for (let i = 0; i < l.length; i++) {
    const x = l[i];
    if (BRANCHING.includes(x.type)) {
      const rest = l.slice(i + 1);
      out.push({ ...x, yes: splitAfterBranches([...(x.yes || []), ...rest]), no: splitAfterBranches([...(x.no || []), ...cloneSteps(rest)]) });
      return out;
    }
    out.push(x);
  }
  return out;
}
const cloneSteps = (l: Step[]): Step[] => l.map(x => ({ ...x, id: uid(), config: { ...x.config }, ...(x.yes ? { yes: cloneSteps(x.yes) } : {}), ...(x.no ? { no: cloneSteps(x.no) } : {}) }));

/* demo helper: pretend someone filled in the website form */
export async function simulateLead() {
  const s = store; const names = [['Sophie', 'Turner', 'Turner Kitchens'], ['Marcus', 'Reed', 'Reed Roofing'], ['Priya', 'Shah', 'Shah Dental'], ['Tom', 'Walker', 'Walker Builds']];
  const [f, l, co] = names[Math.floor(Math.random() * names.length)];
  const id = uid(); const svc = ['Websites & SEO', 'CRM & Systems', 'AI & Automation'][Math.floor(Math.random() * 3)];
  await s.insert('contacts', { id, first_name: f, last_name: l, email: `${f.toLowerCase()}.${Math.floor(Math.random() * 900 + 100)}@example.com`, phone: '+44 7700 900' + Math.floor(Math.random() * 900 + 100), company: co, source: 'Website form', service: svc, tags: ['website-lead'], owner_id: s.me?.id || null, custom: {}, dnd: false, created_at: now(), updated_at: now() });
  const pid = s.settings.intake_pipeline_id; const st = s.db.stages.filter(x => x.pipeline_id === pid).sort((a, b) => a.position - b.position)[0];
  if (pid && st) await s.insert('opportunities', { id: uid(), title: `${co} · ${svc}`, contact_id: id, pipeline_id: pid, stage_id: st.id, value: 0, status: 'open', owner_id: s.me?.id || null, service: svc, close_date: null, position: -1, created_at: now(), updated_at: now(), stage_changed_at: now() });
  await s.insert('notes', { id: uid(), contact_id: id, body: `Website enquiry:\nHi, we'd like help with ${svc.toLowerCase()}. Can you tell me more about pricing and timelines?`, author_id: null, created_at: now() });
  s.log('contact_created', 'Contact created from the website form (simulated)', { contact_id: id });
  fire('lead_form', { contact_id: id });
  s.toast(`New lead: ${f} ${l}. Check Contacts and Conversations`);
  return id;
}

/* ======================= flow builder ======================= */
function Flow({ id }: { id: string }) {
  const s = useStore(); const orig = s.db.automations.find(a => a.id === id);
  const [init] = useState(() => orig ? splitAfterBranches(structuredClone(orig.steps)) : []);
  const [a, setA] = useState<Automation | null>(() => orig ? { ...structuredClone(orig), steps: init } : null);
  const [edit, setEdit] = useState<string | 'trigger' | null>(null); const [adding, setAdding] = useState<{ list: string; index: number } | null>(null);
  const [dirty, setDirty] = useState(() => !!orig && JSON.stringify(init) !== JSON.stringify(orig.steps)); const [tab, setTab] = useState<'flow' | 'runs'>('flow'); const [enrol, setEnrol] = useState(false);
  if (!a) return <Empty icon={<LuWorkflow />} title="Automation not found" action={<a className="btn" href="#/automations">Back</a>} />;
  const ok = can('manage_pipelines');
  const upd = (p: Partial<Automation>) => { setA(x => x && ({ ...x, ...p })); setDirty(true); };
  // tree helpers: a "list" key is "root" or "<stepId>:yes|no"
  const getList = (key: string, steps = a.steps): Step[] => { if (key === 'root') return steps; const [sid, br] = key.split(':'); const f = find(steps, sid); return (f?.[br as 'yes' | 'no']) || []; };
  const find = (l: Step[], sid: string): Step | null => { for (const x of l) { if (x.id === sid) return x; const r = find(x.yes || [], sid) || find(x.no || [], sid); if (r) return r; } return null; };
  const mapTree = (l: Step[], f: (l: Step[], key: string) => Step[], key = 'root'): Step[] => f(l, key).map(x => ({ ...x, ...(x.yes ? { yes: mapTree(x.yes, f, x.id + ':yes') } : {}), ...(x.no ? { no: mapTree(x.no, f, x.id + ':no') } : {}) }));
  const insertAt = (key: string, index: number, st: Step) => upd({ steps: mapTree(a.steps, (l, k) => k !== key ? l : BRANCHING.includes(st.type) ? [...l.slice(0, index), { ...st, yes: [...(st.yes || []), ...l.slice(index)] }] : [...l.slice(0, index), st, ...l.slice(index)]) });
  const removeStep = (sid: string) => upd({ steps: mapTree(a.steps, l => l.filter(x => x.id !== sid)) });
  const moveStep = (key: string, i: number, dir: number) => upd({ steps: mapTree(a.steps, (l, k) => { if (k !== key) return l; const n = [...l]; const j = i + dir; if (j < 0 || j >= n.length || BRANCHING.includes(n[i].type) || BRANCHING.includes(n[j].type)) return l; [n[i], n[j]] = [n[j], n[i]]; return n; }) });
  const setStep = (sid: string, cfg: Record<string, any>) => upd({ steps: mapTree(a.steps, l => l.map(x => x.id === sid ? { ...x, config: { ...x.config, ...cfg } } : x)) });
  const save = async () => { await s.update('automations', a.id, { name: a.name, trigger: a.trigger, steps: a.steps, active: a.active, updated_at: now() }); setDirty(false); s.toast('Automation saved'); };
  const runs = s.db.automation_runs.filter(r => r.automation_id === a.id).sort((x, y) => y.created_at.localeCompare(x.created_at));
  const editing = edit && edit !== 'trigger' ? find(a.steps, edit) : null;

  const renderList = (key: string, list: Step[]): React.ReactNode => <div className="flow-list">
    <AddBtn onClick={() => ok && setAdding({ list: key, index: 0 })} disabled={!ok} />
    {list.map((st, i) => <React.Fragment key={st.id}>
      <div className={`flow-node ${st.type}`} onClick={() => ok && setEdit(st.id)}>
        <span className="fn-ic">{STEP_ICON[st.type]}</span>
        <div style={{ minWidth: 0 }}><b>{STEP_TYPES.find(x => x.type === st.type)?.label}</b><span>{describeStep(st)}</span></div>
        {ok && <div className="fn-tools" onClick={e => e.stopPropagation()}><button onClick={() => moveStep(key, i, -1)} aria-label="Up"><LuChevronUp /></button><button onClick={() => moveStep(key, i, 1)} aria-label="Down"><LuChevronDown /></button><button onClick={() => removeStep(st.id)} aria-label="Delete"><LuTrash2 /></button></div>}
      </div>
      {BRANCHING.includes(st.type) ? <div className="flow-branches">
        <div><span className="br yes">{st.type === 'wait_reply' ? 'Replied' : 'Yes'}</span>{renderList(st.id + ':yes', st.yes || [])}</div>
        <div><span className="br no">{st.type === 'wait_reply' ? 'No reply' : 'No'}</span>{renderList(st.id + ':no', st.no || [])}</div>
      </div> : <AddBtn onClick={() => ok && setAdding({ list: key, index: i + 1 })} disabled={!ok} />}
    </React.Fragment>)}
    {!BRANCHING.includes(list[list.length - 1]?.type) && <div className="flow-end">End</div>}
  </div>;

  return <>
    <div className="row wrap rise">
      <button className="btn ghost sm" onClick={() => go('/automations')}><LuArrowLeft />Automations</button>
      <input className="inline" style={{ font: '600 20px var(--f-head)', maxWidth: 460 }} value={a.name} disabled={!ok} onChange={e => upd({ name: e.target.value })} aria-label="Automation name" />
      <div className="row sp" style={{ gap: 8 }}>
        <label className="switch-lab"><label className="switch"><input type="checkbox" checked={a.active} disabled={!ok} onChange={e => upd({ active: e.target.checked })} /><i /></label>{a.active ? 'On' : 'Off'}</label>
        <button className="btn" onClick={() => setEnrol(true)}><LuPlay />Enrol a contact</button>
        {ok && <button className="btn primary" disabled={!dirty} onClick={save}><LuSave />{dirty ? 'Save' : 'Saved'}</button>}
      </div>
    </div>
    <div className="tabs"><button className={tab === 'flow' ? 'on' : ''} onClick={() => setTab('flow')}>Workflow</button><button className={tab === 'runs' ? 'on' : ''} onClick={() => setTab('runs')}>Enrolled contacts ({runs.length})</button></div>
    {tab === 'flow' ? <div className="flow rise">
      <div className="flow-node trigger" onClick={() => ok && setEdit('trigger')}><span className="fn-ic"><LuZap /></span><div><b>When: {TRIGGERS.find(t => t.type === a.trigger.type)?.label}</b><span>{describeTrigger(a.trigger)}</span></div></div>
      {renderList('root', a.steps)}
      {dirty && <p className="kbd-hint" style={{ textAlign: 'center' }}>You have unsaved changes.</p>}
    </div> : <Runs runs={runs} />}
    {adding && <Modal title="Add a step" onClose={() => setAdding(null)} wide>
      <div className="step-grid">{STEP_TYPES.map(t => <button key={t.type} className="step-pick" onClick={() => { const st: Step = { id: uid(), type: t.type, config: defaults(t.type), ...(BRANCHING.includes(t.type) ? { yes: [], no: [] } : {}) }; insertAt(adding.list, adding.index, st); setAdding(null); setEdit(st.id); }}>
        <span className="fn-ic">{STEP_ICON[t.type]}</span><div><b>{t.label}</b><span className="faint">{t.help || t.group}</span></div></button>)}</div>
    </Modal>}
    {edit === 'trigger' && <TriggerModal a={a} onClose={() => setEdit(null)} onSave={tr => { upd({ trigger: tr }); setEdit(null); }} />}
    {editing && <StepModal st={editing} onClose={() => setEdit(null)} onSave={cfg => { setStep(editing.id, cfg); setEdit(null); }} />}
    {enrol && <EnrolModal a={a} dirty={dirty} onClose={() => setEnrol(false)} onDone={() => { setEnrol(false); setTab('runs'); }} />}
  </>;
}

const AddBtn = ({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) => <div className="flow-add"><button onClick={onClick} disabled={disabled} aria-label="Add step"><LuPlus /></button></div>;

function defaults(type: string): Record<string, any> {
  switch (type) {
    case 'wait': return { amount: 1, unit: 'days' };
    case 'wait_reply': return { amount: 2, unit: 'hours', who: 'contact' };
    case 'if': return { cond: 'has_tag', tag: '' };
    case 'create_task': return { title: 'Follow up with {{contact.first_name}}', due_hours: 24, assignee: 'owner', priority: 'medium' };
    case 'notify': return { user: 'owner', text: 'Heads up about {{contact.full_name}}' };
    case 'assign_owner': return { user_id: 'round_robin' };
    default: return {};
  }
}
function describeTrigger(t: Automation['trigger']) {
  const s = store; const c = t.config || {};
  if (t.type === 'tag_added') return c.tag ? `Tag “${c.tag}”` : 'Any tag';
  if (t.type === 'stage_changed') { const st = s.db.stages.find(x => x.id === c.stage_id); return st ? `${s.db.pipelines.find(p => p.id === st.pipeline_id)?.name} → ${st.name}` : 'Any stage'; }
  if (t.type === 'opportunity_won') return c.pipeline_id ? `In ${s.db.pipelines.find(p => p.id === c.pipeline_id)?.name}` : 'Any pipeline';
  if (t.type === 'appointment_booked') return c.calendar_id ? `On ${s.db.calendars.find(k => k.id === c.calendar_id)?.name}` : 'Any calendar';
  if (t.type === 'contact_created') return c.source ? `Source: ${c.source}` : 'Any source';
  return TRIGGERS.find(x => x.type === t.type)?.help || '';
}
function describeStep(st: Step) {
  const s = store; const c = st.config || {}; const who = (u: string) => u === 'owner' ? "the contact's owner" : u === 'admins' ? 'all admins' : u === 'round_robin' ? 'the team in turn' : s.db.profiles.find(p => p.id === u)?.full_name || 'someone';
  switch (st.type) {
    case 'send_email': return s.db.email_templates.find(t => t.id === c.template_id)?.name || 'Choose a template';
    case 'wait': return `${c.amount} ${c.unit}`;
    case 'wait_reply': return `Up to ${c.amount} ${c.unit} for ${c.who === 'team' ? 'the team to reply' : 'the contact to reply'}`;
    case 'if': return describeCondition(c);
    case 'add_tag': case 'remove_tag': return c.tag ? `“${c.tag}”` : 'Choose a tag';
    case 'notify': return `${who(c.user)}: “${c.text}”`;
    case 'create_task': return `“${c.title}” for ${who(c.assignee)}, due in ${c.due_hours}h`;
    case 'assign_owner': return who(c.user_id);
    case 'move_opp': return s.db.stages.find(x => x.id === c.stage_id) ? `${s.db.pipelines.find(p => p.id === c.pipeline_id)?.name} → ${s.db.stages.find(x => x.id === c.stage_id)?.name}` : 'Choose a stage';
    case 'update_field': return c.key ? `${c.key} = “${c.value || ''}”` : 'Choose a field';
    default: return '';
  }
}

function PipeStage({ pid, sid, onChange, any }: { pid?: string; sid?: string; onChange: (pid: string, sid: string) => void; any?: string }) {
  const s = useStore(); const pipes = [...s.db.pipelines].sort((a, b) => a.position - b.position); const stages = s.db.stages.filter(x => x.pipeline_id === pid).sort((a, b) => a.position - b.position);
  return <div className="grid2">
    <label className="field"><span>Pipeline</span><select className="select" value={pid || ''} onChange={e => onChange(e.target.value, any ? '' : s.db.stages.filter(x => x.pipeline_id === e.target.value).sort((a, b) => a.position - b.position)[0]?.id || '')}>{any && <option value="">{any}</option>}{pipes.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    <label className="field"><span>Stage</span><select className="select" value={sid || ''} onChange={e => onChange(pid || '', e.target.value)}>{any && <option value="">Any stage</option>}{stages.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
  </div>;
}

function TriggerModal({ a, onClose, onSave }: { a: Automation; onClose: () => void; onSave: (t: Automation['trigger']) => void }) {
  const s = useStore(); const [t, setT] = useState(structuredClone(a.trigger)); const c = t.config || {};
  const setC = (p: Record<string, any>) => setT({ ...t, config: { ...c, ...p } });
  return <Modal title="When should this run?" onClose={onClose} wide footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={() => onSave(t)}>Done</button></>}>
    <div className="step-grid">{TRIGGERS.map(x => <button key={x.type} className={`step-pick${t.type === x.type ? ' on' : ''}`} onClick={() => setT({ type: x.type, config: {} })}><span className="fn-ic"><LuZap /></span><div><b>{x.label}</b><span className="faint">{x.help}</span></div></button>)}</div>
    {t.type === 'tag_added' && <label className="field"><span>Tag</span><input className="input" value={c.tag || ''} onChange={e => setC({ tag: e.target.value.toLowerCase() })} placeholder="e.g. hot" /></label>}
    {t.type === 'stage_changed' && <PipeStage pid={(c.stage_id && s.db.stages.find(x => x.id === c.stage_id)?.pipeline_id) || c.pipeline_id} sid={c.stage_id} any="Any pipeline" onChange={(pid, sid) => setC({ pipeline_id: pid, stage_id: sid })} />}
    {t.type === 'opportunity_won' && <label className="field"><span>Pipeline</span><select className="select" value={c.pipeline_id || ''} onChange={e => setC({ pipeline_id: e.target.value })}><option value="">Any pipeline</option>{s.db.pipelines.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
    {t.type === 'appointment_booked' && <label className="field"><span>Calendar</span><select className="select" value={c.calendar_id || ''} onChange={e => setC({ calendar_id: e.target.value })}><option value="">Any calendar</option>{s.db.calendars.map(k => <option key={k.id} value={k.id}>{k.name}</option>)}</select></label>}
    {t.type === 'contact_created' && <label className="field"><span>Only from source</span><input className="input" value={c.source || ''} onChange={e => setC({ source: e.target.value })} placeholder="Leave blank for any" /></label>}
  </Modal>;
}

function StepModal({ st, onClose, onSave }: { st: Step; onClose: () => void; onSave: (c: Record<string, any>) => void }) {
  const s = useStore(); const [c, setC] = useState<Record<string, any>>({ ...st.config }); const set = (p: Record<string, any>) => setC(x => ({ ...x, ...p }));
  const meta = STEP_TYPES.find(x => x.type === st.type)!;
  const Who = ({ k, extra }: { k: string; extra?: boolean }) => <select className="select" value={c[k] || 'owner'} onChange={e => set({ [k]: e.target.value })}><option value="owner">The contact's owner</option>{extra && <option value="admins">All admins</option>}{st.type === 'assign_owner' && <option value="round_robin">Rotate through the team</option>}{s.db.profiles.filter(p => p.active).map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select>;
  const Dur = () => <div className="row"><input className="input" type="number" min="1" style={{ width: 110 }} value={c.amount} onChange={e => set({ amount: +e.target.value || 1 })} /><select className="select" value={c.unit} onChange={e => set({ unit: e.target.value })}>{['minutes', 'hours', 'days'].map(u => <option key={u}>{u}</option>)}</select></div>;
  return <Modal title={meta.label} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={() => onSave(c)}>Done</button></>}>
    {meta.help && <p className="muted" style={{ margin: 0 }}>{meta.help}</p>}
    {st.type === 'send_email' && <><label className="field"><span>Template</span><select className="select" value={c.template_id || ''} onChange={e => set({ template_id: e.target.value })}><option value="">Choose…</option>{s.db.email_templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
      {c.template_id && <a className="btn sm" style={{ justifySelf: 'start' }} href={`#/emails/${c.template_id}`}>Open template</a>}
      <p className="faint" style={{ fontSize: 12.5, margin: 0 }}>Skipped automatically for contacts marked Do not contact or without an email.</p></>}
    {st.type === 'wait' && <div className="field"><span>Wait for</span><Dur /></div>}
    {st.type === 'wait_reply' && <><label className="field"><span>Wait for a reply from</span><select className="select" value={c.who} onChange={e => set({ who: e.target.value })}><option value="contact">The contact (they reply to us)</option><option value="team">Our team (we reply to them)</option></select></label><div className="field"><span>Give up after</span><Dur /></div>
      <p className="faint" style={{ fontSize: 12.5, margin: 0 }}>The workflow continues down the {c.who === 'team' ? '“Replied” path as soon as someone on the team replies, or the “No reply” path when time runs out. Use “No reply” to alert someone.' : '“Replied” path as soon as they reply, or the “No reply” path when time runs out.'}</p></>}
    {st.type === 'if' && <><label className="field"><span>Condition</span><select className="select" value={c.cond} onChange={e => set({ cond: e.target.value })}>{CONDITIONS.map(x => <option key={x.k} value={x.k}>{x.label}</option>)}</select></label>
      {c.cond === 'has_tag' && <label className="field"><span>Tag</span><input className="input" value={c.tag || ''} onChange={e => set({ tag: e.target.value.toLowerCase() })} /></label>}
      {c.cond === 'stage_is' && <PipeStage pid={c.pipeline_id || s.db.stages.find(x => x.id === c.stage_id)?.pipeline_id} sid={c.stage_id} onChange={(pid, sid) => set({ pipeline_id: pid, stage_id: sid })} />}
      {c.cond === 'field_equals' && <div className="grid2"><label className="field"><span>Field</span><FieldPick value={c.key} onChange={k => set({ key: k })} /></label><label className="field"><span>Equals</span><input className="input" value={c.value || ''} onChange={e => set({ value: e.target.value })} /></label></div>}</>}
    {(st.type === 'add_tag' || st.type === 'remove_tag') && <label className="field"><span>Tag</span><input className="input" value={c.tag || ''} onChange={e => set({ tag: e.target.value.toLowerCase() })} placeholder="e.g. engaged" /></label>}
    {st.type === 'notify' && <><label className="field"><span>Alert</span><Who k="user" extra /></label><label className="field"><span>Message</span><textarea className="textarea" value={c.text || ''} onChange={e => set({ text: e.target.value })} /></label><p className="faint" style={{ fontSize: 12.5, margin: 0 }}>Shows on their bell straight away. Fields like {'{{contact.full_name}}'} work here.</p></>}
    {st.type === 'create_task' && <><label className="field"><span>Task</span><input className="input" value={c.title || ''} onChange={e => set({ title: e.target.value })} /></label>
      <div className="grid3"><label className="field"><span>For</span><Who k="assignee" /></label><label className="field"><span>Due in (hours)</span><input className="input" type="number" min="0" step="0.5" value={c.due_hours} onChange={e => set({ due_hours: +e.target.value })} /></label>
        <label className="field"><span>Priority</span><select className="select" value={c.priority} onChange={e => set({ priority: e.target.value })}>{['low', 'medium', 'high', 'urgent'].map(p => <option key={p}>{p}</option>)}</select></label></div></>}
    {st.type === 'assign_owner' && <label className="field"><span>Assign to</span><Who k="user_id" /></label>}
    {st.type === 'move_opp' && <><PipeStage pid={c.pipeline_id} sid={c.stage_id} onChange={(pid, sid) => set({ pipeline_id: pid, stage_id: sid })} /><p className="faint" style={{ fontSize: 12.5, margin: 0 }}>Moves the contact's latest open opportunity, or opens a new one there if they have none.</p></>}
    {st.type === 'update_field' && <div className="grid2"><label className="field"><span>Field</span><FieldPick value={c.key} onChange={k => set({ key: k })} /></label><label className="field"><span>New value</span><input className="input" value={c.value || ''} onChange={e => set({ value: e.target.value })} /></label></div>}
  </Modal>;
}
function FieldPick({ value, onChange }: { value: string; onChange: (k: string) => void }) {
  const s = useStore();
  return <select className="select" value={value || ''} onChange={e => onChange(e.target.value)}><option value="">Choose…</option>{[['first_name', 'First name'], ['last_name', 'Last name'], ['company', 'Company'], ['service', 'Service'], ['source', 'Source']].map(([k, l]) => <option key={k} value={k}>{l}</option>)}{s.db.field_defs.map(f => <option key={f.id} value={f.key}>{f.label}</option>)}</select>;
}

function EnrolModal({ a, dirty, onClose, onDone }: { a: Automation; dirty: boolean; onClose: () => void; onDone: () => void }) {
  const s = useStore(); const [q, setQ] = useState('');
  const list = s.db.contacts.filter(c => !q || `${fullName(c)} ${c.email} ${c.company}`.toLowerCase().includes(q.toLowerCase())).slice(0, 8);
  const enrol = async (cid: string) => {
    if (dirty) await s.update('automations', a.id, { name: a.name, trigger: a.trigger, steps: a.steps, updated_at: now() });
    fire('manual', { contact_id: cid, automation_id: a.id }); s.toast('Contact enrolled'); onDone();
  };
  return <Modal title="Enrol a contact" onClose={onClose}>
    <p className="muted" style={{ margin: 0 }}>Runs this workflow for one contact now, whatever its trigger. Useful for testing.{dirty ? ' Your unsaved changes will be saved first.' : ''}</p>
    <input className="input" placeholder="Search contacts…" value={q} onChange={e => setQ(e.target.value)} autoFocus />
    <div className="list">{list.map(c => <div key={c.id}><b style={{ fontSize: 13.5 }}>{fullName(c)}</b><span className="muted" style={{ fontSize: 12 }}>{c.email}</span><button className="btn sm sp" onClick={() => enrol(c.id)}><LuPlay />Enrol</button></div>)}</div>
  </Modal>;
}

function Runs({ runs }: { runs: AutomationRun[] }) {
  const s = useStore(); const [open, setOpen] = useState<string | null>(runs[0]?.id || null);
  if (!runs.length) return <Empty icon={<LuPlay />} title="Nobody enrolled yet" text={s.mode === 'demo' ? 'Turn it on and trigger it (e.g. Simulate a website lead), or enrol a contact yourself.' : 'Contacts appear here when the trigger fires.'} />;
  const badge: Record<string, string> = { running: 'info', waiting: 'warn', done: 'good', failed: 'bad', stopped: '' };
  return <div className="stack rise">{runs.slice(0, 100).map(r => { const c = s.db.contacts.find(x => x.id === r.contact_id); return <div key={r.id} className="card" style={{ padding: 14 }}>
    <div className="row" style={{ cursor: 'pointer' }} onClick={() => setOpen(open === r.id ? null : r.id)}>
      <b style={{ fontFamily: 'var(--f-head)' }}>{c ? fullName(c) : 'Deleted contact'}</b><span className={`badge ${badge[r.status]}`}>{r.status}{r.status === 'waiting' && r.wake_at ? ` · until ${new Date(r.wake_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : ''}</span>
      <span className="faint sp" style={{ fontSize: 12 }}>started {when(r.created_at)}</span>
    </div>
    {open === r.id && <div className="stack" style={{ marginTop: 12, gap: 6 }}>
      {r.log.map((l, i) => <div key={i} className="row" style={{ fontSize: 13, gap: 10 }}><span className="dot" style={{ background: l.kind === 'err' ? 'var(--bad)' : l.kind === 'wait' ? 'var(--warn)' : l.kind === 'branch' ? 'var(--info)' : 'var(--good)' }} />{l.text}<span className="faint sp" style={{ fontSize: 11.5, whiteSpace: 'nowrap' }}>{new Date(l.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span></div>)}
      {(r.status === 'waiting' || r.status === 'running') && <div className="row">
        {r.status === 'waiting' && <button className="btn sm" onClick={() => tick(r.id)}><LuSkipForward />Skip the wait (test)</button>}
        <button className="btn sm danger" onClick={() => s.update('automation_runs', r.id, { status: 'stopped', log: [...r.log, { at: now(), text: `Stopped by ${s.me?.full_name}`, kind: 'err' }] })}><LuCircleStop />Stop</button>
        {c && <a className="btn sm ghost sp" href={`#/contacts/${c.id}`}>Open contact</a>}
      </div>}
    </div>}
  </div>; })}</div>;
}
