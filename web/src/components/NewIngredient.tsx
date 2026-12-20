import { useState } from 'react';
import { api } from '../api';
import { Sheet, useToast } from './ui';
import { Icon } from './Icon';

const CATS = ['vegetables', 'spices', 'meat', 'poultry', 'fish', 'dairy', 'grocery', 'other'];
const NUTRI: [string, string][] = [['kcal_100g', 'kcal'], ['protein_100g', 'Protein g'], ['carbs_100g', 'Carbs g'], ['fat_100g', 'Fat g'], ['fibre_100g', 'Fibre g'], ['sugar_100g', 'Sugar g'], ['sodium_mg_100g', 'Sodium mg']];
const str = (v: any) => (v == null ? '' : String(v));

export default function NewIngredient({ name = '', onClose, onCreated }: { name?: string; onClose: () => void; onCreated: (id: string, name: string) => void }) {
  const toast = useToast();
  const [f, setF] = useState<any>({ name_en: name, name_bn: '', name_banglish: '', category: 'vegetables', price: '', pack: '1000', pack_unit: 'g', price_url: '', price_note: '',
    kcal_100g: '', protein_100g: '', carbs_100g: '', fat_100g: '', fibre_100g: '', sugar_100g: '', sodium_mg_100g: '', piece_weight_g: '' });
  const [aliases, setAliases] = useState<string[]>([]);
  const [about, setAbout] = useState<string | null>(null);
  const [nutri, setNutri] = useState<string>('');
  const [nutriFrom, setNutriFrom] = useState<'label' | 'estimate'>('label');
  const [priceFrom, setPriceFrom] = useState<'manual' | 'supermarket'>('manual');
  const [aiMsg, setAiMsg] = useState<{ kind: 'ok' | 'suggest' | 'danger'; text: string } | null>(null);
  const [existing, setExisting] = useState<{ id: string; name_en: string } | null>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [filling, setFilling] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (p: any) => setF((x: any) => ({ ...x, ...p }));

  async function aiFill() {
    if (!f.name_en.trim()) return;
    setFilling(true); setAiMsg(null);
    try {
      const r = await api('/ingredients/ai-fill', { body: { name: f.name_en } });
      setExisting(r.existing ?? null);
      if (!r.ok) { setAiMsg({ kind: 'danger', text: r.message }); return; }
      const d = r.fill;
      const p: any = { name_en: d.name_en || f.name_en, name_banglish: str(d.name_banglish), name_bn: str(d.name_bn), category: d.category, piece_weight_g: str(d.piece_weight_g) };
      for (const [k] of NUTRI) p[k] = str(d[k]);
      if (r.price) {
        p.price = String(r.price.value);
        if (r.price.per === 'pc') { p.pack = '1'; p.pack_unit = 'pc'; } else { p.pack = '1000'; p.pack_unit = r.price.per === 'L' ? 'ml' : 'g'; }
        p.price_note = r.price.note; if (r.price.url) p.price_url = r.price.url;
        setPriceFrom(r.price.source === 'supermarket' ? 'supermarket' : 'manual');
      }
      set(p);
      setAliases(d.aliases ?? []); setAbout(d.about ?? null); setProducts(r.products ?? []);
      setNutriFrom('estimate'); setNutri(d.kcal_100g != null ? 'Nutrition is an AI estimate per 100 g. Check it against a pack label if you have one.' : '');
      setAiMsg({ kind: 'ok', text: `Filled by ${r.via}. Check everything, then save.` });
    } catch (e: any) { setAiMsg({ kind: 'danger', text: e.message }); } finally { setFilling(false); }
  }
  async function fillNutrition() {
    setNutri('Looking up…');
    try {
      const r = await api('/ingredients/nutrition-suggest', { body: { name: f.name_en } });
      if (r.found) { set({ kcal_100g: str(r.kcal_100g), protein_100g: str(r.protein_100g), carbs_100g: str(r.carbs_100g), fat_100g: str(r.fat_100g) }); setNutri(`Filled from ${r.source} · check and edit if needed`); setNutriFrom('estimate'); }
      else setNutri(r.message || 'Not found. Type it from the pack label.');
    } catch (e: any) { setNutri(e.message); }
  }
  async function save() {
    if (!f.name_en.trim()) return;
    setBusy(true);
    const pack = Number(f.pack) || 0, price = f.price === '' ? null : Number(f.price);
    let perBase: number | null = null;
    const base = f.pack_unit === 'pc' ? 'pc' : f.pack_unit === 'ml' ? 'L' : 'kg';
    if (price != null && pack > 0) perBase = f.pack_unit === 'pc' ? price / pack : (price / pack) * 1000;
    const num = (v: any) => (v === '' || v == null ? null : Number(v));
    const body: any = { name_en: f.name_en.trim(), name_bn: f.name_bn || null, name_banglish: f.name_banglish || null, category: f.category, aliases,
      price_per_base: perBase != null ? Math.round(perBase) : null, price_base: base, price_source: priceFrom, price_url: f.price_url || null, price_note: f.price_note || null,
      piece_weight_g: num(f.piece_weight_g), nutrition_source: nutriFrom };
    for (const [k] of NUTRI) body[k] = num(f[k]);
    try {
      const r = await api('/ingredients', { body });
      toast(`${f.name_en} added`);
      onCreated(r.id, f.name_en.trim());
    } catch (e: any) { toast(e.message); } finally { setBusy(false); }
  }
  return (
    <Sheet title="New ingredient" onClose={onClose}>
      <div className="stack" style={{ gap: 10 }}>
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <label className="field" style={{ flex: 1 }}>Name<input className="input" value={f.name_en} onChange={(e) => set({ name_en: e.target.value })} placeholder="crab, kakra, কাঁকড়া" /></label>
          <button type="button" className="btn primary" style={{ minHeight: 48 }} disabled={filling || !f.name_en.trim()} onClick={aiFill}><Icon name="spark" size={18} />{filling ? 'Filling…' : 'Fill with AI'}</button>
        </div>
        {!aiMsg && !filling && <p className="muted" style={{ fontSize: 13, margin: 0 }}>Type the name, then <b>Fill with AI</b> for the Bangla names, category, nutrition and a price. Uses one AI request.</p>}
        {aiMsg && <div className={`banner ${aiMsg.kind}`} style={{ fontWeight: 500 }}>{aiMsg.text}</div>}
        {existing && (
          <div className="banner suggest" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ flex: 1 }}>Already in the list as <b>{existing.name_en}</b>.</span>
            <button className="btn secondary" style={{ minHeight: 36, padding: '0 12px' }} onClick={() => onCreated(existing.id, existing.name_en)}>Use it</button>
          </div>
        )}
        {about && <p className="muted" style={{ fontSize: 13, margin: 0 }}>{about}</p>}
        <div className="row"><label className="field" style={{ flex: 1 }}>Banglish<input className="input" value={f.name_banglish} onChange={(e) => set({ name_banglish: e.target.value })} /></label>
          <label className="field" style={{ flex: 1 }}>Bangla<input className="input" lang="bn" value={f.name_bn} onChange={(e) => set({ name_bn: e.target.value })} /></label></div>
        <div className="row">
          <label className="field" style={{ flex: 1 }}>Category<select className="select" value={f.category} onChange={(e) => set({ category: e.target.value })}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="field" style={{ flex: 1 }}>One piece weighs (g)<input className="input num" inputMode="decimal" value={f.piece_weight_g} onChange={(e) => set({ piece_weight_g: e.target.value })} placeholder="if counted" /></label>
        </div>
        {aliases.length > 0 && (
          <div><span className="field">Also called</span>
            <div className="chips" style={{ marginTop: 4 }}>{aliases.map((a) => <button key={a} className="chip" aria-pressed="true" title="Remove" onClick={() => setAliases(aliases.filter((x) => x !== a))}>{a} ×</button>)}</div>
          </div>
        )}
        <div className="row">
          <label className="field" style={{ flex: 1 }}>Price (৳)<input className="input num" inputMode="decimal" value={f.price} onChange={(e) => { set({ price: e.target.value }); setPriceFrom('manual'); }} placeholder="250" /></label>
          <label className="field" style={{ width: 84 }}>Per<input className="input num" inputMode="decimal" value={f.pack} onChange={(e) => { set({ pack: e.target.value }); setPriceFrom('manual'); }} /></label>
          <label className="field" style={{ width: 84 }}>&nbsp;<select className="select" value={f.pack_unit} onChange={(e) => { set({ pack_unit: e.target.value }); setPriceFrom('manual'); }}><option>g</option><option>ml</option><option value="pc">pcs</option></select></label>
        </div>
        {products.length > 0 && (
          <div className="muted" style={{ fontSize: 12, lineHeight: '18px' }}>
            {products.map((p) => <div key={p.url ?? p.name}>{p.store} · {p.url ? <a href={p.url} target="_blank" rel="noreferrer">{p.name}</a> : p.name} · ৳{p.price}</div>)}
          </div>
        )}
        <label className="field">Where to buy (link)<input className="input" value={f.price_url} onChange={(e) => set({ price_url: e.target.value })} placeholder="https://…" /></label>
        <label className="field">Note<input className="input" value={f.price_note} onChange={(e) => set({ price_note: e.target.value })} placeholder="Unimart Gulshan has it fresh" /></label>
        <div className="between"><span className="field">Nutrition per 100 g</span><button type="button" className="btn quiet" onClick={fillNutrition}>Look up nutrition only</button></div>
        {nutri && <div className="banner ok" style={{ fontWeight: 500 }}>{nutri}</div>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8 }}>
          {NUTRI.map(([k2, l]) => <label key={k2} className="field">{l}<input className="input num" inputMode="decimal" value={f[k2]} onChange={(e) => { set({ [k2]: e.target.value }); }} /></label>)}
        </div>
        <button className="btn primary block" disabled={busy || !f.name_en.trim()} onClick={save}>{busy ? 'Saving…' : 'Save ingredient'}</button>
      </div>
    </Sheet>
  );
}
