import { useState, type FormEvent } from 'react';
import { api } from '../api';
import type { Me } from '../App';

export default function Login({ onLogin }: { onLogin: (m: Me) => void }) {
  const [username, setU] = useState('');
  const [password, setP] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setErr('');
    try { const r = await api<{ user: Me }>('/auth/login', { body: { username, password } }); onLogin(r.user); }
    catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  return (
    <main style={{ minHeight: '100%', background: 'var(--surface-warm)', display: 'flex', flexDirection: 'column', padding: '40px 24px 24px', maxWidth: 440, margin: '0 auto' }}>
      <img src="/brand/spice-route-stacked.svg" alt="Spice Route, Cookbook by Aupee" style={{ width: 170, alignSelf: 'center' }} />
      <h1 style={{ margin: '28px 0 4px', fontSize: 26, fontWeight: 800 }}>Welcome back</h1>
      <p className="muted" style={{ margin: '0 0 20px' }}>Sign in to your cookbook.</p>
      <form onSubmit={submit} className="stack" style={{ gap: 14 }}>
        <label className="field">Username<input className="input" autoComplete="username" autoCapitalize="none" value={username} onChange={(e) => setU(e.target.value)} required /></label>
        <div className="field"><label htmlFor="pw">Password</label>
          <span className="search" style={{ paddingRight: 4 }}>
            <input id="pw" type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setP(e.target.value)} required />
            <button type="button" className="btn quiet" style={{ minHeight: 40 }} onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
          </span>
        </div>
        {err && <div className="banner danger" role="alert">{err}</div>}
        <button className="btn primary block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p className="muted" style={{ fontSize: 13, textAlign: 'center', marginTop: 16 }}>Accounts are made by the admin. Forgot your password? Ask the admin to reset it.</p>
      <div style={{ flex: 1 }} />
      <div className="road" aria-hidden="true" />
    </main>
  );
}
