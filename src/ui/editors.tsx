import React, { useState } from 'react';
import { LuTrash2, LuTrophy, LuCircleX, LuArrowRightLeft, LuCalendar, LuUser, LuRepeat, LuPlus, LuX, LuExternalLink, LuRotateCcw, LuListChecks } from 'react-icons/lu';
import { store, useStore, uid, now, can } from '../data/store';
import { Opportunity, Task, SERVICES, Priority, Recurrence } from '../data/types';
import { Modal, Drawer, PeopleSelect, PersonAvatar, money, fullName, when, dateStr, toLocalInput, fromLocalInput, useConfirm, profileName } from './kit';

/* ---------- moving opportunities (used by the board and the drawer) ---------- */
export async function moveOpp(o: Opportunity, pipeline_id: string, stage_id: string, position?: number) {
  const s = store;
  const from = s.db.stages.find(x => x.id === o.stage_id); const to = s.db.stages.find(x => x.id === stage_id);
  const changed = o.stage_id !== stage_id;
  const pos = position ?? Math.max(-1, ...s.db.opportunities.filter(x => x.stage_id === stage_id).map(x => x.position)) + 1;
  await s.update('opportunities', o.id, { pipeline_id, stage_id, position: pos, updated_at: now(), ...(changed ? { stage_changed_at: now() } : {}) });
  if (changed) {
    const crossed = o.pipeline_id !== pipeline_id;
    const pName = s.db.pipelines.find(p => p.id === pipeline_id)?.name;
    s.log('stage_changed', crossed ? `Moved to ${pName} → ${to?.name}` : `Moved from ${from?.name} to ${to?.name}`, { contact_id: o.contact_id, opportunity_id: o.id });
  }
}
export async function setStatus(o: Opportunity, status: Opportunity['status']) {
  await store.update('opportunities', o.id, { status, updated_at: now(), close_date: status === 'open' ? o.close_date : now() });
  store.log(status === 'won' ? 'won' : status === 'lost' ? 'lost' : 'reopened', status === 'won' ? `Won · ${money(o.value)}` : status === 'lost' ? 'Marked as lost' : 'Reopened', { contact_id: o.contact_id, opportunity_id: o.id });
}

