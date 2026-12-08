import React, { useMemo, useState, useRef } from 'react';
import { LuPlus, LuSettings, LuKanban, LuList, LuGripVertical, LuTrash2, LuUser, LuCalendar, LuClock, LuCopy, LuSlidersHorizontal } from 'react-icons/lu';
import { store, useStore, uid, now, can } from '../data/store';
import { Opportunity, Stage, STAGE_COLORS } from '../data/types';
import { Modal, PersonAvatar, PeopleSelect, Empty, money, fullName, when, dateStr, useConfirm, Menu } from '../ui/kit';
import { go } from '../ui/route';
import { NewOppModal, OppDrawer, moveOpp } from '../ui/editors';

export function Pipelines({ pid, oid }: { pid: string | null; oid: string | null }) {
  const s = useStore();
  const pipes = [...s.db.pipelines].sort((a, b) => a.position - b.position);
  const p = pipes.find(x => x.id === pid) || pipes.find(x => x.id === s.settings.intake_pipeline_id) || pipes[0];
  const [view, setView] = useState<'board' | 'list'>('board');
  const [status, setStatus] = useState<'open' | 'all' | 'won' | 'lost'>('open');
  const [owner, setOwner] = useState<string | null>(null); const [q, setQ] = useState('');
  const [creating, setCreating] = useState<{ stageId?: string } | null>(null); const [managing, setManaging] = useState(false);
  const setOpen = (id: string | null) => go(`/pipelines?p=${p.id}${id ? `&o=${id}` : ''}`);

  if (!p) return <><Empty icon={<LuKanban />} title="No pipelines yet" text="Create your first pipeline to start tracking opportunities." action={can('manage_pipelines') && <button className="btn primary" onClick={() => setManaging(true)}><LuPlus />Create pipeline</button>} />{managing && <PipelineManager onClose={() => setManaging(false)} />}</>;
  const stages = s.db.stages.filter(x => x.pipeline_id === p.id).sort((a, b) => a.position - b.position);
  const opps = s.db.opportunities.filter(o => o.pipeline_id === p.id && (status === 'all' || o.status === status) && (!owner || o.owner_id === owner) && (!q || `${o.title} ${fullName(s.db.contacts.find(c => c.id === o.contact_id))}`.toLowerCase().includes(q.toLowerCase())));
  const openOpps = s.db.opportunities.filter(o => o.pipeline_id === p.id && o.status === 'open');
  const total = openOpps.reduce((a, o) => a + o.value, 0);

  return <>
    <div className="ph rise">
      <div className="pbar">
        <select className="select" value={p.id} onChange={e => go(`/pipelines?p=${e.target.value}`)} aria-label="Pipeline">{pipes.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        <span className="stat-chip"><b>{openOpps.length}</b>open</span>
        <span className="stat-chip"><b>{money(total, true)}</b>pipeline value</span>
      </div>
      <div className="actions">
        <div className="seg"><button className={view === 'board' ? 'on' : ''} onClick={() => setView('board')}><LuKanban />Board</button><button className={view === 'list' ? 'on' : ''} onClick={() => setView('list')}><LuList />List</button></div>
        {can('manage_pipelines') && <button className="btn" onClick={() => setManaging(true)}><LuSettings />Pipelines & stages</button>}
        <button className="btn primary" onClick={() => setCreating({})}><LuPlus />Opportunity</button>
      </div>
    </div>
    <div className="filters rise">
      <input className="input" placeholder="Filter opportunities…" value={q} onChange={e => setQ(e.target.value)} />
      <div className="seg">{(['open', 'won', 'lost', 'all'] as const).map(k => <button key={k} className={status === k ? 'on' : ''} onClick={() => setStatus(k)}>{k[0].toUpperCase() + k.slice(1)}</button>)}</div>
      <PeopleSelect value={owner} onChange={setOwner} noneLabel="All owners" />
    </div>
    {stages.length === 0 ? <Empty icon={<LuKanban />} title="This pipeline has no stages" text="Add stages like “New lead”, “Proposal sent” and “Won”." action={can('manage_pipelines') && <button className="btn primary" onClick={() => setManaging(true)}>Edit stages</button>} />
      : view === 'board' ? <Board stages={stages} opps={opps} onOpen={setOpen} onAdd={sid => setCreating({ stageId: sid })} />
        : <ListView stages={stages} opps={opps} onOpen={setOpen} />}
    {creating && <NewOppModal pipelineId={p.id} stageId={creating.stageId} onClose={() => setCreating(null)} />}
    {oid && <OppDrawer id={oid} onClose={() => setOpen(null)} />}
    {managing && <PipelineManager current={p.id} onClose={() => setManaging(false)} />}
  </>;
}

/* ---------- drag-and-drop board ---------- */
function Board({ stages, opps, onOpen, onAdd }: { stages: Stage[]; opps: Opportunity[]; onOpen: (id: string) => void; onAdd: (sid: string) => void }) {
  const s = useStore();
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<{ sid: string; idx: number } | null>(null);
  const colRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const byStage = useMemo(() => {
    const m: Record<string, Opportunity[]> = {}; stages.forEach(st => m[st.id] = []);
    opps.forEach(o => m[o.stage_id]?.push(o));
    Object.values(m).forEach(l => l.sort((a, b) => a.position - b.position || b.updated_at.localeCompare(a.updated_at)));
    return m;
  }, [stages, opps]);
  const idxAt = (sid: string, y: number) => {
    const el = colRefs.current[sid]; if (!el) return 0;
    const cards = [...el.querySelectorAll<HTMLElement>('[data-card]')].filter(c => c.dataset.card !== drag);
    let i = 0; for (const c of cards) { const r = c.getBoundingClientRect(); if (y > r.top + r.height / 2) i++; } return i;
  };
  const drop = async (sid: string) => {
    if (!drag || !over) { setDrag(null); setOver(null); return; }
    const o = s.db.opportunities.find(x => x.id === drag)!;
    const list = byStage[sid].filter(x => x.id !== drag);
    list.splice(over.idx, 0, o);
    setDrag(null); setOver(null);
    // renumber positions in the target column so the order sticks
    await Promise.all(list.map((x, i) => x.id === o.id ? moveOpp(o, o.pipeline_id, sid, i) : x.position !== i ? s.update('opportunities', x.id, { position: i }) : null));
  };
  return <div className="board rise">
    {stages.map(st => {
      const list = byStage[st.id] || []; const sum = list.reduce((a, o) => a + (o.status === 'lost' ? 0 : o.value), 0);
      const isOver = over?.sid === st.id;
      return <div className="col" key={st.id}>
        <div className="col-h">
          <div className="t"><span className="dot" style={{ background: st.color }} />{st.name}<span className="badge">{list.length}</span><button className="btn ghost sm icon sp" onClick={() => onAdd(st.id)} aria-label={`Add to ${st.name}`}><LuPlus /></button></div>
          <span className="v">{money(sum)}</span>
          <div className="bar" style={{ background: `linear-gradient(90deg,${st.color},transparent)` }} />
        </div>
        <div className={`col-b${isOver ? ' over' : ''}`} ref={el => { colRefs.current[st.id] = el; }}
          onDragOver={e => { if (!drag) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; const idx = idxAt(st.id, e.clientY); if (over?.sid !== st.id || over.idx !== idx) setOver({ sid: st.id, idx }); }}
          onDragLeave={e => { if (!(e.currentTarget as Node).contains(e.relatedTarget as Node)) setOver(o => o?.sid === st.id ? null : o); }}
          onDrop={e => { e.preventDefault(); drop(st.id); }}>
          {list.filter(o => o.id !== drag || !isOver).map((o, i) => <React.Fragment key={o.id}>
            {isOver && over!.idx === i && <div className="drop-line" />}
            <OppCard o={o} dragging={drag === o.id} onOpen={() => onOpen(o.id)} onDragStart={() => setDrag(o.id)} onDragEnd={() => { setDrag(null); setOver(null); }} />
          </React.Fragment>)}
          {isOver && over!.idx >= list.filter(o => o.id !== drag).length && <div className="drop-line" />}
          {list.length === 0 && !isOver && <div className="faint" style={{ fontSize: 12, textAlign: 'center', padding: '18px 0' }}>Drop opportunities here</div>}
        </div>
      </div>;
    })}
  </div>;
}

function OppCard({ o, dragging, onOpen, onDragStart, onDragEnd }: { o: Opportunity; dragging: boolean; onOpen: () => void; onDragStart: () => void; onDragEnd: () => void }) {
  const s = useStore(); const c = s.db.contacts.find(x => x.id === o.contact_id);
  const openTasks = s.db.tasks.filter(t => t.opportunity_id === o.id && t.status !== 'done');
  const late = openTasks.some(t => t.due_at && new Date(t.due_at) < new Date());
  const days = Math.floor((Date.now() - +new Date(o.stage_changed_at)) / 864e5);
  return <div className={`ocard ${o.status}${dragging ? ' dragging' : ''}`} data-card={o.id} draggable
    onDragStart={e => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', o.id); onDragStart(); }} onDragEnd={onDragEnd}
    onClick={onOpen} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && onOpen()}>
    <div className="row" style={{ alignItems: 'flex-start' }}><b style={{ minWidth: 0 }}>{o.title}</b></div>
    {c && <div className="m"><LuUser style={{ width: 13 }} />{fullName(c)}</div>}
    <div className="m">
      <span className="val">{money(o.value)}</span>
      {o.status !== 'open' && <span className={`badge ${o.status === 'won' ? 'good' : 'bad'}`} style={{ height: 20 }}>{o.status}</span>}
      <span className="sp row" style={{ gap: 8 }}>
        {openTasks.length > 0 && <span className={late ? 'overdue' : ''} title={`${openTasks.length} open task(s)`} style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><LuCalendar style={{ width: 13 }} />{openTasks.length}</span>}
        <span title="Days in this stage" style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: days > 14 ? 'var(--warn)' : undefined }}><LuClock style={{ width: 13 }} />{days}d</span>
        <PersonAvatar id={o.owner_id} size={22} />
      </span>
    </div>
  </div>;
}

