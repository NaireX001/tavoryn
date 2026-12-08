import React, { useMemo, useState } from 'react';
import { LuWallet, LuTarget, LuUserPlus, LuTrophy, LuArrowUpRight, LuArrowDownRight, LuActivity, LuSquareCheckBig, LuClock, LuTrendingUp } from 'react-icons/lu';
import { useStore } from '../data/store';
import { SERVICES } from '../data/types';
import { Avatar, money, when, fullName, Empty, profileName } from '../ui/kit';
import { go } from '../ui/route';
import { TaskRow } from '../ui/editors';

const DAY = 864e5;
const SVC_COLORS = ['#ec7a22', '#4aa3df', '#8b7cf6', '#5fb88c', '#e0607e', '#9aa0a6'];

function Spark({ data, color = '#ec7a22' }: { data: number[]; color?: string }) {
  if (data.length < 2) return null;
  const max = Math.max(...data, 1), w = 200, h = 56;
  const pts = data.map((v, i) => [i / (data.length - 1) * w, h - 6 - v / max * (h - 14)]);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('');
  const id = 'sp' + color.slice(1);
  return <svg className="spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".35" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
    <path d={`${d}L${w},${h}L0,${h}Z`} fill={`url(#${id})`} /><path d={d} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
  </svg>;
}

function Delta({ cur, prev, money: m }: { cur: number; prev: number; money?: boolean }) {
  if (!prev && !cur) return <span className="delta faint">No change</span>;
  const pct = prev ? (cur - prev) / prev * 100 : 100; const up = cur >= prev;
  return <span className={`delta ${up ? 'up' : 'down'}`}>{up ? <LuArrowUpRight /> : <LuArrowDownRight />}{Math.abs(pct).toFixed(0)}% <span className="faint" style={{ fontWeight: 500 }}>vs previous {m ? '' : ''}period</span></span>;
}