/* ---------- new opportunity ---------- */
export function NewOppModal({ onClose, contactId, pipelineId, stageId }: { onClose: () => void; contactId?: string; pipelineId?: string | null; stageId?: string }) {
  const s = useStore();
  const pipes = [...s.db.pipelines].sort((a, b) => a.position - b.position);
  const [pid, setPid] = useState(pipelineId || s.settings.intake_pipeline_id || pipes[0]?.id || '');
  const stages = s.db.stages.filter(x => x.pipeline_id === pid).sort((a, b) => a.position - b.position);
  const [sid, setSid] = useState(stageId || '');
  const [cid, setCid] = useState(contactId || ''); const [q, setQ] = useState('');
  const c0 = s.db.contacts.find(c => c.id === (contactId || cid));
  const [title, setTitle] = useState(c0 ? `${c0.company || fullName(c0)}${c0.service ? ' · ' + c0.service : ''}` : '');
  const [value, setValue] = useState(''); const [service, setService] = useState(c0?.service || '');
  const [owner, setOwner] = useState<string | null>(c0?.owner_id || s.me?.id || null); const [close, setClose] = useState('');
  const [err, setErr] = useState('');
  const matches = q.trim() ? s.db.contacts.filter(c => `${fullName(c)} ${c.company} ${c.email}`.toLowerCase().includes(q.toLowerCase())).slice(0, 6) : [];
  const chosen = s.db.contacts.find(c => c.id === cid);
  const save = async () => {
    const stage = stages.find(x => x.id === (sid || stages[0]?.id));
    if (!title.trim()) return setErr('Give the opportunity a name.');
    if (!stage) return setErr('This pipeline has no stages yet. Add one in the pipeline settings.');
    const id = uid();
    await s.insert('opportunities', { id, title: title.trim(), contact_id: cid || null, pipeline_id: pid, stage_id: stage.id, value: +value || 0, status: 'open', owner_id: owner, service, close_date: close ? new Date(close).toISOString() : null, position: -1, created_at: now(), updated_at: now(), stage_changed_at: now() });
    s.log('opportunity_created', `Opportunity opened in ${stage.name}`, { contact_id: cid || null, opportunity_id: id });
    s.toast('Opportunity created'); onClose();
  };
  return <Modal title="New opportunity" onClose={onClose} wide footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={save}>Create</button></>}>
    {!contactId && <div className="field"><span>Contact</span>
      {chosen ? <div className="row card" style={{ padding: 10 }}><b>{fullName(chosen)}</b><span className="muted">{chosen.company}</span><button className="btn ghost sm sp" onClick={() => setCid('')}>Change</button></div> :
        <><input className="input" placeholder="Search contacts…" value={q} onChange={e => setQ(e.target.value)} />
          {matches.length > 0 && <div className="pop" style={{ position: 'static' }}>{matches.map(c => <button key={c.id} onClick={() => { setCid(c.id); setQ(''); if (!title) setTitle(`${c.company || fullName(c)}${c.service ? ' · ' + c.service : ''}`); if (c.service) setService(c.service); }}><b>{fullName(c)}</b><span className="muted">{c.company}</span></button>)}</div>}</>}
    </div>}
    <label className="field"><span>Opportunity name</span><input className="input" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Northgate Roofing · Website" /></label>
    <div className="grid2">
      <label className="field"><span>Pipeline</span><select className="select" value={pid} onChange={e => { setPid(e.target.value); setSid(''); }}>{pipes.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label className="field"><span>Stage</span><select className="select" value={sid || stages[0]?.id || ''} onChange={e => setSid(e.target.value)}>{stages.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
      <label className="field"><span>Value ({s.settings.currency})</span><input className="input" type="number" min="0" value={value} onChange={e => setValue(e.target.value)} placeholder="0" /></label>
      <label className="field"><span>Service</span><select className="select" value={service} onChange={e => setService(e.target.value)}><option value="">—</option>{SERVICES.map(x => <option key={x}>{x}</option>)}</select></label>
      <label className="field"><span>Owner</span><PeopleSelect value={owner} onChange={setOwner} /></label>
      <label className="field"><span>Expected close</span><input className="input" type="date" value={close} onChange={e => setClose(e.target.value)} /></label>
    </div>
    {err && <div className="err">{err}</div>}
  </Modal>;
}

/* ---------- opportunity drawer ---------- */
export function OppDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const s = useStore(); const confirm = useConfirm();
  const o = s.db.opportunities.find(x => x.id === id);
  const [moving, setMoving] = useState(false); const [newTask, setNewTask] = useState(false); const [openTask, setOpenTask] = useState<string | null>(null);
  if (!o) return null;
  const upd = (p: Partial<Opportunity>) => s.updateSoon('opportunities', o.id, { ...p, updated_at: now() });
  const c = s.db.contacts.find(x => x.id === o.contact_id);
  const stages = s.db.stages.filter(x => x.pipeline_id === o.pipeline_id).sort((a, b) => a.position - b.position);
  const hist = s.db.activities.filter(a => a.opportunity_id === o.id).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const tasks = s.db.tasks.filter(t => t.opportunity_id === o.id);
  const del = async () => { if (await confirm({ title: 'Delete this opportunity?', text: `“${o.title}” will be removed from the pipeline. The contact stays.`, ok: 'Delete', danger: true })) { await s.remove('opportunities', o.id); s.toast('Opportunity deleted'); onClose(); } };
  return <Drawer title={o.title} onClose={onClose}
    head={o.status !== 'open' && <span className={`badge ${o.status === 'won' ? 'good' : 'bad'}`}>{o.status}</span>}
    footer={<>
      {o.status === 'open' ? <><button className="btn" style={{ color: 'var(--good)' }} onClick={() => setStatus(o, 'won')}><LuTrophy />Won</button><button className="btn" style={{ color: 'var(--bad)' }} onClick={() => setStatus(o, 'lost')}><LuCircleX />Lost</button></>
        : <button className="btn" onClick={() => setStatus(o, 'open')}><LuRotateCcw />Reopen</button>}
      <button className="btn primary sp" onClick={() => setMoving(true)}><LuArrowRightLeft />Move to pipeline</button>
      {can('delete') && <button className="btn danger icon" onClick={del} aria-label="Delete"><LuTrash2 /></button>}
    </>}>
    {o.status === 'won' && <div className="card" style={{ background: 'var(--good-soft)', borderColor: 'rgba(79,195,138,.3)', padding: 14 }}>
      <b style={{ fontFamily: 'var(--f-head)' }}>Won. Ready for delivery?</b><p className="muted" style={{ margin: '4px 0 10px', fontSize: 13 }}>Move it into a delivery pipeline so it doesn't sit idle.</p>
      <button className="btn sm primary" onClick={() => setMoving(true)}><LuArrowRightLeft />Move to delivery</button></div>}
    <label className="field"><span>Name</span><input className="input" value={o.title} onChange={e => upd({ title: e.target.value })} /></label>
    <div className="field"><span>Stage · {s.db.pipelines.find(p => p.id === o.pipeline_id)?.name}</span>
      <div className="row wrap" style={{ gap: 6 }}>{stages.map(st => <button key={st.id} className={`btn sm${st.id === o.stage_id ? ' primary' : ''}`} onClick={() => moveOpp(o, o.pipeline_id, st.id)}><span className="dot" style={{ background: st.id === o.stage_id ? '#140f0a' : st.color }} />{st.name}</button>)}</div>
    </div>
    <div className="grid2">
      <label className="field"><span>Value ({s.settings.currency})</span><input className="input" type="number" min="0" value={o.value} onChange={e => upd({ value: +e.target.value || 0 })} /></label>
      <label className="field"><span>Service</span><select className="select" value={o.service} onChange={e => upd({ service: e.target.value })}><option value="">—</option>{SERVICES.map(x => <option key={x}>{x}</option>)}</select></label>
      <label className="field"><span>Owner</span><PeopleSelect value={o.owner_id} onChange={v => upd({ owner_id: v })} /></label>
      <label className="field"><span>Expected close</span><input className="input" type="date" value={o.close_date?.slice(0, 10) || ''} onChange={e => upd({ close_date: e.target.value ? new Date(e.target.value).toISOString() : null })} /></label>
    </div>
    <div className="field"><span>Contact</span>{c ? <a className="row card" style={{ padding: 12 }} href={`#/contacts/${c.id}`}><b style={{ fontFamily: 'var(--f-head)' }}>{fullName(c)}</b><span className="muted">{c.company}</span><LuExternalLink className="sp" style={{ width: 15 }} /></a> : <span className="muted">No contact linked</span>}</div>
    <div className="field"><span>Tasks</span>
      {tasks.map(t => <TaskRow key={t.id} t={t} onOpen={() => setOpenTask(t.id)} />)}
      <div><button className="btn sm" onClick={() => setNewTask(true)}><LuPlus />Add task</button></div>
    </div>
    <div className="field"><span>History</span>
      <div className="list">{hist.length ? hist.map(h => <div key={h.id}><span className="dot" style={{ background: 'var(--accent)' }} /><span style={{ fontSize: 13 }}>{h.summary}</span><span className="faint sp" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{when(h.created_at)}</span></div>) : <span className="muted">No history yet.</span>}</div>
      <span className="faint" style={{ fontSize: 12 }}>Created {dateStr(o.created_at)} · In this stage since {when(o.stage_changed_at)}</span>
    </div>
    {moving && <MoveModal o={o} onClose={() => setMoving(false)} />}
    {newTask && <TaskModal preset={{ opportunity_id: o.id, contact_id: o.contact_id }} onClose={() => setNewTask(false)} />}
    {openTask && <TaskModal id={openTask} onClose={() => setOpenTask(null)} />}
  </Drawer>;
}

