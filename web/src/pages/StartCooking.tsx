import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { Icon } from '../components/Icon';
import { Spinner } from '../components/ui';
import { routeColor } from './CookList';

export default function StartCooking() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const nav = useNavigate();
  const [l, setL] = useState<any>(null);
  const [mode, setMode] = useState<'batch' | 'single'>('batch');
  const [chosen, setChosen] = useState<Set<number>>(new Set());

  useEffect(() => {
    (async () => {
      // "Cook now" from a recipe page: a one-recipe cook list for today
      if (id === 'new') {
        const rid = Number(params.get('recipe'));
        const r = await api(`/recipes/${rid}`);
        const c = await api('/cook-lists', { body: { name: r.title, date: new Date().toISOString().slice(0, 10), guests: Number(params.get('servings')) || r.yield_qty, recipe_id: rid, servings: Number(params.get('servings')) || r.yield_qty } });
        nav(`/cook/${c.id}/mode`, { replace: true });
        return;
      }
      const d = await api(`/cook-lists/${id}`);
      setL(d);
      setChosen(new Set(d.items.filter((i: any) => i.in_batch).map((i: any) => i.id)));
      if (d.items.length < 2) setMode('single');
    })();
  }, [id]);
  if (!l) return <Spinner />;
  async function go() {
    if (mode === 'single') return nav(`/cook/${id}/mode`);
    for (const it of l.items) if (it.in_batch !== chosen.has(it.id)) await api(`/cook-lists/${id}/items/${it.id}`, { method: 'PUT', body: { in_batch: chosen.has(it.id) } });
    nav(`/cook/${id}/prep?items=${[...chosen].join(',')}`);
  }
  const opt = (k: 'batch' | 'single', title: string, text: string) => (
    <button onClick={() => setMode(k)} aria-pressed={mode === k} style={{ display: 'flex', gap: 12, width: '100%', textAlign: 'left', marginTop: 12, padding: 14, borderRadius: 12, border: `2px solid ${mode === k ? 'var(--spice-red)' : 'var(--pole)'}`, background: mode === k ? 'var(--surface-warm)' : 'var(--surface-raised)', cursor: 'pointer' }}>
      <span style={{ width: 22, height: 22, borderRadius: 11, border: `2px solid ${mode === k ? 'var(--spice-red)' : 'var(--line-strong)'}`, display: 'grid', placeItems: 'center', flexShrink: 0, marginTop: 2 }}><span style={{ width: 10, height: 10, borderRadius: 5, background: mode === k ? 'var(--spice-red)' : 'transparent' }} /></span>
      <span><b style={{ display: 'block', fontSize: 17 }}>{title}</b><span className="muted" style={{ fontSize: 14, lineHeight: '20px' }}>{text}</span></span>
    </button>
  );
  return (
    <main style={{ minHeight: '100dvh', background: '#8f8a85', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      <div style={{ padding: '60px 16px 20px', color: '#fff', opacity: .7 }}><div style={{ fontSize: 28, fontWeight: 800 }}>{l.name}</div><div>{l.guests} guests · {l.items.length} recipes</div></div>
      <div className="sheet" role="dialog" aria-label="How do you want to cook?" style={{ borderRadius: '18px 18px 0 0' }}>
        <div className="road" aria-hidden="true" />
        <div className="between"><h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>How do you want to cook?</h1><button className="icon-btn" aria-label="Close" onClick={() => nav(`/cook/${id}`)}><Icon name="close" /></button></div>
        {opt('batch', 'Batch prep', 'Do the shared prep for several dishes at once: one pile of onions, one batch of paste. Best for 3+ dishes.')}
        {opt('single', 'One recipe at a time', 'Step by step through each recipe, sub-recipes first.')}
        {mode === 'batch' && <>
          <div style={{ fontSize: 14, fontWeight: 700, margin: '16px 0 4px' }}>Prep together</div>
          {l.items.map((it: any, i: number) => (
            <label key={it.id} className="row" style={{ minHeight: 46, borderBottom: '1px solid var(--pole)' }}>
              <input type="checkbox" className="check" checked={chosen.has(it.id)} onChange={() => { const n = new Set(chosen); n.has(it.id) ? n.delete(it.id) : n.add(it.id); setChosen(n); }} />
              <span style={{ width: 10, height: 10, borderRadius: 2, background: routeColor(i, l.items.length) }} />
              <b style={{ flex: 1 }}>{it.title}</b><span className="muted" style={{ fontSize: 14 }}>{it.servings} {it.yield_kind === 'quantity' ? it.yield_unit : 'servings'}</span>
            </label>
          ))}
        </>}
        <button className="btn primary block" style={{ marginTop: 16 }} disabled={mode === 'batch' && !chosen.size} onClick={go}><Icon name="chef" size={20} />{mode === 'batch' ? `Start batch prep · ${chosen.size} dishes` : 'Start cooking'}</button>
      </div>
    </main>
  );
}
