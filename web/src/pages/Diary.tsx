import { useEffect, useState } from 'react';
import { api } from '../api';
import { Icon } from '../components/Icon';
import { TopBar, Spinner, Sheet, useToast, useAsync } from '../components/ui';

const STYLES = [
  { id: 'bujo', name: 'Bullet Journal', text: 'Dot grid, script titles, round photo', bg: '#fdfcf9', fg: '#1f1b18', font: 'Caveat, cursive' },
  { id: 'framed', name: 'Framed Keepsake', text: 'Double frame, rust ink, oval photo', bg: '#fffdf9', fg: '#b35f22', font: 'Caveat, cursive' },
  { id: 'notebook', name: 'Kitchen Notebook', text: 'Ruled paper, red margin, taped photo', bg: '#fdfdf8', fg: '#1f3a68', font: 'Caveat, cursive' },
  { id: 'journal', name: 'Spice Route Journal', text: 'Warm dots, polaroids, sign-red notes', bg: '#f6efe1', fg: '#2e2b2b', font: 'Caveat, cursive' },
  { id: 'cards', name: 'Recipe Cards', text: 'Typewriter card per recipe', bg: '#fbf6e9', fg: '#1f3a68', font: 'monospace' },
];
const WHICH = [['all', 'All recipes'], ['picked', 'Pick recipes'], ['dates', 'By date'], ['cuisine', 'By cuisine'], ['label', 'By label'], ['cooklist', 'A cook list']] as const;
const ORDER = [['alpha', 'A to Z'], ['cuisine', 'By cuisine'], ['label', 'By label'], ['date', 'By date added']] as const;