function MoveModal({ o, onClose }: { o: Opportunity; onClose: () => void }) {
  const s = useStore();
  const pipes = [...s.db.pipelines].sort((a, b) => a.position - b.position);
  const [pid, setPid] = useState(pipes.find(p => p.id !== o.pipeline_id)?.id || o.pipeline_id);
  const stages = s.db.stages.filter(x => x.pipeline_id === pid).sort((a, b) => a.position - b.position);
  const [sid, setSid] = useState(''); const [reopen, setReopen] = useState(o.status !== 'open');
  const go = async () => {
    const st = sid || stages[0]?.id; if (!st) return;
    await moveOpp(o, pid, st);
    if (reopen && o.status !== 'open') await s.update('opportunities', o.id, { status: 'open' });
    s.toast(`Moved to ${pipes.find(p => p.id === pid)?.name}`); onClose();
  };
  return <Modal title="Move to another pipeline" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={go} disabled={!stages.length}>Move</button></>}>
    <p className="muted" style={{ margin: 0 }}>The opportunity keeps its contact, value, tasks and history.</p>
    <label className="field"><span>Pipeline</span><select className="select" value={pid} onChange={e => { setPid(e.target.value); setSid(''); }}>{pipes.map(p => <option key={p.id} value={p.id}>{p.name}{p.id === o.pipeline_id ? ' (current)' : ''}</option>)}</select></label>
    <label className="field"><span>Stage</span><select className="select" value={sid || stages[0]?.id || ''} onChange={e => setSid(e.target.value)}>{stages.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
    {o.status !== 'open' && <label className="row" style={{ cursor: 'pointer' }}><input type="checkbox" className="chk" checked={reopen} onChange={e => setReopen(e.target.checked)} />Set status back to open (it's {o.status} now)</label>}
  </Modal>;
}

/* ---------- tasks ---------- */
export const PRIOS: Priority[] = ['low', 'medium', 'high', 'urgent'];
export function nextDue(iso: string, r: Recurrence) {
  const d = new Date(iso);
  if (r === 'daily') d.setDate(d.getDate() + 1); if (r === 'weekly') d.setDate(d.getDate() + 7); if (r === 'monthly') d.setMonth(d.getMonth() + 1);
  return d.toISOString();
}
export async function toggleDone(t: Task) {
  const s = store; const done = t.status !== 'done';
  await s.update('tasks', t.id, { status: done ? 'done' : 'todo', completed_at: done ? now() : null });
  if (done) {
    s.log('task_done', `Task completed: ${t.title}`, { contact_id: t.contact_id, opportunity_id: t.opportunity_id });
    if (t.recurrence !== 'none' && t.due_at) {
      await s.insert('tasks', { ...t, id: uid(), status: 'todo', completed_at: null, due_at: nextDue(t.due_at, t.recurrence), checklist: t.checklist.map(c => ({ ...c, done: false })), created_at: now() });
      s.toast('Done. Next one scheduled');
    } else s.toast('Task completed');
  }
}
export function TaskRow({ t, onOpen }: { t: Task; onOpen: () => void }) {
  const s = useStore();
  const c = s.db.contacts.find(x => x.id === t.contact_id);
  const late = t.status !== 'done' && t.due_at && new Date(t.due_at) < new Date();
  const ck = t.checklist.length ? `${t.checklist.filter(x => x.done).length}/${t.checklist.length}` : '';
  return <div className={`task${t.status === 'done' ? ' done' : ''}`} onClick={onOpen}>
    <input type="checkbox" className="chk round" checked={t.status === 'done'} onClick={e => e.stopPropagation()} onChange={() => toggleDone(t)} aria-label="Mark done" />
    <div style={{ minWidth: 0 }}>
      <b>{t.title}</b>
      <div className="meta">
        <span><i className={`prio ${t.priority}`} />{t.priority}</span>
        {t.due_at && <span className={late ? 'overdue' : ''}><LuCalendar />{late ? 'Overdue · ' : ''}{dateStr(t.due_at, true)}</span>}
        {c && <span><LuUser />{fullName(c)}</span>}
        {ck && <span><LuListChecks />{ck}</span>}
        {t.recurrence !== 'none' && <span><LuRepeat />{t.recurrence}</span>}
        {t.status === 'in_progress' && <span className="badge info" style={{ height: 20 }}>In progress</span>}
      </div>
    </div>
    <PersonAvatar id={t.assignee_id} />
  </div>;
}

export function TaskModal({ id, preset, onClose }: { id?: string; preset?: Partial<Task>; onClose: () => void }) {
  const s = useStore(); const confirm = useConfirm();
  const existing = id ? s.db.tasks.find(t => t.id === id) : undefined;
  const [t, setT] = useState<Task>(existing ? { ...existing } : {
    id: uid(), title: '', description: '', due_at: (() => { const d = new Date(Date.now() + 864e5); d.setHours(10, 0, 0, 0); return d.toISOString(); })(),
    priority: 'medium', status: 'todo', assignee_id: s.me?.id || null, contact_id: null, opportunity_id: null, recurrence: 'none', checklist: [], created_by: s.me?.id || null, created_at: now(), completed_at: null, ...preset,
  });
  const [item, setItem] = useState(''); const [err, setErr] = useState(''); const [cq, setCq] = useState('');
  const set = (p: Partial<Task>) => setT(x => ({ ...x, ...p }));
  if (id && !existing) return null;
  const save = async () => {
    if (!t.title.trim()) return setErr('Give the task a title.');
    const row = { ...t, title: t.title.trim() };
    if (existing) {
      const { id: _, ...patch } = row; await s.update('tasks', t.id, patch);
      if (existing.assignee_id !== t.assignee_id) s.log('task_assigned', `Task “${row.title}” assigned to ${profileName(t.assignee_id)}`, { contact_id: t.contact_id, opportunity_id: t.opportunity_id });
    } else { await s.insert('tasks', row); s.log('task_created', `Task created: ${row.title}`, { contact_id: t.contact_id, opportunity_id: t.opportunity_id }); }
    s.toast(existing ? 'Task saved' : 'Task created'); onClose();
  };
  const del = async () => { if (await confirm({ title: 'Delete this task?', text: `“${t.title}” will be removed.`, ok: 'Delete', danger: true })) { await s.remove('tasks', t.id); s.toast('Task deleted'); onClose(); } };
  const c = s.db.contacts.find(x => x.id === t.contact_id);
  const contactMatches = cq.trim() ? s.db.contacts.filter(x => `${fullName(x)} ${x.company}`.toLowerCase().includes(cq.toLowerCase())).slice(0, 5) : [];
  const opps = s.db.opportunities.filter(o => !t.contact_id || o.contact_id === t.contact_id);
  const pct = t.checklist.length ? Math.round(t.checklist.filter(x => x.done).length / t.checklist.length * 100) : 0;
  return <Modal title={existing ? 'Edit task' : 'New task'} onClose={onClose} wide footer={<>
    {existing && (can('delete') || existing.created_by === s.me?.id) && <button className="btn danger" style={{ marginRight: 'auto' }} onClick={del}><LuTrash2 />Delete</button>}
    <button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={save}>{existing ? 'Save' : 'Create task'}</button></>}>
    <label className="field"><span>Title</span><input className="input" autoFocus value={t.title} onChange={e => set({ title: e.target.value })} placeholder="e.g. Send proposal to Northgate Roofing" /></label>
    <label className="field"><span>Description</span><textarea className="textarea" value={t.description} onChange={e => set({ description: e.target.value })} /></label>
    <div className="grid3">
      <label className="field"><span>Due</span><input className="input" type="datetime-local" value={toLocalInput(t.due_at)} onChange={e => set({ due_at: fromLocalInput(e.target.value) })} /></label>
      <label className="field"><span>Assignee</span><PeopleSelect value={t.assignee_id} onChange={v => set({ assignee_id: v })} /></label>
      <label className="field"><span>Priority</span><select className="select" value={t.priority} onChange={e => set({ priority: e.target.value as Priority })}>{PRIOS.map(p => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}</select></label>
      <label className="field"><span>Status</span><select className="select" value={t.status} onChange={e => set({ status: e.target.value as Task['status'], completed_at: e.target.value === 'done' ? now() : null })}><option value="todo">To do</option><option value="in_progress">In progress</option><option value="done">Done</option></select></label>
      <label className="field"><span>Repeat</span><select className="select" value={t.recurrence} onChange={e => set({ recurrence: e.target.value as Recurrence })}><option value="none">Doesn't repeat</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label>
      <div className="field"><span>Contact</span>{c ? <div className="row" style={{ height: 40 }}><b style={{ fontSize: 13 }}>{fullName(c)}</b><button className="btn ghost sm icon" onClick={() => set({ contact_id: null, opportunity_id: null })} aria-label="Unlink contact"><LuX /></button></div> :
        <div style={{ position: 'relative' }}><input className="input" placeholder="Link a contact…" value={cq} onChange={e => setCq(e.target.value)} />{contactMatches.length > 0 && <div className="pop" style={{ top: 44, left: 0, right: 0 }}>{contactMatches.map(x => <button key={x.id} onClick={() => { set({ contact_id: x.id }); setCq(''); }}>{fullName(x)} <span className="muted">{x.company}</span></button>)}</div>}</div>}</div>
    </div>
    {opps.length > 0 && <label className="field"><span>Opportunity</span><select className="select" value={t.opportunity_id || ''} onChange={e => set({ opportunity_id: e.target.value || null })}><option value="">None</option>{opps.map(o => <option key={o.id} value={o.id}>{o.title}</option>)}</select></label>}
    <div className="field"><span>Checklist {t.checklist.length > 0 && `· ${pct}%`}</span>
      {t.checklist.length > 0 && <div className="progress"><i style={{ width: pct + '%' }} /></div>}
      <div className="checklist">{t.checklist.map(ci => <div className="ci-row" key={ci.id}>
        <input type="checkbox" className="chk" checked={ci.done} onChange={() => set({ checklist: t.checklist.map(x => x.id === ci.id ? { ...x, done: !x.done } : x) })} />
        <input className="inline" value={ci.text} onChange={e => set({ checklist: t.checklist.map(x => x.id === ci.id ? { ...x, text: e.target.value } : x) })} style={{ textDecoration: ci.done ? 'line-through' : 'none' }} />
        <button className="btn ghost sm icon" onClick={() => set({ checklist: t.checklist.filter(x => x.id !== ci.id) })} aria-label="Remove item"><LuX /></button></div>)}</div>
      <div className="row"><input className="input" value={item} placeholder="Add a checklist item…" onChange={e => setItem(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && item.trim()) { set({ checklist: [...t.checklist, { id: uid(), text: item.trim(), done: false }] }); setItem(''); } }} />
        <button className="btn" disabled={!item.trim()} onClick={() => { set({ checklist: [...t.checklist, { id: uid(), text: item.trim(), done: false }] }); setItem(''); }}><LuPlus /></button></div>
    </div>
    {err && <div className="err">{err}</div>}
  </Modal>;
}