/* revenue (area) + new leads (bars), by month */
function RevenueChart({ months }: { months: { label: string; revenue: number; leads: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 720, H = 260, pl = 54, pr = 14, pt = 16, pb = 30;
  const maxR = Math.max(...months.map(m => m.revenue), 1) * 1.15, maxL = Math.max(...months.map(m => m.leads), 1) * 1.4;
  const x = (i: number) => pl + (i + .5) * (W - pl - pr) / months.length;
  const yR = (v: number) => pt + (1 - v / maxR) * (H - pt - pb);
  const bw = (W - pl - pr) / months.length * .42;
  const line = months.map((m, i) => `${i ? 'L' : 'M'}${x(i)},${yR(m.revenue)}`).join('');
  const ticks = [0, .25, .5, .75, 1].map(f => maxR * f);
  return <div style={{ position: 'relative' }}>
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} onMouseLeave={() => setHover(null)} role="img" aria-label="Revenue won and new leads by month">
      <defs><linearGradient id="rev" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ec7a22" stopOpacity=".42" /><stop offset="1" stopColor="#ec7a22" stopOpacity="0" /></linearGradient></defs>
      {ticks.map((t, i) => <g key={i}><line x1={pl} x2={W - pr} y1={yR(t)} y2={yR(t)} stroke="rgba(244,239,230,.07)" /><text x={pl - 8} y={yR(t) + 4} textAnchor="end" fontSize="10.5" fill="rgba(244,239,230,.4)" fontFamily="Poppins">{money(t, true)}</text></g>)}
      {months.map((m, i) => { const h = m.leads / maxL * (H - pt - pb); return <rect key={i} x={x(i) - bw / 2} y={H - pb - h} width={bw} height={h} rx="4" fill={hover === i ? 'rgba(74,163,223,.55)' : 'rgba(74,163,223,.22)'} />; })}
      <path d={`${line}L${x(months.length - 1)},${H - pb}L${x(0)},${H - pb}Z`} fill="url(#rev)" />
      <path d={line} fill="none" stroke="#ec7a22" strokeWidth="2.5" strokeLinejoin="round" />
      {months.map((m, i) => <g key={i}>
        <text x={x(i)} y={H - 10} textAnchor="middle" fontSize="10.5" fill={hover === i ? '#f4efe6' : 'rgba(244,239,230,.4)'} fontFamily="Poppins">{m.label}</text>
        {hover === i && <><line x1={x(i)} x2={x(i)} y1={pt} y2={H - pb} stroke="rgba(244,239,230,.2)" strokeDasharray="3 3" /><circle cx={x(i)} cy={yR(m.revenue)} r="5" fill="#ec7a22" stroke="#151310" strokeWidth="2" /></>}
        <rect x={x(i) - (W - pl - pr) / months.length / 2} y={pt} width={(W - pl - pr) / months.length} height={H - pt - pb} fill="transparent" onMouseEnter={() => setHover(i)} />
      </g>)}
    </svg>
    {hover !== null && <div className="tip" style={{ left: `${x(hover) / W * 100}%`, top: `${yR(months[hover].revenue) / H * 100}%` }}><b className="num">{money(months[hover].revenue)}</b> won · {months[hover].leads} new leads<div className="faint">{months[hover].label}</div></div>}
  </div>;
}

function Donut({ parts }: { parts: { label: string; value: number; color: string }[] }) {
  const total = parts.reduce((a, p) => a + p.value, 0); let acc = 0; const r = 58, c = 2 * Math.PI * r;
  return <svg viewBox="0 0 150 150" style={{ width: 150, height: 150 }} role="img" aria-label="Revenue by service">
    <circle cx="75" cy="75" r={r} fill="none" stroke="var(--panel-3)" strokeWidth="16" />
    {total > 0 && parts.map(p => { const len = p.value / total * c; const el = <circle key={p.label} cx="75" cy="75" r={r} fill="none" stroke={p.color} strokeWidth="16" strokeDasharray={`${Math.max(len - 2, 0)} ${c}`} strokeDashoffset={-acc} transform="rotate(-90 75 75)" strokeLinecap="butt" />; acc += len; return el; })}
    <text x="75" y="72" textAnchor="middle" fontSize="18" fontWeight="600" fill="#f4efe6" fontFamily="Poppins">{money(total, true)}</text>
    <text x="75" y="91" textAnchor="middle" fontSize="10" fill="rgba(244,239,230,.45)" fontFamily="Poppins" letterSpacing="1">WON</text>
  </svg>;
}

export function Dashboard() {
  const s = useStore();
  const [range, setRange] = useState<30 | 90 | 365>(30);
  const d = useMemo(() => {
    const now = Date.now(), from = now - range * DAY, prevFrom = from - range * DAY;
    const opps = s.db.opportunities; const inR = (iso: string | null, a: number, b: number) => !!iso && +new Date(iso) >= a && +new Date(iso) < b;
    const won = opps.filter(o => o.status === 'won');
    const rev = won.filter(o => inR(o.close_date, from, now)).reduce((a, o) => a + o.value, 0);
    const revPrev = won.filter(o => inR(o.close_date, prevFrom, from)).reduce((a, o) => a + o.value, 0);
    const leads = s.db.contacts.filter(c => inR(c.created_at, from, now)).length;
    const leadsPrev = s.db.contacts.filter(c => inR(c.created_at, prevFrom, from)).length;
    const closed = opps.filter(o => o.status !== 'open' && inR(o.close_date, from, now));
    const winRate = closed.length ? won.filter(o => inR(o.close_date, from, now)).length / closed.length * 100 : 0;
    const closedPrev = opps.filter(o => o.status !== 'open' && inR(o.close_date, prevFrom, from));
    const winPrev = closedPrev.length ? closedPrev.filter(o => o.status === 'won').length / closedPrev.length * 100 : 0;
    const open = opps.filter(o => o.status === 'open'); const pipeline = open.reduce((a, o) => a + o.value, 0);
    const months = Array.from({ length: 12 }, (_, i) => { const m = new Date(); m.setDate(1); m.setHours(0, 0, 0, 0); m.setMonth(m.getMonth() - 11 + i); const n = new Date(m); n.setMonth(n.getMonth() + 1); return { label: m.toLocaleDateString('en-GB', { month: 'short' }), revenue: won.filter(o => inR(o.close_date, +m, +n)).reduce((a, o) => a + o.value, 0), leads: s.db.contacts.filter(c => inR(c.created_at, +m, +n)).length }; });
    const weekly = (fn: (a: number, b: number) => number) => Array.from({ length: 10 }, (_, i) => fn(now - (10 - i) * 7 * DAY, now - (9 - i) * 7 * DAY));
    const bySvc = [...SERVICES, 'Other'].map((sv, i) => ({ label: sv, color: SVC_COLORS[i], value: won.filter(o => inR(o.close_date, from, now) && (sv === 'Other' ? !SERVICES.includes(o.service) : o.service === sv)).reduce((a, o) => a + o.value, 0) })).filter(p => p.value > 0);
    const team = s.db.profiles.filter(p => p.active).map(p => ({ p, won: won.filter(o => o.owner_id === p.id && inR(o.close_date, from, now)).reduce((a, o) => a + o.value, 0), deals: open.filter(o => o.owner_id === p.id).length })).sort((a, b) => b.won - a.won);
    const stale = open.filter(o => now - +new Date(o.stage_changed_at) > 14 * DAY).sort((a, b) => a.stage_changed_at.localeCompare(b.stage_changed_at));
    return {
      rev, revPrev, leads, leadsPrev, winRate, winPrev, pipeline, openCount: open.length, months, bySvc, team, stale,
      sparkRev: weekly((a, b) => won.filter(o => inR(o.close_date, a, b)).reduce((x, o) => x + o.value, 0)),
      sparkLeads: weekly((a, b) => s.db.contacts.filter(c => inR(c.created_at, a, b)).length),
      sparkPipe: weekly((a, b) => opps.filter(o => inR(o.created_at, a, b)).reduce((x, o) => x + o.value, 0)),
    };
  }, [s.db, range]);

  const intake = s.db.pipelines.find(p => p.id === s.settings.intake_pipeline_id) || [...s.db.pipelines].sort((a, b) => a.position - b.position)[0];
  const funnel = intake ? s.db.stages.filter(x => x.pipeline_id === intake.id).sort((a, b) => a.position - b.position).map(st => { const l = s.db.opportunities.filter(o => o.stage_id === st.id && o.status !== 'lost'); return { st, n: l.length, v: l.reduce((a, o) => a + o.value, 0) }; }) : [];
  const fmax = Math.max(...funnel.map(f => f.n), 1);
  const myTasks = s.db.tasks.filter(t => t.assignee_id === s.me?.id && t.status !== 'done' && t.due_at && +new Date(t.due_at) < Date.now() + DAY).sort((a, b) => a.due_at!.localeCompare(b.due_at!)).slice(0, 5);
  const feed = [...s.db.activities].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 8);
  const hour = new Date().getHours();
  const label = range === 30 ? '30 days' : range === 90 ? '90 days' : '12 months';

  return <>
    <div className="ph rise">
      <div><h2>Good {hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'}, {s.me?.full_name.split(' ')[0]}</h2><p>Here's how TAVORYN is doing over the last {label}.</p></div>
      <div className="actions"><div className="seg">{([30, 90, 365] as const).map(r => <button key={r} className={range === r ? 'on' : ''} onClick={() => setRange(r)}>{r === 365 ? '12M' : `${r}D`}</button>)}</div></div>
    </div>

    <div className="kpis">
      <div className="kpi hero rise"><span className="lab"><LuWallet />Revenue won</span><span className="val">{money(d.rev)}</span><Delta cur={d.rev} prev={d.revPrev} money /><Spark data={d.sparkRev} /></div>
      <div className="kpi rise" style={{ animationDelay: '.05s' }}><span className="lab"><LuTarget />Open pipeline</span><span className="val">{money(d.pipeline, true)}</span><span className="delta faint">{d.openCount} open opportunities</span><Spark data={d.sparkPipe} color="#8b7cf6" /></div>
      <div className="kpi rise" style={{ animationDelay: '.1s' }}><span className="lab"><LuUserPlus />New leads</span><span className="val">{d.leads}</span><Delta cur={d.leads} prev={d.leadsPrev} /><Spark data={d.sparkLeads} color="#4aa3df" /></div>
      <div className="kpi rise" style={{ animationDelay: '.15s' }}><span className="lab"><LuTrophy />Win rate</span><span className="val">{d.winRate.toFixed(0)}%</span><Delta cur={d.winRate} prev={d.winPrev} /><div style={{ position: 'absolute', right: 18, bottom: 18, width: 54, height: 54 }}><svg viewBox="0 0 36 36" style={{ width: '100%' }}><circle cx="18" cy="18" r="15" fill="none" stroke="var(--panel-3)" strokeWidth="4" /><circle cx="18" cy="18" r="15" fill="none" stroke="#5fb88c" strokeWidth="4" strokeDasharray={`${d.winRate * .942} 100`} transform="rotate(-90 18 18)" strokeLinecap="round" /></svg></div></div>
    </div>

    <div className="dash">
      <div className="card rise">
        <div className="card-h"><h3>Revenue & new leads</h3><div className="chart-legend sp"><span><i className="dot" style={{ background: '#ec7a22' }} />Revenue won</span><span><i className="dot" style={{ background: 'rgba(74,163,223,.6)', borderRadius: 2 }} />New leads</span></div></div>
        <RevenueChart months={d.months} />
      </div>
      <div className="card rise">
        <div className="card-h"><h3>{intake?.name || 'Pipeline'} funnel</h3>{intake && <a className="btn ghost sm sp" href={`#/pipelines?p=${intake.id}`}>Open board</a>}</div>
        <div className="funnel">{funnel.map(f => <div className="fun-row" key={f.st.id}><span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.st.name}</span><div className="fun-bar"><i style={{ width: `${Math.max(f.n / fmax * 100, f.n ? 4 : 0)}%`, background: f.st.color }} /></div><span className="num" style={{ textAlign: 'right', fontSize: 13 }}>{f.n} · <span className="muted">{money(f.v, true)}</span></span></div>)}</div>
      </div>
    </div>

    <div className="dash dash3">
      <div className="card rise">
        <div className="card-h"><h3>Revenue by service</h3></div>
        {d.bySvc.length ? <div className="donut-wrap"><Donut parts={d.bySvc} /><div className="legend-list">{d.bySvc.map(p => <div key={p.label}><span className="dot" style={{ background: p.color }} /><span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.label}</span><b>{money(p.value, true)}</b></div>)}</div></div> : <Empty icon={<LuTrendingUp />} title="No won deals yet" text={`Nothing closed in the last ${label}.`} />}
      </div>
      <div className="card rise">
        <div className="card-h"><h3>Team</h3><span className="faint sp" style={{ fontSize: 12 }}>Won · open deals</span></div>
        <div className="list">{d.team.slice(0, 6).map((t, i) => <div key={t.p.id}><span className="faint num" style={{ width: 16 }}>{i + 1}</span><Avatar name={t.p.full_name} color={t.p.color} size={30} /><div style={{ minWidth: 0 }}><b style={{ fontFamily: 'var(--f-head)', fontSize: 13, display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.p.full_name}</b><span className="faint" style={{ fontSize: 12 }}>{t.deals} open</span></div><b className="num sp">{money(t.won, true)}</b></div>)}</div>
      </div>
      <div className="card rise">
        <div className="card-h"><h3>Needs attention</h3><span className="badge warn sp">{d.stale.length}</span></div>
        {d.stale.length ? <div className="list">{d.stale.slice(0, 5).map(o => <a key={o.id} href={`#/pipelines?p=${o.pipeline_id}&o=${o.id}`}><LuClock style={{ width: 16, color: 'var(--warn)', flex: 'none' }} /><div style={{ minWidth: 0 }}><b style={{ fontSize: 13, display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{o.title}</b><span className="faint" style={{ fontSize: 12 }}>{s.db.stages.find(x => x.id === o.stage_id)?.name} for {Math.floor((Date.now() - +new Date(o.stage_changed_at)) / DAY)} days · {profileName(o.owner_id)}</span></div></a>)}</div> : <Empty icon={<LuClock />} title="Nothing stuck" text="No opportunity has sat in one stage for over 14 days." />}
      </div>
    </div>

    <div className="dash">
      <div className="card rise">
        <div className="card-h"><h3>Your tasks · due soon</h3><a className="btn ghost sm sp" href="#/tasks">All tasks</a></div>
        {myTasks.length ? <div className="stack" style={{ gap: 8 }}>{myTasks.map(t => <TaskRow key={t.id} t={t} onOpen={() => go(`/tasks?t=${t.id}`)} />)}</div> : <Empty icon={<LuSquareCheckBig />} title="You're all caught up" text="Nothing due in the next 24 hours." />}
      </div>
      <div className="card rise">
        <div className="card-h"><h3>Recent activity</h3></div>
        <div className="list">{feed.map(a => { const c = s.db.contacts.find(x => x.id === a.contact_id); return <a key={a.id} href={c ? `#/contacts/${c.id}` : '#/dashboard'}><LuActivity style={{ width: 16, color: 'var(--accent)', flex: 'none' }} /><div style={{ minWidth: 0 }}><span style={{ fontSize: 13, display: 'block' }}>{a.summary}</span><span className="faint" style={{ fontSize: 12 }}>{c ? fullName(c) + ' · ' : ''}{when(a.created_at)}</span></div></a>; })}</div>
      </div>
    </div>
  </>;
}
