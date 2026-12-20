import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { Icon } from '../components/Icon';
import { Spinner } from '../components/ui';
import { routeColor } from './CookList';
import { useWakeLock } from './CookMode';

export default function BatchPrep() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const nav = useNavigate();
  const [d, setD] = useState<any>(null);
  useWakeLock();
  useEffect(() => { api(`/cook-lists/${id}/prep${params.get('items') ? `?items=${params.get('items')}` : ''}`).then(setD); }, [id]);
  if (!d) return <Spinner />;
  const colorOf = new Map(d.items.map((it: any, i: number) => [it.id, routeColor(i, d.items.length)]));
  const total = d.tasks.length, done = d.tasks.filter((t: any) => t.done).length;
  async function toggle(t: any) {
    setD({ ...d, tasks: d.tasks.map((x: any) => (x.key === t.key ? { ...x, done: !x.done } : x)) });
    await api(`/cook-lists/${id}/prep`, { method: 'PUT', body: { key: t.key, done: !t.done } });
  }
  const sections = [...new Set(d.tasks.map((t: any) => t.section))] as string[];
  return (
    <main className="screen warm" style={{ paddingBottom: 110 }}>
      <header className="topbar" style={{ background: 'var(--surface-warm)' }}>
        <button className="icon-btn" aria-label="Back" onClick={() => nav(`/cook/${id}`)}><Icon name="back" /></button>
        <h1>Batch prep · {d.items.length} dishes</h1><b style={{ paddingRight: 8 }} className="num">{done} / {total}</b>
      </header>
      <div aria-hidden="true" style={{ position: 'relative', height: 14, background: 'var(--road)', borderRadius: 2, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, width: `${total ? (done / total) * 100 : 0}%`, backgroundImage: 'linear-gradient(90deg, var(--road-dash) 0 60%, transparent 60%)', backgroundSize: '22px 2px', backgroundRepeat: 'repeat-x', backgroundPosition: '0 6px' }} />
      </div>
      <div className="row" style={{ flexWrap: 'wrap', gap: 12, marginTop: 8, fontSize: 13 }} >{d.items.map((it: any) => <span key={it.id}><b style={{ color: colorOf.get(it.id) as string }}>■</b> {it.title}</span>)}</div>
      {total === 0 && <p className="muted" style={{ marginTop: 20 }}>Nothing to prep in bulk. Lines with a prep word (chopped, sliced, paste…) or fresh vegetables, meat and fish show up here.</p>}
      {sections.map((sec) => (
        <section key={sec}>
          <div className="eyebrow" style={{ margin: '18px 0 8px' }}>{sec}</div>
          {d.tasks.filter((t: any) => t.section === sec).map((t: any) => (
            <label key={t.key} className="panel" style={{ display: 'grid', gridTemplateColumns: 'auto minmax(0,1fr)', gap: '4px 12px', marginBottom: 10, opacity: t.done ? 0.55 : 1, cursor: 'pointer' }}>
              <input type="checkbox" className="check" style={{ width: 24, height: 24, marginTop: 2 }} checked={t.done} onChange={() => toggle(t)} />
              <span>
                <span style={{ display: 'block', fontSize: 17, fontWeight: 700, textDecoration: t.done ? 'line-through' : 'none' }}>{t.name}{t.banglish && <span className="muted" style={{ fontWeight: 400, fontSize: 14 }}> · {t.banglish}</span>}</span>
                <span style={{ display: 'block', fontSize: 24, fontWeight: 800, color: 'var(--spice-red)' }} className="num">{t.big}</span>
                {t.sub && <span className="muted" style={{ display: 'block', fontSize: 14 }}>{t.sub}</span>}
                {t.sub_recipe_id && <Link to={`/recipe/${t.sub_recipe_id}`} style={{ fontSize: 14, fontWeight: 700, textDecoration: 'underline' }} onClick={(e) => e.stopPropagation()}>Open the recipe</Link>}
                <span className="chips" style={{ marginTop: 8 }}>{t.split.map((s: any) => <span key={s.item_id} className="chip label"><span style={{ width: 8, height: 8, borderRadius: 2, background: (colorOf.get(s.item_id) as string) ?? 'var(--road)' }} />{s.title} {s.text}</span>)}</span>
              </span>
            </label>
          ))}
        </section>
      ))}
      <div className="bottom-actions">
        <Link className="btn primary" to={`/cook/${id}/mode`}><Icon name="chef" size={20} />{done === total ? 'Prep done · start cooking' : 'Start cooking'}</Link>
      </div>
    </main>
  );
}
