import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, taka } from '../api';
import { Icon } from '../components/Icon';
import { TopBar, Spinner, useAsync } from '../components/ui';
import NewIngredient from '../components/NewIngredient';

export default function Ingredients() {
  const { data, reload } = useAsync(() => api('/ingredients'), []);
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const items = (data?.items ?? []).filter((i: any) => !q || `${i.name_en} ${i.name_banglish ?? ''} ${i.name_bn ?? ''}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <main className="screen">
      <TopBar title="Ingredients" back="/more" right={<button className="icon-btn" aria-label="New ingredient" onClick={() => setAdding(true)}><Icon name="plus" /></button>} />
      <label className="search"><Icon name="search" size={20} /><input placeholder="Search ingredients" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search ingredients" /></label>
      {!data ? <Spinner /> : items.map((i: any) => (
        <Link key={i.id} to={`/ingredient/${i.id}`} className="list-row">
          <span style={{ flex: 1 }}><b>{i.name_en}</b>{i.name_banglish && <span className="muted"> · {i.name_banglish}</span>}{i.used ? <span className="muted"> · in {i.used} recipe{i.used > 1 ? 's' : ''}</span> : null}</span>
          <span className="num muted">{i.price_per_base != null ? `${taka(i.price_per_base)}/${i.price_base}` : ''}</span>
        </Link>
      ))}
      {adding && <NewIngredient name={q} onClose={() => setAdding(false)} onCreated={() => { setAdding(false); reload(); }} />}
    </main>
  );
}
