import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, taka } from '../api';
import { Icon } from '../components/Icon';
import { Spinner, Empty, Sheet, useAsync } from '../components/ui';

export const shopDay = (d: string | null) => {
  if (!d) return 'No date';
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const dd = new Date(d); dd.setHours(0, 0, 0, 0);
  const diff = Math.round((dd.getTime() - today.getTime()) / 86400000);
  if (diff === 0) return 'Today'; if (diff === 1) return 'Tomorrow'; if (diff < 0) return `${-diff} day${diff < -1 ? 's' : ''} ago`;
  return dd.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
};

export default function Shopping() {
  const nav = useNavigate();
  const { data } = useAsync(() => api('/shopping'), []);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const open = data?.items.filter((s: any) => s.status === 'open') ?? [];
  const done = data?.items.filter((s: any) => s.status === 'done') ?? [];
  const due = open.filter((s: any) => s.shop_date && new Date(s.shop_date).getTime() <= Date.now() + 86400000);
  return (
    <main className="screen">
      <header className="between" style={{ padding: '14px 0 8px' }}><h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Shopping</h1><button className="btn secondary" style={{ minHeight: 40 }} onClick={() => setCreating(true)}><Icon name="plus" size={18} />List</button></header>
      {due.map((s: any) => <div key={s.id} className="banner suggest" style={{ marginBottom: 8 }}><Icon name="bell" size={18} />Shopping for {s.name}: {shopDay(s.shop_date).toLowerCase()}</div>)}
      {!data ? <Spinner /> : !data.items.length ? <Empty title="No shopping lists">Make one from a cook list, or start a plain list.</Empty> : null}
      {open.map((s: any) => (
        <Link key={s.id} to={`/shopping/${s.id}`} className="panel" style={{ display: 'block', marginBottom: 10 }}>
          <div className="between"><b style={{ fontSize: 17 }}>{s.name}</b><span className="muted" style={{ fontSize: 14 }}>{shopDay(s.shop_date)}</span></div>
          <div className="muted" style={{ fontSize: 14 }}>{s.total - s.got} left to buy of {s.total}{s.amount ? ` · ≈ ${taka(s.amount)}` : ''}</div>
          <div style={{ height: 6, borderRadius: 3, background: 'var(--pole)', marginTop: 8, overflow: 'hidden' }}><div style={{ width: `${s.total ? (s.got / s.total) * 100 : 0}%`, height: '100%', background: 'var(--ok)' }} /></div>
        </Link>
      ))}
      {done.length > 0 && <><div className="eyebrow" style={{ margin: '22px 0 8px' }}>Done</div>
        {done.map((s: any) => <Link key={s.id} to={`/shopping/${s.id}`} className="list-row"><span style={{ flex: 1 }}><b>{s.name}</b><div className="muted" style={{ fontSize: 13 }}>Done {new Date(s.done_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} · {s.total} items</div></span><b className="num">{taka(s.amount)}</b></Link>)}</>}
      {creating && <Sheet title="New shopping list" onClose={() => setCreating(false)}>
        <label className="field">Name<input className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Weekly bazar" /></label>
        <button className="btn primary block" style={{ marginTop: 12 }} onClick={async () => { const r = await api('/shopping', { body: { name } }); nav(`/shopping/${r.id}`); }}>Create</button>
      </Sheet>}
    </main>
  );
}