function ListView({ stages, opps, onOpen }: { stages: Stage[]; opps: Opportunity[]; onOpen: (id: string) => void }) {
  const s = useStore();
  const rows = [...opps].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  if (!rows.length) return <Empty icon={<LuList />} title="Nothing here" text="No opportunities match these filters." />;
  return <div className="tbl-wrap rise"><table className="tbl"><thead><tr><th>Opportunity</th><th>Contact</th><th>Stage</th><th>Value</th><th>Status</th><th>Owner</th><th>Expected close</th><th>Updated</th></tr></thead>
    <tbody>{rows.map(o => { const st = stages.find(x => x.id === o.stage_id); const c = s.db.contacts.find(x => x.id === o.contact_id); return <tr key={o.id} onClick={() => onOpen(o.id)}>
      <td><b style={{ fontFamily: 'var(--f-head)', fontSize: 13.5 }}>{o.title}</b></td><td className="muted">{c ? fullName(c) : '—'}</td>
      <td><span className="row" style={{ gap: 7 }}><span className="dot" style={{ background: st?.color }} />{st?.name}</span></td>
      <td className="num">{money(o.value)}</td><td><span className={`badge ${o.status === 'won' ? 'good' : o.status === 'lost' ? 'bad' : 'info'}`}>{o.status}</span></td>
      <td><PersonAvatar id={o.owner_id} /></td><td className="muted">{dateStr(o.close_date)}</td><td className="muted">{when(o.updated_at)}</td></tr>; })}</tbody></table></div>;
}

