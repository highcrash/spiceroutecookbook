import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, taka } from '../api';
import { Icon } from '../components/Icon';
import { TopBar, Spinner, Sheet, useToast, useAsync } from '../components/ui';

export default function Ingredient() {
  const { id } = useParams();
  const toast = useToast();
  const { data: i, reload } = useAsync(() => api(`/ingredients/${id}`), [id]);
  const [editing, setEditing] = useState(false);
  const [linking, setLinking] = useState(false);
  if (!i) return <Spinner />;
  const ph = [...i.price_history].reverse();
  const max = Math.max(...ph.map((p: any) => p.price_per_base), 1);
  const min = Math.min(...ph.map((p: any) => p.price_per_base), max);
  const unit = i.price_base === 'pc' ? 'piece' : i.price_base === 'L' ? 'litre' : 'kg';
  return (
    <main className="screen">
      <TopBar title="Ingredient" back={true} right={<button className="btn secondary" style={{ minHeight: 40, marginRight: 4 }} onClick={() => setEditing(true)}>Edit</button>} />
      <h1 className="h1" style={{ fontSize: 28 }}>{i.name_en} {i.name_banglish && <span className="muted" style={{ fontWeight: 400 }}>· {i.name_banglish}</span>} {i.name_bn && <span className="muted" lang="bn" style={{ fontWeight: 400 }}>· {i.name_bn}</span>}</h1>
      <div className="muted" style={{ fontSize: 13 }}>Words the app understands</div>
      <div className="chips" style={{ marginTop: 6 }}>{i.aliases.map((a: any) => <span key={a.alias_norm} className="chip label">{a.source === 'learned' ? '+ learned: ' : ''}{a.alias_norm}</span>)}</div>

      <section className="panel" style={{ marginTop: 18 }}>
        <div className="eyebrow">Price per {unit}</div>
        <div style={{ fontSize: 30, fontWeight: 800 }}>{i.price_per_base != null ? taka(i.price_per_base) : 'No price yet'} <span className="muted" style={{ fontSize: 14, fontWeight: 500 }}>{i.price_source ? `${i.price_source === 'supermarket' ? 'supermarket data' : i.price_source === 'purchase' ? 'my purchase' : 'my entry'}${i.price_at ? ' · ' + new Date(i.price_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ''}` : ''}</span></div>
        {ph.length > 1 && (
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 110, marginTop: 10 }} aria-label="Price over time">
            {ph.slice(-8).map((p: any, k: number) => (
              <div key={k} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                <span style={{ fontSize: 11, fontWeight: 700 }}>{Math.round(p.price_per_base)}</span>
                <span style={{ width: '100%', height: 12 + ((p.price_per_base - min) / (max - min || 1)) * 70, borderRadius: '3px 3px 0 0', background: p.source === 'purchase' ? 'var(--ok)' : '#c9c2b9' }} />
                <span className="muted" style={{ fontSize: 10, whiteSpace: 'nowrap' }}>{new Date(p.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <h2 className="h2">Price history</h2>
      {i.price_history.length === 0 && <p className="muted">No prices yet. Add one with Edit, or run Update prices in More.</p>}
      {i.price_history.slice(0, 8).map((p: any, k: number) => (
        <div key={k} className="list-row"><div style={{ flex: 1 }}><b>{p.source === 'supermarket' ? 'Supermarket data' : p.source === 'purchase' ? 'My purchase' : 'My entry'}</b><div className="muted" style={{ fontSize: 13 }}>{new Date(p.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}{p.note ? ` · ${p.note}` : ''}</div></div><b className="num">{taka(p.price_per_base)}</b></div>
      ))}

      <h2 className="h2">Where to buy</h2>
      {i.links.map((l: any) => (
        <div key={l.id} className="banner suggest" style={{ marginBottom: 8, fontWeight: 500 }}>{l.url ? <a href={l.url} target="_blank" rel="noreferrer noopener" style={{ textDecoration: 'underline', wordBreak: 'break-all' }}>{l.url}</a> : null}{l.note && <span>{l.url ? ' · ' : ''}{l.note}</span>}</div>
      ))}
      {i.products.map((p: any) => (
        <div key={p.id} className="list-row">
          <Icon name="link" size={16} />
          <span style={{ flex: 1, fontSize: 15 }}><a href={p.url} target="_blank" rel="noreferrer noopener" style={{ fontWeight: 600 }}>{p.name}</a> <span className="muted">· {p.store}{p.pinned ? ' · pinned' : ''}{!p.in_stock ? ' · out of stock' : ''}</span></span>
          <b className="num">{taka(p.price)}</b>
          {!p.pinned && <button className="btn quiet" style={{ minHeight: 36 }} onClick={async () => { await api(`/ingredients/${id}/pin/${p.id}`, { method: 'POST' }); toast('Pinned. Its price is used next time prices update.'); reload(); }}>Pin</button>}
        </div>
      ))}
      <button className="btn secondary block" style={{ marginTop: 10 }} onClick={() => setLinking(true)}><Icon name="plus" size={20} />Add a link or note</button>

      <h2 className="h2">Kitchen facts</h2>
      {[['1 piece', i.piece_weight_g ? `≈ ${Math.round(i.piece_weight_g)} g` : '–'], ['Show amounts as', i.default_prep_unit === 'pc' ? 'pieces' : i.default_prep_unit], ['Edible part', `${i.edible_pct} %`],
        ['Per 100 g', i.kcal_100g != null ? `${Math.round(i.kcal_100g)} kcal · P ${i.protein_100g ?? 0} · C ${i.carbs_100g ?? 0} · F ${i.fat_100g ?? 0} g` : 'no nutrition yet'], ['Nutrition source', i.nutrition_source ? `${i.nutrition_source}${i.nutrition_ref ? ' ' + i.nutrition_ref : ''}` : '–']].map(([k, v]) => (
        <div key={k} className="between" style={{ padding: '9px 0', borderBottom: '1px solid var(--pole)', fontSize: 15 }}><span className="muted">{k}</span><b>{v}</b></div>
      ))}

      <h2 className="h2">Used in · {i.used_in.length} recipe{i.used_in.length === 1 ? '' : 's'}</h2>
      {i.used_in.map((u: any, k: number) => <Link key={k} to={`/recipe/${u.id}`} className="list-row"><span style={{ flex: 1, fontWeight: 600 }}>{u.title}</span><span className="muted">{u.qty_lo != null ? `${u.qty_lo}${u.unit ? ' ' + u.unit : ''}` : u.kind.replace('_', ' ')}</span></Link>)}

      {editing && <EditIngredient i={i} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); reload(); toast('Saved'); }} />}
      {linking && <AddLink id={i.id} onClose={() => setLinking(false)} onSaved={() => { setLinking(false); reload(); }} />}
    </main>
  );
}

function EditIngredient({ i, onClose, onSaved }: { i: any; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState<any>({ name_en: i.name_en, name_banglish: i.name_banglish ?? '', name_bn: i.name_bn ?? '', price: '', piece_weight_g: i.piece_weight_g ?? '', kcal_100g: i.kcal_100g ?? '', protein_100g: i.protein_100g ?? '', carbs_100g: i.carbs_100g ?? '', fat_100g: i.fat_100g ?? '', alias: '' });
  const set = (p: any) => setF({ ...f, ...p });
  const num = (v: any) => (v === '' || v == null ? null : Number(v));
  async function save() {
    await api(`/ingredients/${i.id}`, { method: 'PUT', body: { name_en: f.name_en, name_banglish: f.name_banglish || null, name_bn: f.name_bn || null, piece_weight_g: num(f.piece_weight_g),
      kcal_100g: num(f.kcal_100g), protein_100g: num(f.protein_100g), carbs_100g: num(f.carbs_100g), fat_100g: num(f.fat_100g),
      ...(f.price !== '' ? { price_per_base: Number(f.price), price_base: i.price_base } : {}), aliases: f.alias ? f.alias.split(',').map((s: string) => s.trim()).filter(Boolean) : [] } });
    onSaved();
  }
  return (
    <Sheet title={`Edit ${i.name_en}`} onClose={onClose}>
      <div className="stack" style={{ gap: 10 }}>
        <label className="field">Name<input className="input" value={f.name_en} onChange={(e) => set({ name_en: e.target.value })} /></label>
        <div className="row"><label className="field" style={{ flex: 1 }}>Banglish<input className="input" value={f.name_banglish} onChange={(e) => set({ name_banglish: e.target.value })} /></label><label className="field" style={{ flex: 1 }}>Bangla<input className="input" lang="bn" value={f.name_bn} onChange={(e) => set({ name_bn: e.target.value })} /></label></div>
        <div className="row"><label className="field" style={{ flex: 1 }}>My price per {i.price_base} (৳)<input className="input num" inputMode="decimal" value={f.price} placeholder={i.price_per_base ?? ''} onChange={(e) => set({ price: e.target.value })} /></label><label className="field" style={{ flex: 1 }}>1 piece (g)<input className="input num" inputMode="decimal" value={f.piece_weight_g} onChange={(e) => set({ piece_weight_g: e.target.value })} /></label></div>
        <div className="row">{[['kcal_100g', 'kcal'], ['protein_100g', 'P g'], ['carbs_100g', 'C g'], ['fat_100g', 'F g']].map(([k, l]) => <label key={k} className="field" style={{ flex: 1 }}>{l}<input className="input num" inputMode="decimal" value={f[k]} onChange={(e) => set({ [k]: e.target.value })} /></label>)}</div>
        <label className="field">More words for it (comma separated)<input className="input" value={f.alias} onChange={(e) => set({ alias: e.target.value })} placeholder="peyajj, piaz" /></label>
        <button className="btn primary block" onClick={save}>Save</button>
      </div>
    </Sheet>
  );
}

function AddLink({ id, onClose, onSaved }: { id: string; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [url, setUrl] = useState('');
  const [note, setNote] = useState('');
  return (
    <Sheet title="Add a link or note" onClose={onClose}>
      <div className="stack" style={{ gap: 10 }}>
        <label className="field">Link<input className="input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" /></label>
        <label className="field">Note<input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Karwan Bazar is cheapest on Friday" /></label>
        <button className="btn primary block" onClick={async () => { try { await api(`/ingredients/${id}/links`, { body: { url: url || undefined, note: note || undefined } }); onSaved(); } catch (e: any) { toast(e.message); } }}>Save</button>
      </div>
    </Sheet>
  );
}
