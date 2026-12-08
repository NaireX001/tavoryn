import React, { useState } from 'react';
import { useStore } from '../data/store';
import { TavorynMark } from '../ui/kit';

function Art() {
  return <div className="auth-art">
    <div className="row" style={{ gap: 12 }}><span style={{ width: 46, display: 'inline-flex' }}><TavorynMark /></span><b style={{ font: '600 16px var(--f-head)', letterSpacing: '.24em' }}>TAVORYN</b></div>
    <div className="floaters" aria-hidden="true">
      <div className="fl" style={{ right: '12%', top: '22%' }}><span>Pipeline value</span><b className="num">£48.6k</b></div>
      <div className="fl" style={{ right: '28%', top: '46%', animationDelay: '-2s' }}><span>Won this month</span><b className="num" style={{ color: 'var(--good)' }}>+£12.4k</b></div>
      <div className="fl" style={{ right: '8%', top: '64%', animationDelay: '-4s' }}><span>New leads · 30 days</span><b className="num">27</b></div>
    </div>
    <div style={{ display: 'grid', gap: 14, position: 'relative' }}>
      <h1>Every lead, <em>all the way</em> to a client.</h1>
      <p className="muted" style={{ maxWidth: 420, margin: 0 }}>TAVORYN's own CRM for leads, pipelines, tasks and the team. We Build Digital Possibilities.</p>
    </div>
  </div>;
}

export function Login() {
  const s = useStore();
  const [email, setEmail] = useState(s.mode === 'demo' ? 'admin@tavoryn.com' : '');
  const [pw, setPw] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [sent, setSent] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { await s.signIn(email.trim(), pw); } catch (x: any) { setErr(x.message || 'Could not sign in'); }
    setBusy(false);
  };
  const reset = async () => {
    if (!email.trim()) { setErr('Enter your email first, then click “Forgot password”.'); return; }
    try { await s.adapter.resetPassword(email.trim()); setSent(true); setErr(''); } catch (x: any) { setErr(x.message); }
  };
  return <div className="auth">
    <Art />
    <div className="auth-form">
      <form className="auth-card rise" onSubmit={submit}>
        <div><p className="muted" style={{ margin: '0 0 6px', font: '600 11px var(--f-head)', letterSpacing: '.16em', textTransform: 'uppercase', color: 'var(--accent)' }}>TAVORYN CRM</p><h2>Sign in to your workspace</h2></div>
        {s.mode === 'demo' && <div className="demo-pill"><b>Demo mode.</b> No database is connected yet, so any password works and you'll see sample data.</div>}
        <label className="field"><span>Email</span><input className="input" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label className="field"><span>Password</span><input className="input" type="password" autoComplete="current-password" required={s.mode === 'live'} value={pw} onChange={e => setPw(e.target.value)} placeholder={s.mode === 'demo' ? 'Anything works in demo mode' : ''} /></label>
        {err && <div className="err">{err}</div>}
        {sent && <div className="demo-pill">Check your inbox for a link to reset your password.</div>}
        <button className="btn primary" style={{ height: 44 }} disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        {s.mode === 'live' && <button type="button" className="btn ghost" onClick={reset}>Forgot password?</button>}
        <p className="faint" style={{ fontSize: 12, margin: 0 }}>Team accounts are created by an admin. No public sign-up.</p>
      </form>
    </div>
  </div>;
}

export function SetPassword() {
  const s = useStore(); const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.length < 8) return setErr('Use at least 8 characters.');
    if (pw !== pw2) return setErr("The passwords don't match.");
    setBusy(true); try { await s.setPassword(pw); } catch (x: any) { setErr(x.message); } setBusy(false);
  };
  return <div className="auth"><Art /><div className="auth-form"><form className="auth-card rise" onSubmit={submit}>
    <h2>Set your password</h2><p className="muted" style={{ margin: 0 }}>Welcome to TAVORYN CRM. Choose a password to finish setting up your account.</p>
    <label className="field"><span>New password</span><input className="input" type="password" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} /></label>
    <label className="field"><span>Confirm password</span><input className="input" type="password" autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)} /></label>
    {err && <div className="err">{err}</div>}
    <button className="btn primary" style={{ height: 44 }} disabled={busy}>Save and continue</button>
  </form></div></div>;
}
