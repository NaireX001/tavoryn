import { useSyncExternalStore } from 'react';
import { DB, Profile, TableName, Tables, TABLES } from './types';
import { seed } from './seed';

/* ------------------------------------------------------------------ *
 * Adapters: "demo" keeps everything in this browser (localStorage);
 * "live" talks to Supabase. The app never knows which one it is using.
 * ------------------------------------------------------------------ */
interface Adapter {
  mode: 'demo' | 'live';
  session(): Promise<{ userId: string; email: string } | null>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  resetPassword(email: string): Promise<void>;
  updatePassword(pw: string): Promise<void>;
  load(): Promise<DB>;
  insert<T extends TableName>(t: T, rows: Tables[T][]): Promise<void>;
  update<T extends TableName>(t: T, id: string, patch: Partial<Tables[T]>): Promise<void>;
  remove(t: TableName, ids: string[]): Promise<void>;
  invite?(email: string, full_name: string, role: string, title: string): Promise<string>;
  invoke?(fn: string, body: any): Promise<any>;
  upload?(path: string, file: Blob, type: string): Promise<string>;
  removeFiles?(paths: string[]): Promise<void>;
  realtime?(onChange: (t: TableName, kind: 'INSERT' | 'UPDATE' | 'DELETE', row: any) => void): void;
}

const LS_KEY = 'tavoryn-crm-demo-v2';
class DemoAdapter implements Adapter {
  mode = 'demo' as const;
  private db!: DB;
  private save() { try { localStorage.setItem(LS_KEY, JSON.stringify(this.db)); } catch { /* storage full or blocked */ } }
  async session() { try { return localStorage.getItem(LS_KEY + ':session') ? { userId: 'demo-admin', email: 'admin@tavoryn.org' } : null; } catch { return null; } }
  async signIn() { try { localStorage.setItem(LS_KEY + ':session', '1'); } catch { /* ignore */ } }
  async signOut() { try { localStorage.removeItem(LS_KEY + ':session'); } catch { /* ignore */ } }
  async resetPassword() { }
  async updatePassword() { }
  async load() {
    let raw: string | null = null;
    try { raw = localStorage.getItem(LS_KEY); } catch { /* ignore */ }
    this.db = raw ? JSON.parse(raw) : seed();
    for (const t of TABLES) if (!this.db[t]) (this.db as any)[t] = [];
    this.save();
    return structuredClone(this.db);
  }
  async insert<T extends TableName>(t: T, rows: Tables[T][]) { (this.db[t] as any[]).push(...structuredClone(rows)); this.save(); }
  async update<T extends TableName>(t: T, id: string, patch: Partial<Tables[T]>) {
    const r = (this.db[t] as any[]).find(x => x.id === id); if (r) Object.assign(r, structuredClone(patch)); this.save();
  }
  async remove(t: TableName, ids: string[]) { (this.db as any)[t] = (this.db[t] as any[]).filter(x => !ids.includes(x.id)); this.save(); }
  async invite(email: string, full_name: string, role: string, title: string) {
    const id = crypto.randomUUID();
    return id;
  }
  static reset() { try { localStorage.removeItem(LS_KEY); } catch { /* ignore */ } }
}

declare global { interface Window { TAVORYN_CONFIG?: { supabaseUrl?: string; supabaseAnonKey?: string } } }
const SUPABASE_ESM = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

