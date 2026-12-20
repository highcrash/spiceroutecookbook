import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, minutes, taka, hasBangla } from '../api';
import { Icon } from '../components/Icon';
import { RecipeCard, Spinner, Empty, type CardRecipe } from '../components/ui';
import AddToCookList from '../components/AddToCookList';

interface Item extends CardRecipe { labels: string[]; cuisine: string | null; title_bn: string | null; cost_serving: number | null }
interface Up { id: number; name: string; date: string | null; guests: number; recipes: number; shop_date: string | null; shop_list_id: number | null }

export default function Book() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const label = params.get('label') ?? '';
  const [text, setText] = useState(q);
  const [items, setItems] = useState<Item[] | null>(null);
  const [understood, setUnderstood] = useState<any>(null);
  const [labels, setLabels] = useState<string[]>([]);
  const [next, setNext] = useState<Up | null>(null);
  const [adding, setAdding] = useState<CardRecipe | null>(null);

  useEffect(() => { api('/meta').then((m) => setLabels(m.labels)); api('/cook-lists/upcoming').then((r) => setNext(r.item)).catch(() => {}); }, []);
  useEffect(() => {
    const c = new AbortController();
    setItems(null);
    const qs = new URLSearchParams(); if (q) qs.set('q', q); if (label) qs.set('label', label);
    api(`/recipes?${qs}`, { signal: c.signal }).then((r) => { setItems(r.items); setUnderstood(r.understood); }).catch(() => {});
    return () => c.abort();
  }, [q, label]);
  useEffect(() => { const t = setTimeout(() => { if (text !== q) setParams((p) => { text ? p.set('q', text) : p.delete('q'); return p; }, { replace: true }); }, 350); return () => clearTimeout(t); }, [text]);

  const chips = ['All', ...labels.slice(0, 12)];
  const desc = understood && (understood.cuisines.length || understood.labels.length || understood.ingredients.length || understood.maxKcal)
    ? [understood.cuisines.join(' / '), understood.labels.join(' + '), understood.ingredients.length ? 'with ' + understood.ingredients.join(', ') : '', understood.maxKcal ? `under ${understood.maxKcal} kcal` : ''].filter(Boolean).join(' · ') : '';

  return (
    <main className="screen">
      <header className="row" style={{ padding: '14px 0 8px' }}>
        <img src="/brand/spice-route-icon.svg" alt="" width={30} height={30} />
        <div style={{ fontSize: 18, fontWeight: 800, flex: 1 }}>Spice Route</div>
        <Link to="/more" className="oct" aria-label="Account and settings" style={{ width: 36, height: 36, borderRadius: 18, background: 'var(--road)', color: 'var(--road-dash)', display: 'grid', placeItems: 'center', fontWeight: 700, clipPath: 'none' }}>
          <Icon name="user" size={18} />
        </Link>
      </header>
      <label className="search">
        <Icon name="search" size={20} />
        <input aria-label="Search recipes" placeholder="Beef, Italian, Bhutan, under 400 kcal…" value={text} onChange={(e) => setText(e.target.value)} />
        {text && <button className="icon-btn" style={{ width: 32, height: 32 }} aria-label="Clear search" onClick={() => setText('')}><Icon name="close" size={18} /></button>}
      </label>
      <div className="chips scroll" style={{ marginTop: 10 }}>
        {chips.map((c) => {
          const on = c === 'All' ? !label : label === c;
          return <button key={c} className="chip" aria-pressed={on} onClick={() => setParams((p) => { c === 'All' ? p.delete('label') : p.set('label', c); return p; })}>{c}</button>;
        })}
      </div>
      {next && !q && !label && (
        <Link to={`/cook/${next.id}`} className="panel" style={{ display: 'block', marginTop: 12, background: 'var(--road)', color: '#fff' }}>
          <div className="eyebrow" style={{ color: 'var(--road-dash)' }}>Up next · cook list</div>
          <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>{next.name}</div>
          <div style={{ fontSize: 14, color: '#e9e4dc' }}>{[next.date && new Date(next.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }), `${next.guests} guests`, `${next.recipes} recipes`].filter(Boolean).join(' · ')}</div>
          {next.shop_date && <div className="pill suggest" style={{ marginTop: 10 }}>≈ Shopping on {new Date(next.shop_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</div>}
        </Link>
      )}
      <div className="between" style={{ margin: '20px 0 10px' }}>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>{q || label ? 'Found' : 'My book'}</h1>
        <span className="muted" style={{ fontSize: 14 }}>{items ? `${items.length} recipe${items.length === 1 ? '' : 's'}` : ''}</span>
      </div>
      {desc && <p className="muted" style={{ marginTop: -4, fontSize: 13 }}>Understood: {desc}</p>}
      {!items ? <Spinner /> : items.length === 0 ? (
        q || label ? <Empty title="Nothing found">Try another word, or clear the filter.</Empty> :
          <Empty title="Your book is empty. Write or snap your first recipe."><Link className="btn primary" to="/add"><Icon name="plus" />Add a recipe</Link></Empty>
      ) : (
        <div className="grid2 cards">
          {items.map((r) => <RecipeCard key={r.id} r={r} onAdd={setAdding} meta={cardMeta(r)} />)}
        </div>
      )}
      {adding && <AddToCookList recipe={adding} onClose={() => setAdding(null)} />}
    </main>
  );
}

function cardMeta(r: Item): string {
  if (r.is_placeholder) return 'To fill in';
  const bits = [minutes(r), r.kcal_serving ? `${Math.round(r.kcal_serving / 5) * 5} kcal` : '', !minutes(r) && r.cost_serving ? `${taka(r.cost_serving)} / serving` : ''].filter(Boolean);
  return bits.join(' · ') || (r.source ?? r.cuisine ?? '');
}
void hasBangla;
