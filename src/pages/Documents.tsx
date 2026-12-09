import React, { useState } from 'react';
import { LuPlus, LuArrowLeft, LuFileText, LuReceipt, LuSend, LuCopy, LuTrash2, LuExternalLink, LuCheck, LuX, LuArrowRightLeft, LuCircleCheck, LuPrinter, LuCreditCard } from 'react-icons/lu';
import { store, useStore, uid, now, can } from '../data/store';
import { Doc, DocKind, DocStatus, LineItem } from '../data/types';
import { Modal, Empty, Menu, useConfirm, when, fullName, dateStr, TavorynMark } from '../ui/kit';
import { go } from '../ui/route';
import { docTotals, docLink, sendTemplateEmail, mergeCtx } from '../automation/engine';
import { PublicShell } from './Booking';

export const DOC_STATUS: Record<DocStatus, { label: string; cls: string }> = {
  draft: { label: 'Draft', cls: '' }, sent: { label: 'Sent', cls: 'info' }, viewed: { label: 'Viewed', cls: 'acc' }, accepted: { label: 'Accepted', cls: 'good' },
  declined: { label: 'Declined', cls: 'bad' }, paid: { label: 'Paid', cls: 'good' }, void: { label: 'Void', cls: '' },
};
const cur = (n: number, c: string) => { try { return new Intl.NumberFormat('en-GB', { style: 'currency', currency: c || 'GBP' }).format(n || 0); } catch { return `${c} ${(n || 0).toFixed(2)}`; } };
const isOverdue = (d: Doc) => d.kind === 'invoice' && ['sent', 'viewed'].includes(d.status) && !!d.due_date && +new Date(d.due_date) < Date.now();

function nextNumber(kind: DocKind) {
  const s = store; const pre = (s.settings.invoice_prefix || 'TAV') + (kind === 'proposal' ? '-P-' : '-');
  const nums = s.db.documents.filter(d => d.kind === kind && d.number.startsWith(pre)).map(d => parseInt(d.number.slice(pre.length)) || 0);
  return pre + String(Math.max(0, ...nums) + 1).padStart(4, '0');
}
export function newDoc(kind: DocKind, preset: Partial<Doc> = {}): Doc {
  const s = store;
  return { id: uid(), kind, number: nextNumber(kind), title: kind === 'proposal' ? 'Proposal' : 'Invoice', contact_id: null, opportunity_id: null, intro: kind === 'proposal' ? 'Thank you for the opportunity to work together. Here is what we propose:' : '', items: [{ id: uid(), description: '', qty: 1, price: 0 }], tax_rate: s.settings.tax_rate ?? 20, discount: 0, currency: s.settings.currency || 'GBP', terms: kind === 'proposal' ? '50% deposit to start, 50% on completion. This proposal is valid for 30 days.' : 'Payment due within 14 days.', status: 'draft', issue_date: now(), due_date: new Date(Date.now() + (kind === 'proposal' ? 30 : 14) * 864e5).toISOString(), token: uid().replace(/-/g, '').slice(0, 24), accepted_name: '', accepted_at: null, paid_at: null, created_by: s.me?.id || null, created_at: now(), updated_at: now(), ...preset };
}

export function Documents({ id, kind }: { id?: string; kind: string }) {
  if (id) return <DocEditor id={id} />;
  return <DocList kind={(kind as DocKind | 'all') || 'all'} />;
}

