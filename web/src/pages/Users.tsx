import { useState } from 'react';
import { api } from '../api';
import { Icon } from '../components/Icon';
import { TopBar, Spinner, Sheet, useToast, useAsync } from '../components/ui';
import { useMe } from '../App';

export default function Users() {
  const { me } = useMe();
  const toast = useToast();
  const { data, reload } = useAsync(() => api('/admin/users'), []);
  const [adding, setAdding] = useState(false);
  const [resetFor, setResetFor] = useState<any>(null);
  if (!data) return <Spinner />;
  return (
    <main className="screen">
      <TopBar title="Users" back="/more" right={<button className="icon-btn" aria-label="Add user" onClick={() => setAdding(true)}><Icon name="plus" /></button>} />
      <p className="muted" style={{ marginTop: 0 }}>Each user has a private recipe book. Ingredients and prices are shared.</p>
      {data.items.map((u: any) => (
        <div key={u.id} className="list-row" style={{ flexWrap: 'wrap' }}>
          <div style={{ flex: 1 }}><b>{u.name}</b> <span className="muted">@{u.username} · {u.role} · {u.recipes} recipes{u.disabled ? ' · disabled' : ''}</span></div>
          <button className="btn quiet" style={{ minHeight: 36 }} onClick={() => setResetFor(u)}>Reset password</button>
          {u.id !== me?.id && <button className="btn quiet" style={{ minHeight: 36 }} onClick={async () => { await api(`/admin/users/${u.id}`, { method: 'PUT', body: { disabled: !u.disabled } }); reload(); }}>{u.disabled ? 'Enable' : 'Disable'}</button>}
        </div>
      ))}
      {adding && <UserForm onClose={() => setAdding(false)} onSaved={() => { setAdding(false); reload(); toast('User added'); }} />}
      {resetFor && <ResetForm u={resetFor} onClose={() => setResetFor(null)} onSaved={() => { setResetFor(null); toast('Password changed · they need to sign in again'); }} />}
    </main>
  );
}

function UserForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ username: '', name: '', password: '', role: 'cook' });
  const [err, setErr] = useState('');
  return (
    <Sheet title="Add a user" onClose={onClose}>
      <div className="stack" style={{ gap: 10 }}>
        <label className="field">Name<input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label className="field">Username<input className="input" autoCapitalize="none" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} /></label>
        <label className="field">Password (8+ characters)<input className="input" type="password" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        <label className="field">Role<select className="select" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}><option value="cook">Cook</option><option value="admin">Admin</option></select></label>
        {err && <div className="banner danger">{err}</div>}
        <button className="btn primary block" onClick={async () => { try { await api('/admin/users', { body: f }); onSaved(); } catch (e: any) { setErr(e.message); } }}>Add user</button>
      </div>
    </Sheet>
  );
}
function ResetForm({ u, onClose, onSaved }: { u: any; onClose: () => void; onSaved: () => void }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  return (
    <Sheet title={`New password for ${u.name}`} onClose={onClose}>
      <label className="field">Password (8+ characters)<input className="input" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
      {err && <div className="banner danger" style={{ marginTop: 10 }}>{err}</div>}
      <button className="btn primary block" style={{ marginTop: 12 }} onClick={async () => { try { await api(`/admin/users/${u.id}`, { method: 'PUT', body: { password: pw } }); onSaved(); } catch (e: any) { setErr(e.message); } }}>Change password</button>
    </Sheet>
  );
}
