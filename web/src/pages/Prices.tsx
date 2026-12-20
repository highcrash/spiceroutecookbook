import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api, taka } from '../api';
import { Icon } from '../components/Icon';
import { TopBar, Spinner, useToast, useAsync } from '../components/ui';
import { useMe } from '../App';

export default function Prices() {
  const { me } = useMe();
  const toast = useToast();
  const { data, reload } = useAsync(() => api('/prices'), []);
  useEffect(() => { if (!data?.running) return; const t = setInterval(reload, 5000); return () => clearInterval(t); }, [data?.running]);
  if (!data) return <Spinner />;
  const admin = me?.role === 'admin';
  const total = data.stores.reduce((a: number, s: any) => a + s.products, 0);
  return (
    <main className="screen">
      <TopBar title="Ingredient prices" back="/more" />
      <p className="muted" style={{ marginTop: 0 }}>Prices come from {data.stores.length} Bangladeshi supermarkets ({total.toLocaleString('en-IN')} products). Each ingredient uses the everyday price of its matching products; your own purchases and entries win.</p>
      {data.running ? (
        <div className="banner suggest"><span className="spinner" style={{ width: 18, height: 18, margin: 0, borderWidth: 2 }} />Updating: {data.running.store === 'pricing' ? 'working out ingredient prices' : data.running.store} · {data.running.done.length} store{data.running.done.length === 1 ? '' : 's'} done. This takes about an hour.</div>
      ) : admin && <button className="btn primary block" onClick={async () => { try { await api('/prices/refresh', { body: {} }); toast('Price update started'); reload(); } catch (e: any) { toast(e.message); } }}><Icon name="refresh" size={20} />Update prices now</button>}
      {admin && <label className="row" style={{ minHeight: 52, borderBottom: '1px solid var(--pole)', marginTop: 8 }}><input type="checkbox" className="check" checked={data.weekly} onChange={async (e) => { await api('/prices/settings', { method: 'PUT', body: { weekly: e.target.checked } }); reload(); }} /> Update automatically every Sunday morning</label>}

      <h2 className="h2">Stores</h2>
      {data.stores.map((s: any) => (
        <div key={s.id} className="list-row"><span style={{ flex: 1 }}><b>{s.name}</b><div className="muted" style={{ fontSize: 13 }}>{s.products.toLocaleString('en-IN')} products{s.last_run ? ` · last update ${new Date(s.last_run.started_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}${s.last_run.status === 'failed' ? ' (failed, old prices kept)' : ''}` : s.seen ? ` · data from ${new Date(s.seen).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : ''}</div></span></div>
      ))}
      <h2 className="h2">Recent price changes</h2>
      {data.changes.length === 0 && <p className="muted">No changes in the last 30 days.</p>}
      {data.changes.map((c: any, i: number) => (
        <Link key={i} to={`/ingredient/${c.ingredient_id}`} className="list-row"><b style={{ flex: 1 }}>{c.name_en}</b><span className="muted num">{taka(c.before)} → </span><b className="num" style={{ color: c.price > c.before ? 'var(--danger)' : 'var(--ok)' }}>{taka(c.price)}/{c.price_base}</b></Link>
      ))}
    </main>
  );
}