function DocList({ kind }: { kind: DocKind | 'all' }) {
  const s = useStore(); const [status, setStatus] = useState('');
  const docs = s.db.documents.filter(d => (kind === 'all' || d.kind === kind) && (!status || (status === 'overdue' ? isOverdue(d) : d.status === status))).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const inv = s.db.documents.filter(d => d.kind === 'invoice');
  const outstanding = inv.filter(d => ['sent', 'viewed'].includes(d.status)).reduce((a, d) => a + docTotals(d).total, 0);
  const overdue = inv.filter(isOverdue).reduce((a, d) => a + docTotals(d).total, 0);
  const paid30 = inv.filter(d => d.status === 'paid' && d.paid_at && +new Date(d.paid_at) > Date.now() - 30 * 864e5).reduce((a, d) => a + docTotals(d).total, 0);
  const openProps = s.db.documents.filter(d => d.kind === 'proposal' && ['sent', 'viewed'].includes(d.status)).reduce((a, d) => a + docTotals(d).total, 0);
  const create = async (k: DocKind) => { const d = newDoc(k); await s.insert('documents', d); go(`/documents/${d.id}`); };
  const C = s.settings.currency || 'GBP';
  return <>
    <div className="ph rise"><div><h2>Proposals & invoices</h2><p>Send a proposal, get it accepted online, then invoice and get paid.</p></div>
      <div className="actions"><button className="btn" onClick={() => create('proposal')}><LuFileText />New proposal</button><button className="btn primary" onClick={() => create('invoice')}><LuReceipt />New invoice</button></div></div>
    <div className="kpis rise">
      <div className="kpi"><span className="lab">Outstanding</span><span className="val">{cur(outstanding, C)}</span><span className="delta faint">invoices sent, not yet paid</span></div>
      <div className="kpi"><span className="lab">Overdue</span><span className="val" style={{ color: overdue ? 'var(--bad)' : undefined }}>{cur(overdue, C)}</span><span className="delta faint">past their due date</span></div>
      <div className="kpi"><span className="lab">Paid · 30 days</span><span className="val" style={{ color: 'var(--good)' }}>{cur(paid30, C)}</span><span className="delta faint">money in</span></div>
      <div className="kpi"><span className="lab">Open proposals</span><span className="val">{cur(openProps, C)}</span><span className="delta faint">waiting for a yes</span></div>
    </div>
    <div className="filters rise">
      <div className="seg">{([['all', 'All'], ['proposal', 'Proposals'], ['invoice', 'Invoices']] as const).map(([k, l]) => <button key={k} className={kind === k ? 'on' : ''} onClick={() => go(k === 'all' ? '/documents' : `/documents?kind=${k}`)}>{l}</button>)}</div>
      <select className="select" value={status} onChange={e => setStatus(e.target.value)}><option value="">Any status</option><option value="overdue">Overdue</option>{Object.entries(DOC_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
    </div>
    {docs.length === 0 ? <Empty icon={<LuReceipt />} title="Nothing here yet" text="Create a proposal or an invoice to get started." /> :
      <div className="tbl-wrap rise"><table className="tbl"><thead><tr><th>Number</th><th>Title</th><th>Client</th><th>Total</th><th>Status</th><th>Issued</th><th>Due</th></tr></thead><tbody>
        {docs.map(d => { const c = s.db.contacts.find(x => x.id === d.contact_id); const od = isOverdue(d); return <tr key={d.id} onClick={() => go(`/documents/${d.id}`)}>
          <td><span className="row" style={{ gap: 8 }}>{d.kind === 'proposal' ? <LuFileText style={{ width: 16, color: 'var(--info)' }} /> : <LuReceipt style={{ width: 16, color: 'var(--accent)' }} />}<b className="num" style={{ fontSize: 13 }}>{d.number}</b></span></td>
          <td>{d.title}</td><td className="muted">{c ? fullName(c) : '—'}{c?.company ? ` · ${c.company}` : ''}</td><td className="num">{cur(docTotals(d).total, d.currency)}</td>
          <td><span className={`badge ${od ? 'bad' : DOC_STATUS[d.status].cls}`}>{od ? 'Overdue' : DOC_STATUS[d.status].label}</span></td><td className="muted">{dateStr(d.issue_date)}</td><td className={od ? 'overdue' : 'muted'}>{dateStr(d.due_date)}</td></tr>; })}
      </tbody></table></div>}
  </>;
}

function DocEditor({ id }: { id: string }) {
  const s = useStore(); const confirm = useConfirm(); const d = s.db.documents.find(x => x.id === id);
  const [cq, setCq] = useState(''); const [sending, setSending] = useState(false);
  if (!d) return <Empty icon={<LuReceipt />} title="Not found" action={<a className="btn" href="#/documents">Back</a>} />;
  const upd = (p: Partial<Doc>) => s.updateSoon('documents', d.id, { ...p, updated_at: now() });
  const locked = ['accepted', 'paid', 'void'].includes(d.status);
  const c = s.db.contacts.find(x => x.id === d.contact_id); const t = docTotals(d);
  const setItem = (iid: string, p: Partial<LineItem>) => upd({ items: d.items.map(i => i.id === iid ? { ...i, ...p } : i) });
  const matches = cq.trim() ? s.db.contacts.filter(x => `${fullName(x)} ${x.company} ${x.email}`.toLowerCase().includes(cq.toLowerCase())).slice(0, 6) : [];
  const opps = s.db.opportunities.filter(o => o.contact_id === d.contact_id);
  const link = docLink(d.token);
  const toInvoice = async () => { const inv = newDoc('invoice', { title: d.title, contact_id: d.contact_id, opportunity_id: d.opportunity_id, items: d.items.map(i => ({ ...i, id: uid() })), tax_rate: d.tax_rate, discount: d.discount, currency: d.currency }); await s.insert('documents', inv); s.toast('Invoice created from proposal'); go(`/documents/${inv.id}`); };
  const markPaid = async () => { await s.update('documents', d.id, { status: 'paid', paid_at: now(), updated_at: now() }); s.log('invoice_paid', `Invoice ${d.number} paid · ${cur(t.total, d.currency)}`, { contact_id: d.contact_id, opportunity_id: d.opportunity_id }); s.toast('Marked as paid'); };
  const del = async () => { if (await confirm({ title: `Delete ${d.number}?`, text: 'Its public link stops working. For issued invoices, consider marking them void instead.', ok: 'Delete', danger: true })) { await s.remove('documents', d.id); go('/documents'); } };
  return <>
    <div className="row wrap rise">
      <button className="btn ghost sm" onClick={() => go('/documents')}><LuArrowLeft />Proposals & invoices</button>
      <b className="num" style={{ fontSize: 18 }}>{d.number}</b><span className={`badge ${isOverdue(d) ? 'bad' : DOC_STATUS[d.status].cls}`}>{isOverdue(d) ? 'Overdue' : DOC_STATUS[d.status].label}</span>
      <div className="row sp wrap" style={{ gap: 8 }}>
        <a className="btn" href={`#/doc/${d.token}`} target="_blank" rel="noopener"><LuExternalLink />Client view</a>
        {d.kind === 'proposal' && d.status === 'accepted' && <button className="btn" onClick={toInvoice}><LuArrowRightLeft />Create invoice</button>}
        {d.kind === 'invoice' && !['paid', 'void', 'draft'].includes(d.status) && <button className="btn" style={{ color: 'var(--good)' }} onClick={markPaid}><LuCheck />Mark paid</button>}
        {!locked && <button className="btn primary" onClick={() => setSending(true)} disabled={!c}><LuSend />{d.status === 'draft' ? 'Send' : 'Send again'}</button>}
        <Menu button={o => <button className="btn icon" onClick={o} aria-label="More">⋯</button>}>{close => <>
          <button onClick={async () => { close(); const cp = newDoc(d.kind, { ...structuredClone(d), id: uid(), number: nextNumber(d.kind), status: 'draft', token: uid().replace(/-/g, '').slice(0, 24), accepted_name: '', accepted_at: null, paid_at: null, created_at: now(), updated_at: now(), issue_date: now() }); await s.insert('documents', cp); go(`/documents/${cp.id}`); }}><LuCopy />Duplicate</button>
          <button onClick={async () => { close(); try { await navigator.clipboard.writeText(link); s.toast('Client link copied'); } catch { s.toast(link); } }}><LuCopy />Copy client link</button>
          {d.status !== 'void' && <button onClick={() => { close(); s.update('documents', d.id, { status: 'void', updated_at: now() }); }}><LuX />Mark void</button>}
          {can('delete') && <button style={{ color: 'var(--bad)' }} onClick={() => { close(); del(); }}><LuTrash2 />Delete</button>}
        </>}</Menu>
      </div>
    </div>
    {locked && <div className="demo-pill">{d.status === 'accepted' ? `Accepted by ${d.accepted_name} on ${dateStr(d.accepted_at, true)}. It's locked so the agreed version can't change.` : d.status === 'paid' ? `Paid on ${dateStr(d.paid_at, true)}. Locked.` : 'Void. Locked.'}</div>}
    <div className="doc-edit rise">
      <div className="card stack">
        <div className="grid2">
          <label className="field"><span>Title</span><input className="input" disabled={locked} value={d.title} onChange={e => upd({ title: e.target.value })} /></label>
          <div className="field"><span>Client</span>{c ? <div className="row" style={{ height: 40 }}><a href={`#/contacts/${c.id}`}><b>{fullName(c)}</b></a><span className="muted">{c.company}</span>{!locked && <button className="btn ghost sm icon sp" onClick={() => upd({ contact_id: null, opportunity_id: null })} aria-label="Remove client"><LuX /></button>}</div> :
            <div style={{ position: 'relative' }}><input className="input" placeholder="Search contacts…" value={cq} onChange={e => setCq(e.target.value)} />{matches.length > 0 && <div className="pop" style={{ top: 44, left: 0, right: 0 }}>{matches.map(x => <button key={x.id} onClick={() => { upd({ contact_id: x.id }); setCq(''); }}>{fullName(x)} <span className="muted">{x.company}</span></button>)}</div>}</div>}</div>
          <label className="field"><span>Issue date</span><input className="input" type="date" disabled={locked} value={d.issue_date.slice(0, 10)} onChange={e => e.target.value && upd({ issue_date: new Date(e.target.value).toISOString() })} /></label>
          <label className="field"><span>{d.kind === 'proposal' ? 'Valid until' : 'Due date'}</span><input className="input" type="date" disabled={locked} value={d.due_date?.slice(0, 10) || ''} onChange={e => upd({ due_date: e.target.value ? new Date(e.target.value).toISOString() : null })} /></label>
          {opps.length > 0 && <label className="field"><span>Opportunity</span><select className="select" disabled={locked} value={d.opportunity_id || ''} onChange={e => upd({ opportunity_id: e.target.value || null })}><option value="">None</option>{opps.map(o => <option key={o.id} value={o.id}>{o.title}</option>)}</select></label>}
          <label className="field"><span>Currency</span><select className="select" disabled={locked} value={d.currency} onChange={e => upd({ currency: e.target.value })}>{['GBP', 'USD', 'EUR', 'CAD', 'AUD', 'AED', 'NGN'].map(x => <option key={x}>{x}</option>)}</select></label>
        </div>
        {d.kind === 'proposal' && <label className="field"><span>Introduction</span><textarea className="textarea" disabled={locked} value={d.intro} onChange={e => upd({ intro: e.target.value })} /></label>}
        <div className="field"><span>{d.kind === 'proposal' ? 'Scope & pricing' : 'Items'}</span>
          <div className="items">
            <div className="items-h"><span>Description</span><span>Qty</span><span>Price</span><span>Amount</span><span /></div>
            {d.items.map(i => <div key={i.id} className="items-r">
              <textarea className="input" rows={1} disabled={locked} value={i.description} placeholder="What you're delivering" onChange={e => setItem(i.id, { description: e.target.value })} />
              <input className="input" type="number" min="0" step="0.5" disabled={locked} value={i.qty} onChange={e => setItem(i.id, { qty: +e.target.value })} />
              <input className="input" type="number" min="0" step="0.01" disabled={locked} value={i.price} onChange={e => setItem(i.id, { price: +e.target.value })} />
              <b className="num" style={{ textAlign: 'right' }}>{cur(i.qty * i.price, d.currency)}</b>
              {!locked ? <button className="btn ghost sm icon" onClick={() => upd({ items: d.items.filter(x => x.id !== i.id) })} aria-label="Remove line"><LuX /></button> : <span />}
            </div>)}
            {!locked && <div><button className="btn sm" onClick={() => upd({ items: [...d.items, { id: uid(), description: '', qty: 1, price: 0 }] })}><LuPlus />Add line</button></div>}
          </div>
          <div className="totals">
            <div><span>Subtotal</span><b className="num">{cur(t.sub, d.currency)}</b></div>
            <div><span>Discount</span><input className="input" type="number" min="0" disabled={locked} value={d.discount} onChange={e => upd({ discount: +e.target.value })} style={{ width: 110, height: 34 }} /></div>
            <div><span>VAT / tax %</span><input className="input" type="number" min="0" max="50" disabled={locked} value={d.tax_rate} onChange={e => upd({ tax_rate: +e.target.value })} style={{ width: 110, height: 34 }} /><b className="num">{cur(t.tax, d.currency)}</b></div>
            <div className="grand"><span>Total</span><b className="num">{cur(t.total, d.currency)}</b></div>
          </div>
        </div>
        <label className="field"><span>Terms & notes</span><textarea className="textarea" disabled={locked} value={d.terms} onChange={e => upd({ terms: e.target.value })} /></label>
      </div>
      <div className="stack">
        <div className="card stack" style={{ gap: 10 }}><h3 style={{ fontSize: 15 }}>Client link</h3><p className="muted" style={{ fontSize: 13, margin: 0 }}>{d.kind === 'proposal' ? 'Your client opens this to read and accept the proposal online.' : 'Your client opens this to view and pay the invoice.'}</p><div className="linkbox"><code>{link}</code></div></div>
        <div className="card stack" style={{ gap: 6 }}><h3 style={{ fontSize: 15 }}>History</h3>
          <div className="list" style={{ fontSize: 13 }}><div>Created<span className="faint sp">{when(d.created_at)}</span></div>
            {d.status !== 'draft' && <div>Sent<span className="faint sp">{dateStr(d.issue_date)}</span></div>}
            {d.accepted_at && <div>Accepted by {d.accepted_name}<span className="faint sp">{when(d.accepted_at)}</span></div>}
            {d.paid_at && <div>Paid<span className="faint sp">{when(d.paid_at)}</span></div>}</div></div>
        {d.kind === 'invoice' && <div className="card stack" style={{ gap: 8 }}><h3 style={{ fontSize: 15 }}>Card payments</h3><p className="muted" style={{ fontSize: 13, margin: 0 }}>The Pay button on the client view connects to Stripe in the Supabase step. Until then, mark invoices paid here when money arrives.</p></div>}
      </div>
    </div>
    {sending && c && <SendDoc d={d} onClose={() => setSending(false)} />}
  </>;
}

function SendDoc({ d, onClose }: { d: Doc; onClose: () => void }) {
  const s = useStore(); const c = s.db.contacts.find(x => x.id === d.contact_id)!;
  const tpls = s.db.email_templates; const def = tpls.find(t => d.kind === 'invoice' ? /invoice/i.test(t.name) : /proposal/i.test(t.name));
  const [tid, setTid] = useState(def?.id || tpls[0]?.id || '');
  const send = async () => {
    try {
      await s.update('documents', d.id, { status: d.status === 'draft' ? 'sent' : d.status, issue_date: d.status === 'draft' ? now() : d.issue_date, updated_at: now() });
      if (tid) await sendTemplateEmail(c, tid, { extra: { document_id: d.id } });
      s.log('document_sent', `${d.kind === 'proposal' ? 'Proposal' : 'Invoice'} ${d.number} sent`, { contact_id: c.id, opportunity_id: d.opportunity_id });
      s.toast(s.mode === 'demo' ? `${d.number} marked sent (email logged in demo)` : `${d.number} sent to ${c.email}`); onClose();
    } catch (e: any) { s.toast(e.message, 'err'); }
  };
  return <Modal title={`Send ${d.number} to ${fullName(c)}`} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={send}><LuSend />Send</button></>}>
    <p className="muted" style={{ margin: 0 }}>We email {c.email || 'them'} using a template; its button links to the {d.kind}. Use the {'{{document.link}}'} field in any template.</p>
    <label className="field"><span>Email template</span><select className="select" value={tid} onChange={e => setTid(e.target.value)}><option value="">Don't email, just mark as sent</option>{tpls.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
  </Modal>;
}

/* ======================= public client view: #/doc/<token> ======================= */
export function DocPublic({ token }: { token: string }) {
  const s = useStore(); const live = s.mode === 'live';
  const [remote, setRemote] = useState<any>(null); const [tick, setTick] = useState(0);
  const [name, setName] = useState(''); const [agree, setAgree] = useState(false); const [err, setErr] = useState('');
  React.useEffect(() => { if (live) s.publicFetch('public-doc', { query: { token } }).then(r => { setRemote(r); if (r.document.status === 'sent') s.publicFetch('public-doc', { body: { token, action: 'view' } }).catch(() => { }); }).catch(() => setRemote('missing')); }, [token, tick]);
  const local = s.db.documents.find(x => x.token === token);
  React.useEffect(() => { if (!live && local && local.status === 'sent') s.update('documents', local.id, { status: 'viewed' }); }, [local?.id]);
  if (live && remote === null) return <div className="boot"><div className="spinner" aria-label="Loading" /></div>;
  const d: Doc | undefined = live ? (remote && remote !== 'missing' ? remote.document : undefined) : local;
  if (!d || (!live && d.status === 'draft' && !s.me)) return <PublicShell><div className="book-card" style={{ padding: 40, textAlign: 'center' }}><h2>This link isn't available</h2><p className="muted">It may have been withdrawn. Please contact TAVORYN.</p></div></PublicShell>;
  const c: any = live ? remote.contact : s.db.contacts.find(x => x.id === d.contact_id); const t = docTotals(d); const st: any = live ? remote.settings : s.settings;
  const accept = async () => {
    if (!name.trim() || !agree) return setErr('Type your full name and tick the box to accept.');
    if (live) { try { await s.publicFetch('public-doc', { body: { token, action: 'accept', name: name.trim() } }); setTick(n => n + 1); } catch (e: any) { setErr(e.message); } return; }
    await s.update('documents', d.id, { status: 'accepted', accepted_name: name.trim(), accepted_at: now(), updated_at: now() });
    s.log('proposal_accepted', `Proposal ${d.number} accepted by ${name.trim()}`, { contact_id: d.contact_id, opportunity_id: d.opportunity_id });
    if (d.created_by) await s.insert('notifications', { id: uid(), user_id: d.created_by, text: `${name.trim()} accepted proposal ${d.number} (${cur(t.total, d.currency)})`, link: `/documents/${d.id}`, read: false, created_at: now() });
  };
  const decline = async () => { if (live) { await s.publicFetch('public-doc', { body: { token, action: 'decline' } }).catch(() => { }); setTick(n => n + 1); return; } await s.update('documents', d.id, { status: 'declined', updated_at: now() }); if (d.created_by) await s.insert('notifications', { id: uid(), user_id: d.created_by, text: `Proposal ${d.number} was declined`, link: `/documents/${d.id}`, read: false, created_at: now() }); };
  return <PublicShell>
    <div className="doc-paper rise">
      <div className="doc-top"><div className="row" style={{ gap: 12 }}><span style={{ width: 54, display: 'inline-flex' }} className="doc-mark"><TavorynMark /></span><div><b style={{ font: '700 16px var(--f-head)', letterSpacing: '.22em' }}>{(st.company_name || 'TAVORYN').toUpperCase()}</b><div style={{ fontSize: 12, opacity: .6 }}>{st.address}</div></div></div>
        <div style={{ textAlign: 'right' }}><div className="doc-kind">{d.kind === 'proposal' ? 'Proposal' : 'Invoice'}</div><b className="num">{d.number}</b><div style={{ fontSize: 12, opacity: .6 }}>Issued {dateStr(d.issue_date)}{d.due_date ? ` · ${d.kind === 'proposal' ? 'Valid until' : 'Due'} ${dateStr(d.due_date)}` : ''}</div></div></div>
      <div className="doc-to"><span>Prepared for</span><b>{c ? fullName(c) : 'Client'}</b>{c?.company && <div>{c.company}</div>}{c?.email && <div style={{ opacity: .6 }}>{c.email}</div>}</div>
      <h1 className="doc-title">{d.title}</h1>
      {d.intro && <p className="doc-intro">{d.intro}</p>}
      <table className="doc-items"><thead><tr><th>Description</th><th>Qty</th><th>Price</th><th>Amount</th></tr></thead><tbody>
        {d.items.filter(i => i.description || i.price).map(i => <tr key={i.id}><td>{i.description}</td><td>{i.qty}</td><td>{cur(i.price, d.currency)}</td><td>{cur(i.qty * i.price, d.currency)}</td></tr>)}
      </tbody></table>
      <div className="doc-totals"><div><span>Subtotal</span><span>{cur(t.sub, d.currency)}</span></div>{t.disc > 0 && <div><span>Discount</span><span>−{cur(t.disc, d.currency)}</span></div>}{d.tax_rate > 0 && <div><span>VAT ({d.tax_rate}%)</span><span>{cur(t.tax, d.currency)}</span></div>}<div className="g"><span>Total</span><span>{cur(t.total, d.currency)}</span></div></div>
      {d.terms && <div className="doc-terms"><b>Terms</b><p>{d.terms}</p></div>}
      {d.kind === 'invoice' && st.payment_details && d.status !== 'paid' && <div className="doc-terms"><b>How to pay</b><p>{st.payment_details}</p></div>}
      <div className="doc-act">
        {d.kind === 'proposal' && (d.status === 'accepted' ? <div className="doc-done"><LuCircleCheck />Accepted by {d.accepted_name} on {dateStr(d.accepted_at, true)}. Thank you!</div>
          : d.status === 'declined' ? <div className="doc-done" style={{ color: '#b54' }}>This proposal was declined.</div>
            : d.status === 'void' ? <div className="doc-done">This proposal has been withdrawn.</div>
              : <div className="stack" style={{ gap: 10 }}><b>Accept this proposal</b>
                <input className="doc-in" placeholder="Type your full name" value={name} onChange={e => setName(e.target.value)} />
                <label className="row" style={{ fontSize: 13, cursor: 'pointer', color: '#4b443a' }}><input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} />I agree to the scope, price and terms above.</label>
                {err && <div className="err">{err}</div>}
                <div className="row"><button className="doc-btn" onClick={accept}><LuCheck />Accept proposal</button><button className="doc-btn ghost" onClick={decline}>Decline</button></div></div>)}
        {d.kind === 'invoice' && (d.status === 'paid' ? <div className="doc-done"><LuCircleCheck />Paid on {dateStr(d.paid_at)}. Thank you!</div>
          : d.status === 'void' ? <div className="doc-done">This invoice has been cancelled.</div>
            : <div className="row wrap"><button className="doc-btn" onClick={() => !live ? s.toast('Card payments connect to Stripe in the Supabase step') : s.publicFetch('create-checkout', { body: { token } }).then(r => { if (r?.url) location.href = r.url; }).catch(e => setErr(e.message))}><LuCreditCard />Pay {cur(t.total, d.currency)}</button><span style={{ fontSize: 12.5, color: '#6b6357' }}>Secure card payment by Stripe</span>{err && <div className="err">{err}</div>}</div>)}
      </div>
    </div>
  </PublicShell>;
}