class SupabaseAdapter implements Adapter {
  mode = 'live' as const;
  private sb: any;
  constructor(private url: string, private key: string) { }
  private async client() {
    if (!this.sb) {
      const mod: any = await import(/* @vite-ignore */ SUPABASE_ESM as string);
      this.sb = mod.createClient(this.url, this.key, { auth: { persistSession: true, autoRefreshToken: true } });
    }
    return this.sb;
  }
  private check(r: { error: any }) { if (r.error) throw new Error(r.error.message); }
  async session() {
    const sb = await this.client(); const { data } = await sb.auth.getSession();
    return data.session ? { userId: data.session.user.id, email: data.session.user.email } : null;
  }
  async signIn(email: string, password: string) { const sb = await this.client(); this.check(await sb.auth.signInWithPassword({ email, password })); }
  async signOut() { const sb = await this.client(); await sb.auth.signOut(); }
  async resetPassword(email: string) { const sb = await this.client(); this.check(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin })); }
  async updatePassword(pw: string) { const sb = await this.client(); this.check(await sb.auth.updateUser({ password: pw })); }
  async load() {
    const sb = await this.client(); const out: any = {};
    await Promise.all(TABLES.map(async t => {
      const all: any[] = []; let from = 0;
      for (; ;) { const r = await sb.from(t).select('*').range(from, from + 999); if (r.error && t === 'media') break; this.check(r); all.push(...r.data); if (r.data.length < 1000) break; from += 1000; }
      out[t] = all;
    }));
    return out as DB;
  }
  async insert<T extends TableName>(t: T, rows: Tables[T][]) { const sb = await this.client(); this.check(await sb.from(t).insert(rows)); }
  async update<T extends TableName>(t: T, id: string, patch: Partial<Tables[T]>) { const sb = await this.client(); this.check(await sb.from(t).update(patch).eq('id', id)); }
  async remove(t: TableName, ids: string[]) { const sb = await this.client(); this.check(await sb.from(t).delete().in('id', ids)); }
  async invite(email: string, full_name: string, role: string, title: string) {
    const sb = await this.client();
    const r = await sb.functions.invoke('invite-user', { body: { email, full_name, role, title, redirectTo: location.origin } });
    if (r.error) throw new Error(r.error.message); return r.data.id as string;
  }
  async upload(path: string, file: Blob, type: string) {
    const sb = await this.client(); const b = sb.storage.from('media');
    this.check(await b.upload(path, file, { contentType: type, cacheControl: '31536000', upsert: false }));
    return b.getPublicUrl(path).data.publicUrl as string;
  }
  async removeFiles(paths: string[]) { const sb = await this.client(); this.check(await sb.storage.from('media').remove(paths)); }
  async invoke(fn: string, body: any) { const sb = await this.client(); const r = await sb.functions.invoke(fn, { body }); if (r.error) throw new Error(r.error.message); return r.data; }
  async realtime(onChange: (t: TableName, kind: any, row: any) => void) {
    const sb = await this.client();
    sb.channel('crm').on('postgres_changes', { event: '*', schema: 'public' }, (p: any) => {
      onChange(p.table, p.eventType, p.eventType === 'DELETE' ? p.old : p.new);
    }).subscribe();
  }
}

/* ------------------------------------------------------------------ *
 * Store: optimistic, in-memory copy of the workspace that React reads.
 * ------------------------------------------------------------------ */
type Toast = { id: number; text: string; kind: 'ok' | 'err' };
class Store {
  db: DB = Object.fromEntries(TABLES.map(t => [t, []])) as any;
  me: Profile | null = null;
  status: 'booting' | 'signed-out' | 'ready' | 'error' = 'booting';
  error = '';
  toasts: Toast[] = [];
  adapter: Adapter;
  private v = 0; private ls = new Set<() => void>();
  constructor() {
    const c = window.TAVORYN_CONFIG || {};
    this.adapter = c.supabaseUrl && c.supabaseAnonKey ? new SupabaseAdapter(c.supabaseUrl, c.supabaseAnonKey) : new DemoAdapter();
  }
  get mode() { return this.adapter.mode; }
  subscribe = (f: () => void) => { this.ls.add(f); return () => this.ls.delete(f); };
  snap = () => this.v;
  emit() { this.v++; this.ls.forEach(f => f()); }

  toast(text: string, kind: 'ok' | 'err' = 'ok') {
    const id = Date.now() + Math.random(); this.toasts = [...this.toasts, { id, text, kind }]; this.emit();
    setTimeout(() => { this.toasts = this.toasts.filter(t => t.id !== id); this.emit(); }, kind === 'err' ? 6000 : 3200);
  }

