import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Sheet, Stepper, useToast } from './ui';
import { Icon } from './Icon';

export default function AddToCookList({ recipe, servings, onClose }: { recipe: any; servings?: number; onClose: () => void }) {
  const toast = useToast();
  const nav = useNavigate();
  const [lists, setLists] = useState<any[] | null>(null);
  const [n, setN] = useState(servings ?? recipe.yield_qty ?? 4);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  useEffect(() => { api('/cook-lists').then((r) => setLists(r.items.filter((l: any) => l.status !== 'done'))); }, []);
  async function add(listId: number, listName: string) {
    await api(`/cook-lists/${listId}/items`, { body: { recipe_id: recipe.id, servings: n } });
    toast(`Added to ${listName}`, undefined);
    onClose();
  }
  async function create() {
    if (!name.trim()) return;
    const r = await api('/cook-lists', { body: { name, date: date || null, guests: n, recipe_id: recipe.id, servings: n } });
    onClose(); nav(`/cook/${r.id}`);
  }
  const qty = recipe.yield_kind === 'quantity';
  return (
    <Sheet title={`Add “${recipe.title}” to…`} onClose={onClose}>
      <div className="between" style={{ marginBottom: 10 }}><span className="field">{qty ? 'Amount to make' : 'Servings'}</span><Stepper value={n} onChange={setN} label="Servings" unit={qty ? recipe.yield_unit ?? '' : ''} small /></div>
      {!lists ? null : lists.map((l) => (
        <button key={l.id} className="list-row" style={{ width: '100%', border: 0, borderBottom: '1px solid var(--pole)', background: 'none', textAlign: 'left', cursor: 'pointer' }} onClick={() => add(l.id, l.name)}>
          <Icon name="list" size={20} /><span style={{ flex: 1 }}><b>{l.name}</b><div className="muted" style={{ fontSize: 13 }}>{[l.date && new Date(l.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), `${l.guests} guests`, `${l.recipes} recipes`].filter(Boolean).join(' · ')}</div></span>
        </button>
      ))}
      {!creating ? <button className="btn secondary block" style={{ marginTop: 12 }} onClick={() => setCreating(true)}><Icon name="plus" size={20} />New cook list</button> : (
        <div className="stack" style={{ marginTop: 12, gap: 10 }}>
          <label className="field">Name<input className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Christmas dinner" /></label>
          <label className="field">Date (optional)<input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
          <button className="btn primary block" disabled={!name.trim()} onClick={create}>Create and add</button>
        </div>
      )}
    </Sheet>
  );
}
