import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, taka } from '../api';
import { Icon } from '../components/Icon';
import { TopBar, Spinner, Sheet, useToast, useAsync } from '../components/ui';
import { shopDay } from './Shopping';

const qtyLabel = (i: any) => (i.qty != null ? `${Math.round(i.qty * 100) / 100} ${i.unit === 'pc' ? (i.qty > 1 ? 'pcs' : 'pc') : i.unit ?? ''}`.trim() : '');

export default function ShoppingList() {
  const { id } = useParams();
  const toast = useToast();
  const { data: s, reload, setData } = useAsync(() => api(`/shopping/${id}`), [id]);
  const [adding, setAdding] = useState('');
  const [pricing, setPricing] = useState<any>(null);
  if (!s) return <Spinner />;
  const left = s.items.filter((i: any) => !i.done);
  const est = s.items.reduce((a: number, i: any) => a + (i.actual_price ?? i.est_price ?? 0), 0);
  const day = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  async function toggle(i: any) {
    setData({ ...s, items: s.items.map((x: any) => (x.id === i.id ? { ...x, done: !x.done } : x)) });
    await api(`/shopping/${id}/items/${i.id}`, { method: 'PUT', body: { done: !i.done } });
    if (!i.done && i.ingredient_id) setPricing(i);
  }
  async function setDate(d: string) { await api(`/shopping/${id}`, { method: 'PUT', body: { shop_date: d } }); reload(); }
  function share() {
    const text = `${s.name}${s.shop_date ? ` (${shopDay(s.shop_date)})` : ''}\n` + left.map((i: any) => `☐ ${i.text}${qtyLabel(i) ? ' · ' + qtyLabel(i) : ''}`).join('\n') + `\n\nSpice Route`;
    if (navigator.share) navigator.share({ title: s.name, text }).catch(() => {});
    else navigator.clipboard.writeText(text).then(() => toast('List copied. Paste it in WhatsApp.'));
  }
  return (
    <main className="screen" style={{ paddingBottom: 170 }}>
      <TopBar title={s.name} back="/shopping" right={s.cook_list_id ? <Link className="btn quiet" to={`/cook/${s.cook_list_id}`}>cook list</Link> : undefined} />
      {s.status === 'done' ? <div className="banner ok">✓ Shopping done {new Date(s.done_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}. <button className="btn quiet" style={{ minHeight: 30 }} onClick={async () => { await api(`/shopping/${id}/reopen`, { method: 'POST' }); reload(); }}>Reopen</button></div> : <>
        {s.shop_date && <div className="banner suggest"><Icon name="bell" size={18} />Reminder: {shopDay(s.shop_date).toLowerCase()}</div>}
        <div className="field" style={{ marginTop: 12 }}>I'll shop on</div>
        <div className="chips" style={{ marginTop: 8 }}>
          {[['Today', day(0)], ['Tomorrow', day(1)]].map(([t, d]) => <button key={t} className="chip" aria-pressed={s.shop_date === d} onClick={() => setDate(d)}>{t}</button>)}
          <input className="input" type="date" style={{ width: 170, minHeight: 36 }} value={s.shop_date ?? ''} onChange={(e) => setDate(e.target.value)} aria-label="Shopping date" />
        </div>
      </>}
      <div style={{ marginTop: 10 }}>
        {s.items.map((i: any) => (
          <label key={i.id} className="list-row">
            <input type="checkbox" className="check" checked={i.done} onChange={() => toggle(i)} />
            <span style={{ flex: 1, textDecoration: i.done ? 'line-through' : 'none', color: i.done ? 'var(--line-strong)' : undefined }}><b>{i.text}</b>{i.name_banglish && <span className="muted"> · {i.name_banglish}</span>} <span className="muted">{qtyLabel(i)}</span></span>
            <b className="num" style={{ color: i.done ? 'var(--line-strong)' : undefined }}>{i.actual_price != null ? taka(i.actual_price) : i.est_price != null ? `≈ ${taka(i.est_price)}` : ''}</b>
          </label>
        ))}
      </div>
      <form className="row" style={{ marginTop: 10 }} onSubmit={async (e) => { e.preventDefault(); if (!adding.trim()) return; await api(`/shopping/${id}/items`, { body: { text: adding } }); setAdding(''); reload(); }}>
        <input className="input" placeholder="Add an item (e.g. 2 dozen eggs)" value={adding} onChange={(e) => setAdding(e.target.value)} aria-label="Add an item" />
        <button className="btn secondary" style={{ minHeight: 48 }}>Add</button>
      </form>
      <div className="between" style={{ paddingTop: 14, fontSize: 16 }}><b>{left.length} left to buy</b><b>≈ {taka(est)}</b></div>
      <p className="muted" style={{ fontSize: 13 }}>Tick an item to enter what you paid; it becomes that ingredient's price.</p>
      {s.status !== 'done' && <div className="bottom-actions">
        <button className="btn secondary" onClick={share}><Icon name="share" size={20} />Share list</button>
        <button className="btn primary" onClick={async () => { const r = await api(`/shopping/${id}/done`, { method: 'POST' }); toast(`Shopping done${r.prices_updated ? ` · ${r.prices_updated} price${r.prices_updated > 1 ? 's' : ''} updated` : ''}`); reload(); }}>Mark done</button>
      </div>}
      {pricing && <PriceSheet item={pricing} listId={Number(id)} onClose={() => { setPricing(null); reload(); }} />}
    </main>
  );
}

function PriceSheet({ item, listId, onClose }: { item: any; listId: number; onClose: () => void }) {
  const [price, setPrice] = useState('');
  const [qty, setQty] = useState(String(item.qty ?? ''));
  return (
    <Sheet title={`What did ${item.text} cost?`} onClose={onClose}>
      <div className="row">
        <label className="field" style={{ flex: 1 }}>Paid (৳)<input className="input num" autoFocus inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} /></label>
        <label className="field" style={{ width: 110 }}>For ({item.unit === 'pc' ? 'pcs' : item.unit})<input className="input num" inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} /></label>
      </div>
      <button className="btn primary block" style={{ marginTop: 12 }} disabled={!price} onClick={async () => { await api(`/shopping/${listId}/items/${item.id}`, { method: 'PUT', body: { actual_price: Number(price), qty: Number(qty) || item.qty } }); onClose(); }}>Save price</button>
      <button className="btn quiet block" onClick={onClose}>Skip</button>
    </Sheet>
  );
}