  async boot() {
    try {
      const s = await this.adapter.session();
      if (!s) { this.status = 'signed-out'; this.emit(); return; }
      this.db = await this.adapter.load();
      this.me = this.db.profiles.find(p => p.id === s.userId) || null;
      if (!this.me) throw new Error('Your login works, but no team profile is linked to it yet. Ask an admin to invite you from Settings → Team.');
      if (!this.me.active) throw new Error('Your account has been deactivated. Ask an admin to reactivate it.');
      this.status = 'ready';
      this.adapter.realtime?.((t, kind, row) => this.applyRemote(t, kind, row));
    } catch (e: any) { this.status = 'error'; this.error = e.message || String(e); }
    this.emit();
  }
  private applyRemote(t: TableName, kind: string, row: any) {
    const list = this.db[t] as any[]; if (!list) return;
    const i = list.findIndex(x => x.id === row.id);
    if (kind === 'DELETE') { if (i >= 0) list.splice(i, 1); }
    else if (i >= 0) list[i] = { ...list[i], ...row }; else list.push(row);
    (this.db as any)[t] = [...list]; this.emit();
  }
  /* public pages (booking, proposal/invoice links) need data without a login.
     Demo: read the local copy. Live: these pages call public Edge Functions instead. */
  async bootPublic() {
    try { if (this.mode === 'demo') this.db = await this.adapter.load(); this.status = 'ready'; } catch (e: any) { this.status = 'error'; this.error = e.message; }
    this.emit();
  }
  /* public functions (booking pages, client documents): no login, just the public anon key */
  async publicFetch(fn: string, opts: { query?: Record<string, string>; body?: any } = {}) {
    const c = window.TAVORYN_CONFIG || {};
    const url = `${c.supabaseUrl}/functions/v1/${fn}${opts.query ? '?' + new URLSearchParams(opts.query) : ''}`;
    const r = await fetch(url, { method: opts.body ? 'POST' : 'GET', headers: { apikey: c.supabaseAnonKey || '', Authorization: `Bearer ${c.supabaseAnonKey}`, 'Content-Type': 'application/json' }, body: opts.body ? JSON.stringify(opts.body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `Request failed (${r.status})`);
    return j;
  }
  async rawInsert(table: string, row: any) { await this.adapter.insert(table as any, [row]); }
  async call(fn: string, body: any) { if (!this.adapter.invoke) throw new Error('Not available in demo mode'); return this.adapter.invoke(fn, body); }
  async sendEmail(messageId: string) {
    try { await this.call('send-email', { message_id: messageId }); }
    catch (e: any) { this.update('messages', messageId, { status: 'failed' }); this.toast(`Email not sent: ${e.message}`, 'err'); }
  }
  async signIn(email: string, pw: string) { await this.adapter.signIn(email, pw); this.status = 'booting'; this.emit(); await this.boot(); }
  needsPassword = /type=(invite|recovery)/.test(location.hash);
  async setPassword(pw: string) { await this.adapter.updatePassword(pw); this.needsPassword = false; this.emit(); history.replaceState(null, '', '/dashboard'); dispatchEvent(new PopStateEvent('popstate')); }
  async signOut() { await this.adapter.signOut(); this.me = null; this.status = 'signed-out'; this.emit(); }
  resetDemo() { DemoAdapter.reset(); location.reload(); }

  /* ---- writes (optimistic: update the screen first, roll back if the server refuses) ---- */
  /* domain events for automations: who listens is decided in automation/engine.ts */
  onEvent: ((type: any, p: any) => void) | null = null;
  quiet = false; // set while importing so a CSV doesn't enrol hundreds of contacts
  private hooks(t: TableName, before: any, after: any) {
    const f = this.onEvent; if (!f || this.quiet) return;
    if (t === 'contacts' && !before) f('contact_created', { contact_id: after.id });
    if (t === 'contacts' && after.tags) for (const tag of after.tags as string[]) if (!before || !(before.tags || []).includes(tag)) f('tag_added', { contact_id: after.id, tag });
    if (t === 'opportunities' && after.stage_id && (!before || before.stage_id !== after.stage_id)) f('stage_changed', { contact_id: after.contact_id ?? before?.contact_id, opportunity_id: after.id, stage_id: after.stage_id, pipeline_id: after.pipeline_id ?? before?.pipeline_id });
    if (t === 'opportunities' && after.status === 'won' && before?.status !== 'won') f('opportunity_won', { contact_id: after.contact_id ?? before?.contact_id, opportunity_id: after.id, pipeline_id: after.pipeline_id ?? before?.pipeline_id });
    if (t === 'appointments' && !before && after.status !== 'cancelled') f('appointment_booked', { contact_id: after.contact_id, calendar_id: after.calendar_id, appointment_id: after.id });
    if (t === 'messages' && !before && after.direction === 'in') f('message_received', { contact_id: after.contact_id });
  }
  async insert<T extends TableName>(t: T, rows: Tables[T] | Tables[T][]) {
    const arr = Array.isArray(rows) ? rows : [rows];
    (this.db as any)[t] = [...this.db[t], ...arr]; this.emit();
    for (const r of arr) this.hooks(t, null, r);
    try { await this.adapter.insert(t, arr); }
    catch (e: any) { const ids = arr.map((r: any) => r.id); (this.db as any)[t] = (this.db[t] as any[]).filter(x => !ids.includes(x.id)); this.emit(); this.toast(`Couldn't save: ${e.message}`, 'err'); throw e; }
    return arr;
  }
  async update<T extends TableName>(t: T, id: string, patch: Partial<Tables[T]>) {
    const list = this.db[t] as any[]; const i = list.findIndex(x => x.id === id); if (i < 0) return;
    const before = list[i]; const next = [...list]; next[i] = { ...before, ...patch }; (this.db as any)[t] = next; this.emit();
    this.hooks(t, before, { ...before, ...patch });
    try { await this.adapter.update(t, id, patch); }
    catch (e: any) { const l = [...(this.db[t] as any[])]; const j = l.findIndex(x => x.id === id); if (j >= 0) l[j] = before; (this.db as any)[t] = l; this.emit(); this.toast(`Couldn't save: ${e.message}`, 'err'); }
  }
  /* for typing in inline fields: show the change at once, send it to the server after a short pause */
  private pending = new Map<string, { t: TableName; id: string; patch: any; timer: any }>();
  updateSoon<T extends TableName>(t: T, id: string, patch: Partial<Tables[T]>) {
    const list = this.db[t] as any[]; const i = list.findIndex(x => x.id === id); if (i < 0) return;
    const next = [...list]; next[i] = { ...list[i], ...patch }; (this.db as any)[t] = next; this.emit();
    this.hooks(t, list[i], next[i]);
    const k = t + ':' + id; const p = this.pending.get(k);
    if (p) clearTimeout(p.timer);
    const merged = { ...(p?.patch || {}), ...patch };
    const timer = setTimeout(() => { this.pending.delete(k); this.adapter.update(t, id, merged).catch((e: any) => this.toast(`Couldn't save: ${e.message}`, 'err')); }, 700);
    this.pending.set(k, { t, id, patch: merged, timer });
  }
  flush() { for (const [k, p] of this.pending) { clearTimeout(p.timer); this.adapter.update(p.t, p.id, p.patch).catch(() => { }); this.pending.delete(k); } }
  async remove(t: TableName, ids: string | string[]) {
    const arr = Array.isArray(ids) ? ids : [ids]; const before = this.db[t];
    (this.db as any)[t] = (this.db[t] as any[]).filter(x => !arr.includes(x.id)); this.emit();
    try { await this.adapter.remove(t, arr); }
    catch (e: any) { (this.db as any)[t] = before; this.emit(); this.toast(`Couldn't delete: ${e.message}`, 'err'); }
  }
  log(type: string, summary: string, refs: { contact_id?: string | null; opportunity_id?: string | null }) {
    return this.insert('activities', { id: uid(), type, summary, contact_id: refs.contact_id ?? null, opportunity_id: refs.opportunity_id ?? null, actor_id: this.me?.id ?? null, created_at: now() }).catch(() => { });
  }
  async invite(email: string, full_name: string, role: string, title: string) {
    if (this.mode === 'demo') {
      return this.insert('profiles', { id: uid(), email, full_name, role: role as any, title, color: pick(), active: true, created_at: now() });
    }
    await this.adapter.invite!(email, full_name, role, title);
    this.db = await this.adapter.load(); this.emit();
  }
  get settings() { return this.db.settings[0] || { id: 'workspace', company_name: 'TAVORYN', currency: 'GBP', intake_pipeline_id: null, created_at: now() }; }
  myNotifications() { return this.db.notifications.filter(n => n.user_id === this.me?.id).sort((a, b) => b.created_at.localeCompare(a.created_at)); }
}

export const uid = () => crypto.randomUUID();
export const now = () => new Date().toISOString();
const COLORS = ['#ec7a22', '#4aa3df', '#8b7cf6', '#5fb88c', '#e0607e', '#e8c547'];
const pick = () => COLORS[Math.floor(Math.random() * COLORS.length)];

export const store = new Store();
addEventListener('beforeunload', () => store.flush());
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') store.flush(); });
export function useStore() { useSyncExternalStore(store.subscribe, store.snap); return store; }

/* ---- permissions ---- */
export type Perm = 'manage_team' | 'manage_pipelines' | 'manage_fields' | 'delete' | 'manage_settings' | 'see_all_revenue';
export function can(p: Perm, me = store.me) {
  if (!me) return false;
  if (me.role === 'admin') return true;
  if (me.role === 'manager') return p !== 'manage_team' && p !== 'manage_settings';
  return false;
}
export const ROLE_INFO: Record<string, { label: string; text: string }> = {
  admin: { label: 'Admin', text: 'Everything, including team, roles and workspace settings.' },
  manager: { label: 'Manager', text: 'All contacts, pipelines and tasks; can edit pipelines and fields and delete records. No team or workspace settings.' },
  member: { label: 'Member', text: 'Works contacts, opportunities and tasks day to day. Cannot delete records or change pipelines, fields or the team.' },
};
