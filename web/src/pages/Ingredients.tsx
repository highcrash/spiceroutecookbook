import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, taka } from '../api';
import { Icon } from '../components/Icon';
import { TopBar, Spinner, useAsync } from '../components/ui';
import NewIngredient from '../components/NewIngredient';

export default function Ingredients() {
  const { data, reload } = useAsync(() => api('/ingredients'), []);
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  // search every name an ingredient is known by ("china grass" finds Agar agar), not only the three shown
  const [hits, setHits] = useState<{ id: string; matched: string }[]>([]);
  useEffect(() => {
    if (!q.trim()) { setHits([]); return; }
    const t = setTimeout(() => api(`/ingredients?q=${encodeURIComponent(q)}&limit=40`).then((r) => setHits(r.items)).catch(() => {}), 150);
    return () => clearTimeout(t);
  }, [q]);
  const all: any[] = data?.items ?? [];
  const byId = new Map(all.map((i) => [i.id, i]));
  const nameHit = (i: any) => `${i.name_en} ${i.name_banglish ?? ''} ${i.name_bn ?? ''}`.toLowerCase().includes(q.toLowerCase());
  const matchedAs = new Map(hits.map((h) => [h.id, h.matched]));
  const items = !q ? all : [...hits.map((h) => byId.get(h.id)).filter(Boolean), ...all.filter((i) => nameHit(i) && !matchedAs.has(i.id))];
  const alsoKnown = (i: any) => { const m = matchedAs.get(i.id); return m && !nameHit(i) ? m : null; };
  return (
    <main className="screen">
      <TopBar title="Ingredients" back="/more" right={<button className="icon-btn" aria-label="New ingredient" onClick={() => setAdding(true)}><Icon name="plus" /></button>} />
      <label className="search"><Icon name="search" size={20} /><input placeholder="Search ingredients" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search ingredients" /></label>
      {!data ? <Spinner /> : q && !items.length ? <p className="muted" style={{ marginTop: 16 }}>No ingredient called “{q}”. Tap + to add it with its price.</p> : items.map((i: any) => (
        <Link key={i.id} to={`/ingredient/${i.id}`} className="list-row">
          <span style={{ flex: 1 }}><b>{i.name_en}</b>{i.name_banglish && <span className="muted"> · {i.name_banglish}</span>}{i.used ? <span className="muted"> · in {i.used} recipe{i.used > 1 ? 's' : ''}</span> : null}{alsoKnown(i) && <div className="muted" style={{ fontSize: 13 }}>also called “{alsoKnown(i)}”</div>}</span>
          <span className="num muted">{i.price_per_base != null ? `${taka(i.price_per_base)}/${i.price_base}` : ''}</span>
        </Link>
      ))}
      {adding && <NewIngredient name={q} onClose={() => setAdding(false)} onCreated={() => { setAdding(false); reload(); }} />}
    </main>
  );
}
