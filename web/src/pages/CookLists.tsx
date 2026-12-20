import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Icon } from '../components/Icon';
import { Spinner, Empty, Sheet, Stepper, useAsync } from '../components/ui';

export default function CookLists() {
  const nav = useNavigate();
  const { data } = useAsync(() => api('/cook-lists'), []);
  const [creating, setCreating] = useState(false);
  const [f, setF] = useState({ name: '', date: '', guests: 6 });
  const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : 'No date');
  const open = data?.items.filter((l: any) => l.status !== 'done') ?? [];
  const done = data?.items.filter((l: any) => l.status === 'done') ?? [];
  return (
    <main className="screen">
      <header className="between" style={{ padding: '14px 0 8px' }}><h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Cook lists</h1><button className="btn primary" style={{ minHeight: 40 }} onClick={() => setCreating(true)}><Icon name="plus" size={18} />New</button></header>
      {!data ? <Spinner /> : !data.items.length ? <Empty title="No cook lists yet">Plan a dinner: pick a date and guests, then add recipes.</Empty> : null}
      {open.map((l: any) => (
        <Link key={l.id} to={`/cook/${l.id}`} className="panel" style={{ display: 'block', marginBottom: 10 }}>
          <div className="between"><b style={{ fontSize: 18 }}>{l.name}</b><span className="pill suggest" style={{ textTransform: 'capitalize' }}>{l.status}</span></div>
          <div className="muted" style={{ fontSize: 14, marginTop: 2 }}>{fmt(l.date)} · {l.guests} guests · {l.recipes} recipes</div>
          {l.titles?.length > 0 && <div style={{ fontSize: 14, marginTop: 6 }}>{l.titles.slice(0, 5).join(' · ')}{l.titles.length > 5 ? '…' : ''}</div>}
        </Link>
      ))}
      {done.length > 0 && <><div className="eyebrow" style={{ margin: '22px 0 8px' }}>Done</div>
        {done.map((l: any) => <Link key={l.id} to={`/cook/${l.id}`} className="list-row"><span style={{ flex: 1 }}><b>{l.name}</b><div className="muted" style={{ fontSize: 13 }}>{fmt(l.date)} · {l.guests} guests · {l.recipes} recipes</div></span><span className="pill ok">✓ cooked</span></Link>)}</>}
      {creating && (
        <Sheet title="New cook list" onClose={() => setCreating(false)}>
          <div className="stack" style={{ gap: 12 }}>
            <label className="field">Name<input className="input" autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Christmas dinner" /></label>
            <label className="field">Date<input className="input" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
            <div className="between"><span className="field">Guests</span><Stepper value={f.guests} onChange={(g) => setF({ ...f, guests: g })} label="Guests" unit="guests" /></div>
            <button className="btn primary block" disabled={!f.name.trim()} onClick={async () => { const r = await api('/cook-lists', { body: { ...f, date: f.date || null } }); nav(`/cook/${r.id}`); }}>Create</button>
          </div>
        </Sheet>
      )}
    </main>
  );
}
