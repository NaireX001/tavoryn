import React, { useEffect, useLayoutEffect, useRef, useState, createContext, useContext } from 'react';
import { createPortal } from 'react-dom';
import { LuX, LuCircleCheck, LuCircleAlert } from 'react-icons/lu';
import { store, useStore } from '../data/store';
import { Profile } from '../data/types';
import { MARK_D } from './mark';

/* ---------- formatting ---------- */
export function money(n: number, compact = false) {
  const cur = store.settings.currency || 'GBP';
  try {
    return new Intl.NumberFormat('en-GB', { style: 'currency', currency: cur, maximumFractionDigits: compact && Math.abs(n) >= 10000 ? 1 : 0, notation: compact && Math.abs(n) >= 10000 ? 'compact' : 'standard' }).format(n || 0);
  } catch { return `${cur} ${Math.round(n || 0).toLocaleString()}`; }
}
export const fullName = (c?: { first_name: string; last_name: string } | null) => c ? `${c.first_name} ${c.last_name}`.trim() || 'Unnamed' : '—';
export function when(iso?: string | null) {
  if (!iso) return '—';
  const d = new Date(iso), diff = (Date.now() - d.getTime()) / 1000;
  if (Math.abs(diff) < 60) return 'just now';
  const f = (n: number, u: string) => `${Math.round(Math.abs(n))} ${u}${Math.round(Math.abs(n)) === 1 ? '' : 's'}`;
  if (Math.abs(diff) < 3600) return diff > 0 ? `${f(diff / 60, 'min')} ago` : `in ${f(diff / 60, 'min')}`;
  if (Math.abs(diff) < 86400) return diff > 0 ? `${f(diff / 3600, 'hour')} ago` : `in ${f(diff / 3600, 'hour')}`;
  if (Math.abs(diff) < 86400 * 7) return diff > 0 ? `${f(diff / 86400, 'day')} ago` : `in ${f(diff / 86400, 'day')}`;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
}
export const dateStr = (iso?: string | null, withTime = false) => iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) }) : '—';
export const toLocalInput = (iso?: string | null) => { if (!iso) return ''; const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
export const fromLocalInput = (v: string) => v ? new Date(v).toISOString() : null;
export const initials = (s: string) => s.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('') || '?';
const hue = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };

/* ---------- avatar ---------- */
export function Avatar({ name, color, size = 32 }: { name: string; color?: string; size?: number }) {
  const bg = color || `hsl(${hue(name)} 55% 62%)`;
  return <span className="avatar" style={{ width: size, height: size, background: bg, fontSize: size * .36 }} title={name}>{initials(name)}</span>;
}
export function PersonAvatar({ id, size = 26 }: { id: string | null; size?: number }) {
  const s = useStore(); const p = s.db.profiles.find(x => x.id === id);
  return p ? <Avatar name={p.full_name} color={p.color} size={size} /> : <span className="avatar" style={{ width: size, height: size, background: 'var(--panel-3)', color: 'var(--faint)' }}>–</span>;
}
export const profileName = (id: string | null) => store.db.profiles.find(p => p.id === id)?.full_name || 'Unassigned';

