import React, { useMemo, useState } from 'react';
import { LuPlus, LuList, LuKanban, LuCalendarDays, LuSquareCheckBig, LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import { useStore } from '../data/store';
import { Task, TaskStatus } from '../data/types';
import { PeopleSelect, Empty } from '../ui/kit';
import { go } from '../ui/route';
import { TaskModal, TaskRow, PRIOS } from '../ui/editors';

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

export function Tasks({ openId }: { openId: string | null }) {
  const s = useStore();
  const [view, setView] = useState<'list' | 'board' | 'calendar'>('list');
  const [who, setWho] = useState<'me' | 'all' | string>('me');
  const [prio, setPrio] = useState(''); const [q, setQ] = useState(''); const [showDone, setShowDone] = useState(false);
  const [creating, setCreating] = useState<Partial<Task> | null>(null);
  const tasks = useMemo(() => s.db.tasks.filter(t =>
    (who === 'all' || (who === 'me' ? t.assignee_id === s.me?.id : t.assignee_id === who)) && (!prio || t.priority === prio) && (!q || t.title.toLowerCase().includes(q.toLowerCase()))
  ), [s.db.tasks, who, prio, q, s.me]);
  const close = () => go('/tasks');

  const now = new Date(); const sod = new Date(now); sod.setHours(0, 0, 0, 0); const eod = new Date(sod.getTime() + 864e5); const eow = new Date(sod.getTime() + 7 * 864e5);
  const open = tasks.filter(t => t.status !== 'done').sort((a, b) => (a.due_at || '9').localeCompare(b.due_at || '9') || PRIOS.indexOf(b.priority) - PRIOS.indexOf(a.priority));
  const groups: [string, Task[], string?][] = [
    ['Overdue', open.filter(t => t.due_at && new Date(t.due_at) < now), 'var(--bad)'],
    ['Today', open.filter(t => t.due_at && new Date(t.due_at) >= now && new Date(t.due_at) < eod), 'var(--accent)'],
    ['Next 7 days', open.filter(t => t.due_at && new Date(t.due_at) >= eod && new Date(t.due_at) < eow)],
    ['Later', open.filter(t => t.due_at && new Date(t.due_at) >= eow)],
    ['No due date', open.filter(t => !t.due_at)],
  ];
  const done = tasks.filter(t => t.status === 'done').sort((a, b) => (b.completed_at || '').localeCompare(a.completed_at || ''));

  return <>
    <div className="ph rise">
      <div><h2>Tasks</h2><p>{open.length} open · {groups[0][1].length} overdue · {groups[1][1].length} due today</p></div>
      <div className="actions">
        <div className="seg"><button className={view === 'list' ? 'on' : ''} onClick={() => setView('list')}><LuList />List</button><button className={view === 'board' ? 'on' : ''} onClick={() => setView('board')}><LuKanban />Board</button><button className={view === 'calendar' ? 'on' : ''} onClick={() => setView('calendar')}><LuCalendarDays />Calendar</button></div>
        <button className="btn primary" onClick={() => setCreating({})}><LuPlus />New task</button>
      </div>
    </div>
    <div className="filters rise">
      <div className="seg"><button className={who === 'me' ? 'on' : ''} onClick={() => setWho('me')}>My tasks</button><button className={who === 'all' ? 'on' : ''} onClick={() => setWho('all')}>Everyone</button></div>
      <PeopleSelect value={who !== 'me' && who !== 'all' ? who : null} onChange={v => setWho(v || 'all')} noneLabel="Pick a person…" />
      <select className="select" value={prio} onChange={e => setPrio(e.target.value)}><option value="">Any priority</option>{PRIOS.map(p => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}</select>
      <input className="input" placeholder="Filter tasks…" value={q} onChange={e => setQ(e.target.value)} />
    </div>

    {view === 'list' && <div className="stack rise" style={{ gap: 20 }}>
      {open.length === 0 && <Empty icon={<LuSquareCheckBig />} title="All clear" text="No open tasks here." action={<button className="btn primary" onClick={() => setCreating({})}><LuPlus />New task</button>} />}
      {groups.map(([label, list, color]) => list.length > 0 && <div className="tgroup" key={label}>
        <h4><span className="dot" style={{ background: color || 'var(--faint)' }} />{label}<span className="badge">{list.length}</span></h4>
        {list.map(t => <TaskRow key={t.id} t={t} onOpen={() => go(`/tasks?t=${t.id}`)} />)}
      </div>)}
      {done.length > 0 && <div className="tgroup">
        <button className="btn ghost sm" style={{ justifySelf: 'start' }} onClick={() => setShowDone(x => !x)}>{showDone ? 'Hide' : 'Show'} {done.length} completed</button>
        {showDone && done.slice(0, 50).map(t => <TaskRow key={t.id} t={t} onOpen={() => go(`/tasks?t=${t.id}`)} />)}
      </div>}
    </div>}

    {view === 'board' && <TaskBoard tasks={tasks} />}
    {view === 'calendar' && <TaskCalendar tasks={tasks} onNew={d => setCreating({ due_at: d })} />}

    {creating && <TaskModal preset={creating} onClose={() => setCreating(null)} />}
    {openId && <TaskModal id={openId} onClose={close} />}
  </>;
}

function TaskBoard({ tasks }: { tasks: Task[] }) {
  const s = useStore(); const [drag, setDrag] = useState<string | null>(null); const [over, setOver] = useState<TaskStatus | null>(null);
  const cols: [TaskStatus, string][] = [['todo', 'To do'], ['in_progress', 'In progress'], ['done', 'Done']];
  return <div className="tboard rise">{cols.map(([k, label]) => {
    const list = tasks.filter(t => t.status === k).sort((a, b) => (a.due_at || '9').localeCompare(b.due_at || '9')).slice(0, k === 'done' ? 30 : 500);
    return <div className="col" key={k} style={{ maxHeight: 'none' }}>
      <div className="col-h"><div className="t">{label}<span className="badge">{tasks.filter(t => t.status === k).length}</span></div></div>
      <div className={`col-b${over === k ? ' over' : ''}`} onDragOver={e => { e.preventDefault(); setOver(k); }} onDragLeave={() => setOver(null)}
        onDrop={() => { if (drag) { const t = s.db.tasks.find(x => x.id === drag)!; if (t.status !== k) s.update('tasks', t.id, { status: k, completed_at: k === 'done' ? new Date().toISOString() : null }); } setDrag(null); setOver(null); }}>
        {list.map(t => <div key={t.id} draggable onDragStart={() => setDrag(t.id)} onDragEnd={() => { setDrag(null); setOver(null); }} style={{ opacity: drag === t.id ? .4 : 1 }}><TaskRow t={t} onOpen={() => go(`/tasks?t=${t.id}`)} /></div>)}
        {list.length === 0 && <div className="faint" style={{ fontSize: 12, textAlign: 'center', padding: 18 }}>Drop tasks here</div>}
      </div>
    </div>;
  })}</div>;
}

function TaskCalendar({ tasks, onNew }: { tasks: Task[]; onNew: (iso: string) => void }) {
  const [m, setM] = useState(() => { const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); return d; });
  const start = new Date(m); start.setDate(1 - ((m.getDay() + 6) % 7)); // weeks start on Monday
  const days = Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  const by: Record<string, Task[]> = {}; tasks.forEach(t => { if (t.due_at) (by[dayKey(new Date(t.due_at))] ||= []).push(t); });
  const today = dayKey(new Date());
  const shift = (n: number) => setM(x => new Date(x.getFullYear(), x.getMonth() + n, 1));
  return <div className="stack rise">
    <div className="row"><button className="btn icon" onClick={() => shift(-1)} aria-label="Previous month"><LuChevronLeft /></button><h3 style={{ minWidth: 170, textAlign: 'center' }}>{m.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h3><button className="btn icon" onClick={() => shift(1)} aria-label="Next month"><LuChevronRight /></button><button className="btn sm" onClick={() => { const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); setM(d); }}>Today</button></div>
    <div className="cal">
      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <div className="dh" key={d}>{d}</div>)}
      {days.map(d => { const k = dayKey(d); const list = by[k] || []; return <div key={k} className={`d${d.getMonth() !== m.getMonth() ? ' out' : ''}${k === today ? ' today' : ''}`} onDoubleClick={() => { const x = new Date(d); x.setHours(10); onNew(x.toISOString()); }}>
        <span className="n">{d.getDate()}</span>
        {list.slice(0, 3).map(t => <div key={t.id} className={`ev${t.status === 'done' ? ' done' : ''}`} style={{ borderLeftColor: t.priority === 'urgent' ? 'var(--bad)' : t.priority === 'high' ? 'var(--accent)' : 'var(--info)' }} onClick={() => go(`/tasks?t=${t.id}`)} title={t.title}>{t.title}</div>)}
        {list.length > 3 && <span className="faint" style={{ fontSize: 11 }}>+{list.length - 3} more</span>}
      </div>; })}
    </div>
    <span className="kbd-hint">Double-click a day to add a task.</span>
  </div>;
}
