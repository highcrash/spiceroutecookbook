import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { Icon } from '../components/Icon';
import { Spinner, useToast } from '../components/ui';

/** Keep the screen on while cooking (SRD NFR-2). */
export function useWakeLock() {
  useEffect(() => {
    let lock: any = null;
    const get = async () => { try { lock = await (navigator as any).wakeLock?.request('screen'); } catch { /* not supported */ } };
    get();
    const vis = () => document.visibilityState === 'visible' && get();
    document.addEventListener('visibilitychange', vis);
    return () => { document.removeEventListener('visibilitychange', vis); lock?.release?.(); };
  }, []);
}

interface Step { recipe: string; recipeId: number; servings: number; unitLabel: string; text: string; timer: number | null; ings: string[]; first: boolean; total: number; idx: number }

export default function CookMode() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [i, setI] = useState(() => Number(sessionStorage.getItem(`sr_cook_${id}`) || 0));
  const [left, setLeft] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const tick = useRef<number>();
  useWakeLock();

  useEffect(() => {
    (async () => {
      const l = await api(`/cook-lists/${id}`);
      const out: Step[] = [];
      // sub-recipes first, then each dish in list order
      const seen = new Set<number>();
      const queue: { recipe_id: number; servings: number }[] = [];
      for (const it of l.items) {
        const r = await api(`/recipes/${it.recipe_id}?servings=${it.servings}`);
        for (const s of r.lines.filter((x: any) => x.sub_recipe_id)) if (!seen.has(s.sub_recipe_id)) { seen.add(s.sub_recipe_id); queue.push({ recipe_id: s.sub_recipe_id, servings: 0 }); }
        queue.push({ recipe_id: it.recipe_id, servings: it.servings });
      }
      for (const q of queue) {
        const r = await api(`/recipes/${q.recipe_id}${q.servings ? `?servings=${q.servings}` : ''}`);
        const lines = r.lines.map((x: any) => ({ name: String(x.display_name), words: [x.display_name, x.banglish].filter(Boolean).map((w: string) => w.toLowerCase()), qty: x.qty_text }));
        r.steps.forEach((s: any, k: number) => {
          const low = s.text.toLowerCase();
          const ings = lines.filter((l: any) => l.words.some((w: string) => w.length >= 3 && low.includes(w.split(' ').at(-1)))).map((l: any) => `${l.name}${l.qty ? ' ' + l.qty : ''}`);
          out.push({ recipe: r.title, recipeId: r.id, servings: r.target, unitLabel: r.yield_kind === 'quantity' ? r.yield_unit ?? '' : 'servings', text: s.text, timer: s.timer_sec, ings: ings.slice(0, 5), first: k === 0, total: r.steps.length, idx: k });
        });
        if (!r.steps.length) out.push({ recipe: r.title, recipeId: r.id, servings: r.target, unitLabel: 'servings', text: 'This recipe has no steps yet. Use the ingredient list and your own way.', timer: null, ings: [], first: true, total: 1, idx: 0 });
      }
      setSteps(out);
    })();
  }, [id]);
  useEffect(() => { sessionStorage.setItem(`sr_cook_${id}`, String(i)); setRunning(false); setLeft(steps?.[i]?.timer ?? null); }, [i, steps]);
  useEffect(() => {
    if (!running) { window.clearInterval(tick.current); return; }
    tick.current = window.setInterval(() => setLeft((v) => {
      if (v == null) return v;
      if (v <= 1) { setRunning(false); try { navigator.vibrate?.([300, 150, 300]); } catch {} toast('Timer done'); return 0; }
      return v - 1;
    }), 1000);
    return () => window.clearInterval(tick.current);
  }, [running]);
  const s = steps?.[i];
  const recipeSteps = useMemo(() => (steps && s ? steps.filter((x) => x.recipeId === s.recipeId && x.recipe === s.recipe) : []), [steps, s]);
  if (!steps || !s) return <div style={{ minHeight: '100dvh', background: 'var(--road)' }}><Spinner /></div>;
  const last = i === steps.length - 1;
  const mmss = (v: number) => `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;
  async function finish() {
    await api(`/cook-lists/${id}/done`, { method: 'POST' }).catch(() => {});
    sessionStorage.removeItem(`sr_cook_${id}`);
    toast('Well done! Marked as cooked.');
    nav(`/cook/${id}`);
  }
  return (
    <main data-theme="dark" style={{ minHeight: '100dvh', background: 'var(--road)', color: '#fff', display: 'flex', flexDirection: 'column' }}>
      <div className="row" style={{ height: 60, padding: '0 8px', flexShrink: 0 }}>
        <button className="icon-btn" aria-label="Leave cook mode" style={{ color: '#fff' }} onClick={() => nav(`/cook/${id}`)}><Icon name="close" /></button>
        <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.recipe}</div><div style={{ fontSize: 13, color: '#c9c2b9' }}>{s.servings} {s.unitLabel} · screen stays on</div></div>
        <b style={{ paddingRight: 10 }}>Step {s.idx + 1} of {s.total}</b>
      </div>
      <div className="row" style={{ gap: 4, padding: '0 16px' }}>{recipeSteps.map((x, k) => <span key={k} style={{ flex: 1, height: 4, borderRadius: 2, background: k < s.idx ? 'var(--road-dash)' : k === s.idx ? 'var(--spice-red)' : '#4a4545' }} />)}</div>
      <div style={{ flex: 1, padding: '28px 20px 0' }}>
        <div className="eyebrow" style={{ color: 'var(--road-dash)' }}>{s.first ? `Start · ${s.recipe}` : 'Step'}</div>
        <p style={{ margin: '10px 0 0', fontSize: 26, lineHeight: '36px', fontWeight: 600 }}>{s.text}</p>
        {s.ings.length > 0 && <div className="chips" style={{ marginTop: 22 }}>{s.ings.map((g) => <span key={g} className="chip" style={{ background: '#3d3939', color: '#fff', border: 0 }}>{g}</span>)}</div>}
        {left != null && (
          <div className="row" style={{ marginTop: 26, padding: 16, borderRadius: 14, background: '#3d3939' }}>
            <span style={{ color: 'var(--road-dash)' }}><Icon name="timer" /></span>
            <span className="num" style={{ fontSize: 34, fontWeight: 800, flex: 1 }}>{mmss(left)}</span>
            <button className="btn primary" style={{ minHeight: 48 }} onClick={() => (left === 0 ? (setLeft(s.timer), setRunning(true)) : setRunning(!running))}>{running ? 'Pause' : left === 0 ? 'Again' : 'Start'}</button>
          </div>
        )}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, padding: '16px 16px calc(24px + env(safe-area-inset-bottom))' }}>
        <button disabled={i === 0} onClick={() => setI(i - 1)} style={{ height: 60, border: 0, borderRadius: 10, background: '#4a4545', color: '#fff', opacity: i === 0 ? 0.4 : 1, fontSize: 17, fontWeight: 700, cursor: 'pointer', clipPath: 'polygon(14% 0, 100% 0, 100% 100%, 14% 100%, 0 50%)' }}>◂ Back</button>
        <button onClick={() => (last ? finish() : setI(i + 1))} style={{ height: 60, border: 0, borderRadius: 10, background: '#fff', color: '#000', fontSize: 17, fontWeight: 800, cursor: 'pointer', clipPath: 'polygon(0 0, 86% 0, 100% 50%, 86% 100%, 0 100%)' }}>{last ? 'Done' : steps[i + 1].recipe !== s.recipe ? 'Next dish' : 'Next'} ▸</button>
      </div>
    </main>
  );
}
