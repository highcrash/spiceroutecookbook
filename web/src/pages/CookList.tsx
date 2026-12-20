import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, taka } from '../api';
import { Icon } from '../components/Icon';
import { TopBar, Spinner, Sheet, Stepper, useToast, useAsync } from '../components/ui';

/** Recipe colours along the brand gradient route-blue -> route-violet -> route-pink (SRD FR-C4). */
export function routeColor(i: number, n: number): string {
  const stops = [[0x51, 0x70, 0xff], [0xa7, 0x6b, 0xe1], [0xff, 0x66, 0xc4]];
  const t = n <= 1 ? 0 : i / (n - 1);
  const seg = t < 0.5 ? 0 : 1, f = t < 0.5 ? t * 2 : (t - 0.5) * 2;
  const c = stops[seg].map((v, k) => Math.round(v + (stops[seg + 1][k] - v) * f));
  return `rgb(${c.join(',')})`;
}

export default function CookList() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const { data: l, reload, setData } = useAsync(() => api(`/cook-lists/${id}`), [id]);
  const [tab, setTab] = useState<'rec' | 'ing' | 'cost'>('rec');
  const [ing, setIng] = useState<any>(null);
  const [cost, setCost] = useState<any>(null);
  const [picking, setPicking] = useState(false);
  const [editing, setEditing] = useState(false);
  const [shopSheet, setShopSheet] = useState(false);

  useEffect(() => { if (tab === 'ing') api(`/cook-lists/${id}/ingredients`).then(setIng); if (tab === 'cost') api(`/cook-lists/${id}/cost`).then(setCost); }, [tab, id, l]);
  if (!l) return <Spinner />;
  const colors = new Map(l.items.map((it: any, i: number) => [it.id, routeColor(i, l.items.length)]));
  async function setServings(it: any, s: number) {
    setData({ ...l, items: l.items.map((x: any) => (x.id === it.id ? { ...x, servings: s } : x)) });
    await api(`/cook-lists/${id}/items/${it.id}`, { method: 'PUT', body: { servings: s } });
  }
  async function removeItem(it: any) { await api(`/cook-lists/${id}/items/${it.id}`, { method: 'DELETE' }); reload(); }
  async function togglePantry(row: any) {
    setIng({ ...ing, rows: ing.rows.map((r: any) => (r.ingredient_id === row.ingredient_id ? { ...r, in_pantry: !r.in_pantry } : r)) });
    await api(`/cook-lists/${id}/pantry`, { method: 'PUT', body: { ingredient_id: row.ingredient_id, in_pantry: !row.in_pantry } });
  }
  const fmtDate = l.date ? new Date(l.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : 'No date';
  const tabBtn = (k: typeof tab, label: string) => <button role="tab" aria-selected={tab === k} onClick={() => setTab(k)} style={{ height: 44, border: 0, borderBottom: `3px solid ${tab === k ? 'var(--spice-red)' : 'transparent'}`, background: 'none', fontWeight: 700, color: tab === k ? 'var(--ink)' : 'var(--ink-muted)', cursor: 'pointer' }}>{label}</button>;
  const toBuy = ing?.rows.filter((r: any) => !r.in_pantry).length ?? 0;

  return (
    <main className="screen" style={{ paddingBottom: 170 }}>
      <TopBar title="Cook list" back="/cook" right={<span className="pill suggest" style={{ textTransform: 'capitalize', marginRight: 8 }}>{l.status}</span>} />
      <h1 className="h1" style={{ fontSize: 28, marginTop: 0 }}>{l.name}</h1>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <button className="chip" onClick={() => setEditing(true)}>{fmtDate}</button>
        <button className="chip" onClick={() => setEditing(true)}>{l.guests} guests <Icon name="edit" size={14} /></button>
        {l.shopping?.[0] && <Link className="chip" to={`/shopping/${l.shopping[0].id}`}><Icon name="basket" size={16} />Shopping list</Link>}
      </div>
      <div role="tablist" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', borderBottom: '1px solid var(--pole)', marginTop: 12 }}>{tabBtn('rec', 'Recipes')}{tabBtn('ing', 'Ingredients')}{tabBtn('cost', 'Cost & kcal')}</div>

      {tab === 'rec' && <>
        {l.items.length === 0 && <p className="muted" style={{ marginTop: 16 }}>No recipes yet. Add what you'll cook.</p>}
        {l.items.map((it: any) => (
          <div key={it.id} className="row" style={{ padding: '12px 0', borderBottom: '1px solid var(--pole)' }}>
            <span style={{ width: 12, height: 44, borderRadius: 3, background: colors.get(it.id) as string, flexShrink: 0 }} />
            <Link to={`/recipe/${it.recipe_id}`} style={{ flex: 1, minWidth: 0 }}><b>{it.title}</b><div className="muted" style={{ fontSize: 13 }}>{it.yield_kind === 'quantity' ? `makes ${it.yield_qty}${it.yield_unit ?? ''}` : `serves ${it.yield_qty}`} · ×{Math.round((it.servings / it.yield_qty) * 10) / 10}</div></Link>
            <Stepper value={it.servings} onChange={(s) => setServings(it, s)} label={`Servings for ${it.title}`} unit="" small />
            <button className="icon-btn" aria-label={`Remove ${it.title}`} style={{ color: 'var(--danger)', width: 36 }} onClick={() => removeItem(it)}><Icon name="trash" size={18} /></button>
          </div>
        ))}
        <button className="btn secondary block" style={{ marginTop: 12, borderStyle: 'dashed' }} onClick={() => setPicking(true)}><Icon name="plus" size={20} />Add recipes</button>
        {l.status !== 'done' && l.items.length > 0 && <button className="btn quiet" style={{ marginTop: 8 }} onClick={async () => { await api(`/cook-lists/${id}/done`, { method: 'POST' }); toast('Marked as cooked · added to each recipe\'s history'); reload(); }}>Mark all cooked</button>}
        <button className="btn quiet" onClick={async () => { const r = await api(`/cook-lists/${id}/duplicate`, { method: 'POST' }); nav(`/cook/${r.id}`); }}>Duplicate this list</button>
      </>}

      {tab === 'ing' && (!ing ? <Spinner /> : <>
        <p className="muted" style={{ fontSize: 13, margin: '10px 0 2px' }}>Tick what you need to buy. Untick what is already in the pantry.</p>
        {ing.rows.map((r: any) => (
          <div key={r.ingredient_id} style={{ padding: '12px 0', borderBottom: '1px solid var(--pole)' }}>
            <label className="row" style={{ minHeight: 32 }}>
              <input type="checkbox" className="check" checked={!r.in_pantry} onChange={() => togglePantry(r)} aria-label={`Buy ${r.name}`} />
              <span style={{ flex: 1 }}><b>{r.name}</b>{r.banglish && <span className="muted" style={{ fontSize: 14 }}> · {r.banglish}</span>}</span>
              <b className="num">{r.estimated ? '≈ ' : ''}{r.practical.big}</b>
            </label>
            <div style={{ display: 'flex', gap: 2, height: 10, borderRadius: 4, overflow: 'hidden', margin: '6px 0 0 32px' }} aria-hidden="true">
              {r.segments.map((s: any) => <span key={s.item_id} style={{ flex: s.g, background: colors.get(s.item_id) as string }} />)}
            </div>
            <div className="muted" style={{ margin: '5px 0 0 32px', fontSize: 12 }}>{r.segments.map((s: any) => `${s.title} ${s.estimated ? '≈ ' : ''}${s.text}`).join(' · ')}{r.practical.sub ? ` · ${r.practical.sub}` : ''}</div>
          </div>
        ))}
        {ing.unconverted.length > 0 && <div className="banner suggest" style={{ marginTop: 10 }}>Also needed (no weight known): {ing.unconverted.map((u: any) => u.text).join(', ')}</div>}
      </>)}

      {tab === 'cost' && (!cost ? <Spinner /> : <>
        <div className="grid2" style={{ marginTop: 12 }}>
          <div className="panel" style={{ background: 'var(--road)', color: '#fff' }}><div className="eyebrow" style={{ color: 'var(--road-dash)' }}>Total</div><div style={{ fontSize: 26, fontWeight: 800 }}>≈ {taka(cost.cost)}</div><div style={{ fontSize: 13, color: '#e9e4dc' }}>{taka(cost.cost_per_guest)} a guest</div></div>
          <div className="panel"><div className="eyebrow">Energy</div><div style={{ fontSize: 26, fontWeight: 800 }}>≈ {cost.kcal_per_guest.toLocaleString('en-IN')}</div><div className="muted" style={{ fontSize: 13 }}>kcal a guest</div></div>
        </div>
        {cost.rows.map((c: any) => <div key={c.item_id} className="row" style={{ padding: '12px 0', borderBottom: '1px solid var(--pole)' }}><span style={{ width: 10, height: 10, borderRadius: 2, background: colors.get(c.item_id) as string }} /><b style={{ flex: 1 }}>{c.title}</b><span className="muted">{c.kcal_per_serving ? `${c.kcal_per_serving} kcal` : ''}</span><b className="num" style={{ minWidth: 76, textAlign: 'right' }}>{taka(c.cost)}</b></div>)}
        {cost.unpriced.length > 0 && <p className="muted" style={{ fontSize: 12 }}>No price yet for: {cost.unpriced.join(', ')}.</p>}
      </>)}

      <div className="bottom-actions">
        <button className="btn secondary" disabled={!l.items.length} onClick={() => setShopSheet(true)}>Send to shopping</button>
        <Link className="btn primary" to={`/cook/${id}/start`} aria-disabled={!l.items.length}><Icon name="chef" size={20} />Start cooking</Link>
      </div>
      {picking && <PickRecipes list={l} onClose={() => { setPicking(false); reload(); }} />}
      {editing && <EditList l={l} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); reload(); }} />}
      {shopSheet && <ShopSheet listId={Number(id)} toBuy={toBuy} onClose={() => setShopSheet(false)} onDone={(sid) => nav(`/shopping/${sid}`)} />}
    </main>
  );
}