/* ---------- pipeline & stage manager ---------- */
function PipelineManager({ current, onClose }: { current?: string; onClose: () => void }) {
  const s = useStore(); const confirm = useConfirm();
  const pipes = [...s.db.pipelines].sort((a, b) => a.position - b.position);
  const [sel, setSel] = useState(current || pipes[0]?.id || '');
  const p = pipes.find(x => x.id === sel);
  const stages = s.db.stages.filter(x => x.pipeline_id === sel).sort((a, b) => a.position - b.position);
  const [dragI, setDragI] = useState<number | null>(null); const [overI, setOverI] = useState<number | null>(null);
  const [newStage, setNewStage] = useState('');
  const addPipeline = async (copyFrom?: string) => {
    const id = uid(); const src = copyFrom ? pipes.find(x => x.id === copyFrom) : null;
    await s.insert('pipelines', { id, name: src ? `${src.name} (copy)` : 'New pipeline', position: pipes.length, created_at: now() });
    const base = src ? s.db.stages.filter(x => x.pipeline_id === src.id).sort((a, b) => a.position - b.position).map(x => ({ name: x.name, color: x.color })) : [{ name: 'New', color: STAGE_COLORS[7] }, { name: 'In progress', color: STAGE_COLORS[0] }, { name: 'Done', color: STAGE_COLORS[3] }];
    await s.insert('stages', base.map((b, i) => ({ id: uid(), pipeline_id: id, name: b.name, color: b.color, position: i, created_at: now() })));
    setSel(id); s.toast(src ? 'Pipeline duplicated' : 'Pipeline created');
  };
  const delPipeline = async () => {
    if (!p) return; const n = s.db.opportunities.filter(o => o.pipeline_id === p.id).length;
    if (pipes.length === 1) return s.toast('Keep at least one pipeline', 'err');
    if (!(await confirm({ title: `Delete “${p.name}”?`, text: n ? `${n} opportunit${n === 1 ? 'y' : 'ies'} in this pipeline will be deleted too. Move them first if you want to keep them.` : 'This pipeline and its stages will be removed.', ok: 'Delete pipeline', danger: true }))) return;
    await s.remove('pipelines', p.id);
    (s.db as any).stages = s.db.stages.filter(x => x.pipeline_id !== p.id); (s.db as any).opportunities = s.db.opportunities.filter(x => x.pipeline_id !== p.id); s.emit();
    if (s.settings.intake_pipeline_id === p.id) s.update('settings', 'workspace', { intake_pipeline_id: pipes.find(x => x.id !== p.id)!.id });
    setSel(pipes.find(x => x.id !== p.id)!.id); s.toast('Pipeline deleted');
  };
  const addStage = async () => { if (!newStage.trim()) return; await s.insert('stages', { id: uid(), pipeline_id: sel, name: newStage.trim(), color: STAGE_COLORS[stages.length % STAGE_COLORS.length], position: stages.length, created_at: now() }); setNewStage(''); };
  const delStage = async (st: Stage) => {
    const inIt = s.db.opportunities.filter(o => o.stage_id === st.id);
    if (stages.length === 1) return s.toast('A pipeline needs at least one stage', 'err');
    const target = stages.find(x => x.id !== st.id)!;
    if (!(await confirm({ title: `Delete stage “${st.name}”?`, text: inIt.length ? `${inIt.length} opportunit${inIt.length === 1 ? 'y' : 'ies'} will move to “${target.name}”.` : 'The stage is empty.', ok: 'Delete stage', danger: true }))) return;
    for (const o of inIt) await s.update('opportunities', o.id, { stage_id: target.id });
    await s.remove('stages', st.id);
    stages.filter(x => x.id !== st.id).forEach((x, i) => x.position !== i && s.update('stages', x.id, { position: i }));
  };
  const reorder = (from: number, to: number) => {
    const l = [...stages]; const [m] = l.splice(from, 1); l.splice(to, 0, m);
    l.forEach((x, i) => x.position !== i && s.update('stages', x.id, { position: i }));
  };
  return <Modal title="Pipelines & stages" onClose={onClose} wide footer={<button className="btn primary" onClick={onClose}>Done</button>}>
    <div className="row wrap">
      <select className="select" style={{ width: 'auto', minWidth: 220 }} value={sel} onChange={e => setSel(e.target.value)}>{pipes.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
      <button className="btn" onClick={() => addPipeline()}><LuPlus />New pipeline</button>
      {p && <button className="btn" onClick={() => addPipeline(p.id)}><LuCopy />Duplicate</button>}
      {p && <button className="btn danger sp" onClick={delPipeline}><LuTrash2 />Delete</button>}
    </div>
    {p && <>
      <label className="field"><span>Pipeline name</span><input className="input" value={p.name} onChange={e => s.updateSoon('pipelines', p.id, { name: e.target.value })} /></label>
      <div className="row wrap" style={{ gap: 6 }}><span className="faint" style={{ fontSize: 12 }}>Order:</span>
        <button className="btn sm" disabled={p.position === 0} onClick={() => { const prev = pipes[pipes.indexOf(p) - 1]; s.update('pipelines', p.id, { position: prev.position }); s.update('pipelines', prev.id, { position: p.position }); }}>Move up</button>
        <button className="btn sm" disabled={pipes.indexOf(p) === pipes.length - 1} onClick={() => { const nx = pipes[pipes.indexOf(p) + 1]; s.update('pipelines', p.id, { position: nx.position }); s.update('pipelines', nx.id, { position: p.position }); }}>Move down</button>
        {can('manage_settings') && <label className="row sp" style={{ cursor: 'pointer', fontSize: 13 }}><input type="radio" name="intake" checked={s.settings.intake_pipeline_id === p.id} onChange={() => s.update('settings', 'workspace', { intake_pipeline_id: p.id })} />New website leads land in this pipeline</label>}
      </div>
      <div className="field"><span>Stages · drag to reorder</span>
        <div className="stage-ed">{stages.map((st, i) => <div key={st.id} className={`stage-row${overI === i ? ' drag-over' : ''}`} draggable onDragStart={() => setDragI(i)} onDragOver={e => { e.preventDefault(); setOverI(i); }} onDragEnd={() => { setDragI(null); setOverI(null); }} onDrop={() => { if (dragI !== null && dragI !== i) reorder(dragI, i); setDragI(null); setOverI(null); }}>
          <span className="grip"><LuGripVertical /></span>
          <Menu align="left" button={o => <button className="swatch" style={{ background: st.color }} onClick={o} aria-label="Stage colour" />}>{close => <div className="swatches" style={{ padding: 6, width: 190 }}>{STAGE_COLORS.map(col => <button key={col} className={st.color === col ? 'on' : ''} style={{ background: col }} onClick={() => { s.update('stages', st.id, { color: col }); close(); }} aria-label={col} />)}</div>}</Menu>
          <input className="input" value={st.name} onChange={e => s.updateSoon('stages', st.id, { name: e.target.value })} />
          <div className="row" style={{ gap: 4 }}><span className="faint" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{s.db.opportunities.filter(o => o.stage_id === st.id).length} opps</span><button className="btn ghost sm icon" onClick={() => delStage(st)} aria-label={`Delete ${st.name}`}><LuTrash2 /></button></div>
        </div>)}</div>
        <div className="row"><input className="input" placeholder="New stage name…" value={newStage} onChange={e => setNewStage(e.target.value)} onKeyDown={e => e.key === 'Enter' && addStage()} /><button className="btn" onClick={addStage} disabled={!newStage.trim()}><LuPlus />Add stage</button></div>
      </div>
    </>}
  </Modal>;
}