/* ---------- modal / drawer ---------- */
function useEsc(on: () => void) { useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && on(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [on]); }
export function Modal({ title, onClose, children, footer, wide }: { title: React.ReactNode; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  useEsc(onClose);
  return <div className="scrim" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <div className={`modal${wide ? ' wide' : ''}`} role="dialog" aria-modal="true">
      <div className="modal-h"><h3>{title}</h3><button className="btn ghost sm icon sp" onClick={onClose} aria-label="Close"><LuX /></button></div>
      <div className="modal-b">{children}</div>
      {footer && <div className="modal-f">{footer}</div>}
    </div>
  </div>;
}
export function Drawer({ title, onClose, children, footer, head }: { title: React.ReactNode; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; head?: React.ReactNode }) {
  useEsc(onClose);
  return <>
    <div className="drawer-scrim" onClick={onClose} />
    <aside className="drawer" role="dialog" aria-modal="true">
      <div className="drawer-h"><h3 style={{ fontSize: 17, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</h3><div className="row sp">{head}<button className="btn ghost sm icon" onClick={onClose} aria-label="Close"><LuX /></button></div></div>
      <div className="drawer-b">{children}</div>
      {footer && <div className="drawer-f">{footer}</div>}
    </aside>
  </>;
}

/* ---------- confirm (the app's own dialog; browser confirm() is not used) ---------- */
type Ask = { title: string; text: string; ok: string; danger?: boolean; resolve: (v: boolean) => void };
const ConfirmCtx = createContext<(a: Omit<Ask, 'resolve'>) => Promise<boolean>>(async () => false);
export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [ask, setAsk] = useState<Ask | null>(null);
  const fn = (a: Omit<Ask, 'resolve'>) => new Promise<boolean>(resolve => setAsk({ ...a, resolve }));
  const done = (v: boolean) => { ask?.resolve(v); setAsk(null); };
  return <ConfirmCtx.Provider value={fn}>{children}
    {ask && <Modal title={ask.title} onClose={() => done(false)} footer={<><button className="btn" onClick={() => done(false)}>Cancel</button><button className={`btn ${ask.danger ? 'danger' : 'primary'}`} autoFocus onClick={() => done(true)}>{ask.ok}</button></>}>
      <p className="muted" style={{ margin: 0 }}>{ask.text}</p>
    </Modal>}
  </ConfirmCtx.Provider>;
}
export const useConfirm = () => useContext(ConfirmCtx);

/* ---------- toasts ---------- */
export function Toasts() {
  const s = useStore();
  return <div className="toasts" aria-live="polite">{s.toasts.map(t => <div key={t.id} className={`toast ${t.kind}`}>{t.kind === 'ok' ? <LuCircleCheck /> : <LuCircleAlert />}{t.text}</div>)}</div>;
}

/* ---------- popover menu ---------- */
/* pop-up menu: floats above everything (never cut off by a card or a scroll area), flips up near the bottom of the screen */
export function Menu({ button, children, align = 'right' }: { button: (open: () => void) => React.ReactNode; children: (close: () => void) => React.ReactNode; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false); const ref = useRef<HTMLDivElement>(null); const pop = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    if (!open) { setPos(null); return; }
    const place = () => {
      const r = ref.current?.getBoundingClientRect(); const p = pop.current; if (!r) return;
      const w = p?.offsetWidth || 220, h = p?.offsetHeight || 200;
      let left = align === 'right' ? r.right - w : r.left; left = Math.max(8, Math.min(left, innerWidth - w - 8));
      let top = r.bottom + 6; if (top + h > innerHeight - 8 && r.top - 6 - h > 8) top = r.top - 6 - h;
      top = Math.max(8, Math.min(top, innerHeight - h - 8));
      setPos({ left, top });
    };
    place(); const raf = requestAnimationFrame(place);
    addEventListener('resize', place); addEventListener('scroll', place, true);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', place); removeEventListener('scroll', place, true); };
  }, [open, align]);
  useEffect(() => {
    if (!open) return;
    const f = (e: MouseEvent) => { const t = e.target as Node; if (!ref.current?.contains(t) && !pop.current?.contains(t)) setOpen(false); };
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); } };
    const id = setTimeout(() => addEventListener('mousedown', f)); addEventListener('keydown', k, true);
    return () => { clearTimeout(id); removeEventListener('mousedown', f); removeEventListener('keydown', k, true); };
  }, [open]);
  return <div ref={ref} style={{ position: 'relative', display: 'inline-flex' }}>
    {button(() => setOpen(o => !o))}
    {open && createPortal(<div ref={pop} className="pop" style={{ position: 'fixed', zIndex: 1000, left: pos?.left ?? -9999, top: pos?.top ?? -9999, maxHeight: 'min(70vh, 460px)', overflow: 'auto' }}>{children(() => setOpen(false))}</div>, document.body)}
  </div>;
}

/* ---------- people picker ---------- */
export function PeopleSelect({ value, onChange, className = 'select', allowNone = true, active = true, noneLabel = 'Unassigned' }: { value: string | null; onChange: (v: string | null) => void; className?: string; allowNone?: boolean; active?: boolean; noneLabel?: string }) {
  const s = useStore();
  const people = s.db.profiles.filter(p => !active || p.active || p.id === value).sort((a, b) => a.full_name.localeCompare(b.full_name));
  return <select className={className} value={value || ''} onChange={e => onChange(e.target.value || null)}>
    {allowNone && <option value="">{noneLabel}</option>}
    {people.map((p: Profile) => <option key={p.id} value={p.id}>{p.full_name}{p.id === s.me?.id ? ' (you)' : ''}</option>)}
  </select>;
}

/* ---------- tag input ---------- */
export function TagInput({ tags, onChange, suggestions = [] }: { tags: string[]; onChange: (t: string[]) => void; suggestions?: string[] }) {
  const [v, setV] = useState('');
  const add = (t: string) => { t = t.trim().toLowerCase(); if (t && !tags.includes(t)) onChange([...tags, t]); setV(''); };
  const sug = suggestions.filter(x => !tags.includes(x) && (!v || x.includes(v.toLowerCase()))).slice(0, 6);
  return <div className="stack" style={{ gap: 8 }}>
    <div className="row wrap" style={{ gap: 6 }}>
      {tags.map(t => <span className="tag" key={t}>{t}<button onClick={() => onChange(tags.filter(x => x !== t))} aria-label={`Remove ${t}`}><LuX /></button></span>)}
      <input className="inline" style={{ width: 130, margin: 0 }} placeholder="Add tag…" value={v} onChange={e => setV(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(v); } if (e.key === 'Backspace' && !v && tags.length) onChange(tags.slice(0, -1)); }} />
    </div>
    {sug.length > 0 && v && <div className="row wrap" style={{ gap: 6 }}>{sug.map(x => <button key={x} className="btn sm" onClick={() => add(x)}>+ {x}</button>)}</div>}
  </div>;
}

export function Empty({ icon, title, text, action }: { icon: React.ReactNode; title: string; text?: string; action?: React.ReactNode }) {
  return <div className="empty">{icon}<b>{title}</b>{text && <span>{text}</span>}{action}</div>;
}

export const TavorynMark = () => (
  <svg viewBox="0 0 660 346" aria-hidden="true"><path fill="#f4efe6" d={MARK_D} /><circle cx="614.2" cy="56.8" r="42.3" fill="#ec7a22" /></svg>
);