function PickRecipes({ list, onClose }: { list: any; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [items, setItems] = useState<any[]>([]);
  const [added, setAdded] = useState<Set<number>>(new Set(list.items.map((i: any) => i.recipe_id)));
  useEffect(() => { const t = setTimeout(() => api(`/recipes?q=${encodeURIComponent(q)}`).then((r) => setItems(r.items)), 200); return () => clearTimeout(t); }, [q]);
  return (
    <Sheet title="Add recipes" onClose={onClose}>
      <label className="search"><Icon name="search" size={20} /><input autoFocus placeholder="Search your book" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search recipes" /></label>
      <div style={{ marginTop: 6 }}>
        {items.filter((r) => !r.is_placeholder).map((r) => {
          const on = added.has(r.id);
          return (
            <button key={r.id} className="list-row" style={{ width: '100%', border: 0, borderBottom: '1px solid var(--pole)', background: 'none', textAlign: 'left', cursor: 'pointer' }} disabled={on}
              onClick={async () => { await api(`/cook-lists/${list.id}/items`, { body: { recipe_id: r.id } }); setAdded(new Set([...added, r.id])); }}>
              <span style={{ flex: 1 }}><b>{r.title}</b><div className="muted" style={{ fontSize: 13 }}>{r.yield_kind === 'quantity' ? `makes ${r.yield_qty}${r.yield_unit ?? ''}` : `serves ${r.yield_qty}`}{r.labels?.length ? ` · ${r.labels.join(', ')}` : ''}</div></span>
              {on ? <span className="pill ok">✓ added</span> : <Icon name="plus" size={20} />}
            </button>
          );
        })}
      </div>
      <button className="btn primary block" style={{ marginTop: 12 }} onClick={onClose}>Done</button>
    </Sheet>
  );
}

function EditList({ l, onClose, onSaved }: { l: any; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ name: l.name, date: l.date ?? '', guests: l.guests });
  return (
    <Sheet title="Cook list details" onClose={onClose}>
      <div className="stack" style={{ gap: 12 }}>
        <label className="field">Name<input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label className="field">Date<input className="input" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
        <div className="between"><span className="field">Guests</span><Stepper value={f.guests} onChange={(g) => setF({ ...f, guests: g })} label="Guests" unit="guests" /></div>
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>Recipes that still have the old guest count follow the new one.</p>
        <button className="btn primary block" onClick={async () => { await api(`/cook-lists/${l.id}`, { method: 'PUT', body: { ...f, date: f.date || null, old_guests: l.guests } }); onSaved(); }}>Save</button>
        <button className="btn danger block" onClick={async () => { if (confirm(`Delete "${l.name}"? This can't be undone.`)) { await api(`/cook-lists/${l.id}`, { method: 'DELETE' }); location.href = '/cook'; } }}>Delete cook list</button>
      </div>
    </Sheet>
  );
}

function ShopSheet({ listId, toBuy, onClose, onDone }: { listId: number; toBuy: number; onClose: () => void; onDone: (id: number) => void }) {
  const toast = useToast();
  const day = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const [date, setDate] = useState(day(1));
  return (
    <Sheet title="Send to shopping" onClose={onClose}>
      <p className="muted" style={{ marginTop: 0 }}>{toBuy ? `${toBuy} ingredients to buy (open Ingredients to untick what you have).` : 'Ingredients you ticked go on the list; pantry items stay off.'}</p>
      <div className="field">I'll shop on</div>
      <div className="chips" style={{ margin: '8px 0 12px' }}>
        {[['Today', day(0)], ['Tomorrow', day(1)]].map(([t, d]) => <button key={t} className="chip" aria-pressed={date === d} onClick={() => setDate(d)}>{t}</button>)}
        <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ width: 170, minHeight: 36 }} aria-label="Shopping date" />
      </div>
      <button className="btn primary block" onClick={async () => { try { const r = await api(`/cook-lists/${listId}/shopping`, { body: { shop_date: date } }); onDone(r.id); } catch (e: any) { toast(e.message); } }}>Make shopping list</button>
    </Sheet>
  );
}
