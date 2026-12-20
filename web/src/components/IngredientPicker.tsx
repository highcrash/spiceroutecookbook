import { useEffect, useState } from 'react';
import { api } from '../api';
import { Icon } from './Icon';
import { Sheet } from './ui';
import NewIngredient from './NewIngredient';

export type PickResult = { kind: 'ingredient'; id: string; name: string } | { kind: 'recipe'; id: number; name: string };

export default function IngredientPicker({ onPick, onClose, allowRecipes, initial = '' }: { onPick: (p: PickResult) => void; onClose: () => void; allowRecipes?: boolean; initial?: string }) {
  const [q, setQ] = useState(initial);
  const [items, setItems] = useState<any[]>([]);
  const [recipes, setRecipes] = useState<any[]>([]);
  const [creating, setCreating] = useState(false);
  useEffect(() => { if (allowRecipes) api('/recipes/titles').then((r) => setRecipes(r.items)); }, [allowRecipes]);
  useEffect(() => {
    if (!q.trim()) { setItems([]); return; }
    const c = new AbortController();
    const t = setTimeout(() => api(`/ingredients?q=${encodeURIComponent(q)}`, { signal: c.signal }).then((r) => setItems(r.items)).catch(() => {}), 150);
    return () => { clearTimeout(t); c.abort(); };
  }, [q]);
  const recipeHits = q.trim().length >= 2 ? recipes.filter((r) => r.title.toLowerCase().includes(q.toLowerCase())).slice(0, 5) : allowRecipes ? recipes.slice(0, 8) : [];
  if (creating) return <NewIngredient name={q} onClose={() => setCreating(false)} onCreated={(id, name) => onPick({ kind: 'ingredient', id, name })} />;
  return (
    <Sheet title={allowRecipes ? 'Ingredient or recipe' : 'Pick an ingredient'} onClose={onClose}>
      <label className="search"><Icon name="search" size={20} /><input autoFocus placeholder={allowRecipes ? 'peyaj, crab, Seafood Stock…' : 'peyaj, onion, পেঁয়াজ…'} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search ingredients" /></label>
      <div style={{ marginTop: 8 }}>
        {recipeHits.length > 0 && <div className="muted" style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.04em', margin: '6px 0 2px' }}>{q.trim() ? 'Your recipes' : 'Link one of your recipes'}</div>}
        {recipeHits.map((r) => (
          <button key={`r${r.id}`} className="list-row" style={{ width: '100%', border: 0, background: 'none', textAlign: 'left', cursor: 'pointer' }} onClick={() => onPick({ kind: 'recipe', id: r.id, name: r.title })}>
            <Icon name="link" size={18} /><span style={{ flex: 1 }}><b>{r.title}</b><span className="muted"> · your recipe (sub-recipe)</span></span>
          </button>
        ))}
        {items.length > 0 && recipeHits.length > 0 && <div className="muted" style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.04em', margin: '10px 0 2px' }}>Ingredients</div>}
        {items.map((i) => (
          <button key={i.id} className="list-row" style={{ width: '100%', border: 0, background: 'none', textAlign: 'left', cursor: 'pointer' }} onClick={() => onPick({ kind: 'ingredient', id: i.id, name: i.name_en })}>
            <span style={{ flex: 1 }}><b>{i.name_en}</b>{i.name_banglish && <span className="muted"> · {i.name_banglish}</span>}{i.name_bn && <span className="muted" lang="bn"> · {i.name_bn}</span>}</span>
            <span className="muted" style={{ fontSize: 12 }}>{i.category}</span>
          </button>
        ))}
        {q.trim() && (
          <button className="btn secondary block" style={{ marginTop: 12 }} onClick={() => setCreating(true)}><Icon name="plus" size={20} />New ingredient “{q.trim()}”</button>
        )}
        {q.trim() && (
          <p className="muted" style={{ fontSize: 12, textAlign: 'center', margin: '6px 0 0' }}>AI can fill in the details for a new ingredient</p>
        )}
      </div>
    </Sheet>
  );
}