export default function Diary() {
  const toast = useToast();
  const { data: meta } = useAsync(() => api('/meta'), []);
  const { data: past, reload } = useAsync(() => api('/diaries'), []);
  const [o, setO] = useState<any>({ style: 'bujo', which: 'all', order: 'cuisine', page_size: 'A5', duplex: false, title: '', include: { photos: true, story: true, nutrition: true, cost: false, scans: false, history: false }, ids: [], cuisines: [], labels: [] });
  const [count, setCount] = useState<number | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [lists, setLists] = useState<any[]>([]);
  useEffect(() => { const t = setTimeout(() => api('/diaries/count', { body: o }).then((r) => setCount(r.count)), 250); return () => clearTimeout(t); }, [JSON.stringify(o)]);
  useEffect(() => { if (o.which === 'cooklist' && !lists.length) api('/cook-lists').then((r) => setLists(r.items)); }, [o.which]);
  useEffect(() => { if (!past?.items.some((d: any) => d.status === 'running')) return; const t = setInterval(reload, 3000); return () => clearInterval(t); }, [past]);
  const set = (k: string, v: any) => setO({ ...o, [k]: v });
  const toggleIn = (k: string, v: any) => set(k, o[k].includes(v) ? o[k].filter((x: any) => x !== v) : [...o[k], v]);
  async function showPreview() {
    const r = await fetch('/api/diaries/preview', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) });
    const html = (await r.text()).replace('<head>', `<head><base href="${location.origin}/">`);
    setPreview(URL.createObjectURL(new Blob([html], { type: 'text/html' })));
  }
  async function make() {
    try { await api('/diaries', { body: o }); toast('Making your diary. It takes a minute.'); reload(); window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e: any) { toast(e.message); }
  }
  return (
    <main className="screen" style={{ paddingBottom: 110 }}>
      <TopBar title="Recipe diary" back="/more" />
      <p className="muted" style={{ marginTop: 0 }}>Print your recipes as a handwritten-style book. Pick what goes in and how it looks.</p>

      {past?.items.length > 0 && <section style={{ marginBottom: 18 }}>
        {past.items.map((d: any) => (
          <div key={d.id} className="list-row">
            <Icon name="book" size={22} />
            <span style={{ flex: 1, minWidth: 0 }}><b>{d.title}</b><div className="muted" style={{ fontSize: 13 }}>{STYLES.find((s) => s.id === d.style)?.name} · {d.status === 'done' ? `${d.pages} pages` : d.status === 'failed' ? `failed: ${d.progress}` : `${d.progress}…`} · {new Date(d.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</div></span>
            {d.status === 'running' && <span className="spinner" style={{ width: 20, height: 20, margin: 0, borderWidth: 2 }} />}
            {d.status === 'done' && <><a className="btn secondary" style={{ minHeight: 38 }} href={`/api/diaries/${d.id}/pdf`} target="_blank" rel="noreferrer">Open</a><a className="icon-btn" aria-label="Download PDF" href={`/api/diaries/${d.id}/pdf?download=1`}><Icon name="download" size={20} /></a></>}
            <button className="icon-btn" aria-label={`Delete ${d.title}`} style={{ color: 'var(--danger)' }} onClick={async () => { await api(`/diaries/${d.id}`, { method: 'DELETE' }); reload(); }}><Icon name="trash" size={18} /></button>
          </div>
        ))}
      </section>}

      <h2 className="h2">Style</h2>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {STYLES.map((s) => (
          <button key={s.id} aria-pressed={o.style === s.id} onClick={() => set('style', s.id)} style={{ textAlign: 'left', padding: 0, borderRadius: 12, overflow: 'hidden', cursor: 'pointer', border: `2px solid ${o.style === s.id ? 'var(--spice-red)' : 'var(--pole)'}`, background: 'var(--surface-raised)' }}>
            <div style={{ height: 76, background: s.bg, backgroundImage: s.id === 'notebook' || s.id === 'cards' ? 'repeating-linear-gradient(180deg,transparent 0 11px,#c9dcef 11px 12px)' : 'radial-gradient(#cfc8bd 1px,transparent 1.4px)', backgroundSize: s.id === 'notebook' || s.id === 'cards' ? undefined : '9px 9px', color: s.fg, padding: '10px 12px', fontFamily: s.font, fontSize: 22, lineHeight: 1, position: 'relative', boxShadow: s.id === 'framed' ? 'inset 0 0 0 5px ' + s.bg + ', inset 0 0 0 6px #2b2b33, inset 0 0 0 9px ' + s.bg + ', inset 0 0 0 10px #2b2b33' : undefined }}>
              <span style={{ position: 'relative', left: s.id === 'framed' ? 8 : 0, top: s.id === 'framed' ? 6 : 0 }}>{s.id === 'cards' ? 'RECIPE FOR:' : 'Chicken Roast'}</span>
            </div>
            <div style={{ padding: '8px 10px' }}><b style={{ fontSize: 15 }}>{s.name}</b><div className="muted" style={{ fontSize: 12, lineHeight: '16px' }}>{s.text}</div></div>
          </button>
        ))}
      </div>

      <h2 className="h2">Recipes{count != null ? <span className="muted" style={{ fontWeight: 400, fontSize: 15 }}> · {count} will go in</span> : null}</h2>
      <div className="chips">{WHICH.map(([k, t]) => <button key={k} className="chip" aria-pressed={o.which === k} onClick={() => { set('which', k); if (k === 'picked') setPicking(true); }}>{t}</button>)}</div>
      <div style={{ marginTop: 10 }}>
        {o.which === 'picked' && <button className="btn secondary" onClick={() => setPicking(true)}>{o.ids.length ? `${o.ids.length} picked · change` : 'Choose recipes'}</button>}
        {o.which === 'dates' && <div className="row"><label className="field" style={{ flex: 1 }}>From<input className="input" type="date" value={o.from ?? ''} onChange={(e) => set('from', e.target.value)} /></label><label className="field" style={{ flex: 1 }}>To<input className="input" type="date" value={o.to ?? ''} onChange={(e) => set('to', e.target.value)} /></label></div>}
        {o.which === 'cuisine' && <div className="chips">{meta?.cuisines.map((c: any) => <button key={c.id} className="chip" aria-pressed={o.cuisines.includes(c.name)} onClick={() => toggleIn('cuisines', c.name)}>{c.name}</button>)}</div>}
        {o.which === 'label' && <div className="chips">{meta?.labels.map((l: any) => <button key={l.id} className="chip" aria-pressed={o.labels.includes(l.name)} onClick={() => toggleIn('labels', l.name)}>{l.name}</button>)}</div>}
        {o.which === 'cooklist' && <select className="input" value={o.cook_list_id ?? ''} onChange={(e) => set('cook_list_id', Number(e.target.value))} aria-label="Cook list"><option value="">Choose a cook list</option>{lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>}
      </div>

      <h2 className="h2">Order and sections</h2>
      <div className="chips">{ORDER.map(([k, t]) => <button key={k} className="chip" aria-pressed={o.order === k} onClick={() => set('order', k)}>{t}</button>)}</div>

      <h2 className="h2">Include</h2>
      {([['photos', 'Dish photos'], ['story', 'Story and notes'], ['nutrition', 'Calories a serving'], ['cost', 'Cost a serving'], ['scans', 'Scans of the handwritten note'], ['history', 'When I cooked it']] as const).map(([k, t]) => (
        <label key={k} className="row" style={{ minHeight: 46, borderBottom: '1px solid var(--pole)' }}><input type="checkbox" className="check" checked={!!o.include[k]} onChange={(e) => set('include', { ...o.include, [k]: e.target.checked })} />{t}</label>
      ))}

      <h2 className="h2">Book</h2>
      <label className="field">Title<input className="input" value={o.title} onChange={(e) => set('title', e.target.value)} placeholder="Aupee's Recipe Diary" /></label>
      <div className="field" style={{ marginTop: 12 }}>Page size</div>
      <div className="chips" style={{ marginTop: 6 }}>{(['A5', 'A4', 'Letter'] as const).map((p) => <button key={p} className="chip" aria-pressed={o.page_size === p} onClick={() => set('page_size', p)}>{p}{p === 'A5' ? ' (book)' : ''}</button>)}</div>
      <label className="row" style={{ minHeight: 46 }}><input type="checkbox" className="check" checked={o.duplex} onChange={(e) => set('duplex', e.target.checked)} />Printing on both sides (adds a binding margin)</label>
      <p className="muted" style={{ fontSize: 13 }}>Every book has a cover, contents, a divider and a notes page per section, and an ingredient index at the back.</p>

      <div className="bottom-actions">
        <button className="btn secondary" disabled={!count} onClick={showPreview}>Preview</button>
        <button className="btn primary" disabled={!count} onClick={make}><Icon name="book" size={20} />Make PDF</button>
      </div>
      {preview && <div role="dialog" aria-label="Diary preview" style={{ position: 'fixed', inset: 0, zIndex: 60, background: '#555', display: 'flex', flexDirection: 'column' }}>
        <div className="row" style={{ background: 'var(--road)', color: '#fff', padding: '6px 8px' }}><b style={{ flex: 1, paddingLeft: 8 }}>Preview · first pages</b><button className="icon-btn" style={{ color: '#fff' }} aria-label="Close preview" onClick={() => { URL.revokeObjectURL(preview); setPreview(null); }}><Icon name="close" /></button></div>
        <iframe title="Diary preview" src={preview} style={{ flex: 1, border: 0, background: '#888' }} />
      </div>}
      {picking && <PickSheet ids={o.ids} onClose={(ids) => { set('ids', ids); setPicking(false); }} />}
      {!meta && <Spinner />}
    </main>
  );
}

function PickSheet({ ids, onClose }: { ids: number[]; onClose: (ids: number[]) => void }) {
  const [sel, setSel] = useState<number[]>(ids);
  const [q, setQ] = useState('');
  const [items, setItems] = useState<any[]>([]);
  useEffect(() => { const t = setTimeout(() => api(`/recipes?q=${encodeURIComponent(q)}`).then((r) => setItems(r.items.filter((x: any) => !x.is_placeholder))), 200); return () => clearTimeout(t); }, [q]);
  return (
    <Sheet title="Pick recipes" onClose={() => onClose(sel)}>
      <label className="search"><Icon name="search" size={20} /><input placeholder="Search your book" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search recipes" /></label>
      {items.map((r) => <label key={r.id} className="row" style={{ minHeight: 46, borderBottom: '1px solid var(--pole)' }}><input type="checkbox" className="check" checked={sel.includes(r.id)} onChange={() => setSel(sel.includes(r.id) ? sel.filter((x) => x !== r.id) : [...sel, r.id])} /><span style={{ flex: 1 }}>{r.title}</span></label>)}
      <button className="btn primary block" style={{ marginTop: 12 }} onClick={() => onClose(sel)}>Done · {sel.length} picked</button>
    </Sheet>
  );
}
