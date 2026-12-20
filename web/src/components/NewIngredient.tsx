import { useState } from 'react';
import { api } from '../api';
import { Sheet, useToast } from './ui';
import { Icon } from './Icon';

const CATS = ['vegetables', 'spices', 'meat', 'poultry', 'fish', 'dairy', 'grocery', 'other'];

export default function NewIngredient({ name = '', onClose, onCreated }: { name?: string; onClose: () => void; onCreated: (id: string, name: string) => void }) {
  const toast = useToast();
  const [f, setF] = useState<any>({ name_en: name, name_bn: '', name_banglish: '', category: 'vegetables', price: '', pack: '250', pack_unit: 'g', price_url: '', price_note: '', kcal_100g: '', protein_100g: '', carbs_100g: '', fat_100g: '' });
  const [nutri, setNutri] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const set = (p: any) => setF({ ...f, ...p });
  async function fill() {
    setNutri('Looking up…');
    try {
      const r = await api('/ingredients/nutrition-suggest', { body: { name: f.name_en } });
      if (r.found) { set({ kcal_100g: r.kcal_100g, protein_100g: r.protein_100g, carbs_100g: r.carbs_100g, fat_100g: r.fat_100g }); setNutri(`Filled from ${r.source} · check and edit if needed`); }
      else setNutri(r.message || 'Not found. Type it from the pack label.');
    } catch (e: any) { setNutri(e.message); }
  }
  async function save() {
    if (!f.name_en.trim()) return;
    setBusy(true);
    const pack = Number(f.pack) || 0, price = f.price === '' ? null : Number(f.price);
    let perBase: number | null = null, base = 'kg';
    if (price != null && pack > 0) { if (f.pack_unit === 'pc') { perBase = price / pack; base = 'pc'; } else perBase = (price / pack) * 1000; base = f.pack_unit === 'pc' ? 'pc' : f.pack_unit === 'ml' ? 'L' : 'kg'; }
    const num = (v: any) => (v === '' || v == null ? null : Number(v));
    try {
      const r = await api('/ingredients', { body: { name_en: f.name_en, name_bn: f.name_bn || null, name_banglish: f.name_banglish || null, category: f.category,
        price_per_base: perBase != null ? Math.round(perBase) : null, price_base: base, price_url: f.price_url || null, price_note: f.price_note || null,
        kcal_100g: num(f.kcal_100g), protein_100g: num(f.protein_100g), carbs_100g: num(f.carbs_100g), fat_100g: num(f.fat_100g), nutrition_source: nutri.startsWith('Filled from') ? 'estimate' : 'label' } });
      toast(`${f.name_en} added`);
      onCreated(r.id, f.name_en);
    } catch (e: any) { toast(e.message); } finally { setBusy(false); }
  }
  return (
    <Sheet title="New ingredient" onClose={onClose}>
      <div className="stack" style={{ gap: 10 }}>
        <div className="row"><label className="field" style={{ flex: 1 }}>Name<input className="input" value={f.name_en} onChange={(e) => set({ name_en: e.target.value })} /></label>
          <label className="field" style={{ flex: 1 }}>Category<select className="select" value={f.category} onChange={(e) => set({ category: e.target.value })}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></label></div>
        <div className="row"><label className="field" style={{ flex: 1 }}>Banglish<input className="input" value={f.name_banglish} onChange={(e) => set({ name_banglish: e.target.value })} /></label>
          <label className="field" style={{ flex: 1 }}>Bangla<input className="input" lang="bn" value={f.name_bn} onChange={(e) => set({ name_bn: e.target.value })} /></label></div>
        <div className="row">
          <label className="field" style={{ flex: 1 }}>Price (৳)<input className="input num" inputMode="decimal" value={f.price} onChange={(e) => set({ price: e.target.value })} placeholder="250" /></label>
          <label className="field" style={{ width: 84 }}>Per<input className="input num" inputMode="decimal" value={f.pack} onChange={(e) => set({ pack: e.target.value })} /></label>
          <label className="field" style={{ width: 84 }}>&nbsp;<select className="select" value={f.pack_unit} onChange={(e) => set({ pack_unit: e.target.value })}><option>g</option><option>ml</option><option value="pc">pcs</option></select></label>
        </div>
        <label className="field">Where to buy (link or note)<input className="input" value={f.price_url} onChange={(e) => set({ price_url: e.target.value })} placeholder="https://…" /></label>
        <label className="field">Note<input className="input" value={f.price_note} onChange={(e) => set({ price_note: e.target.value })} placeholder="Unimart Gulshan has it fresh" /></label>
        <div className="between"><span className="field">Nutrition per 100 g</span><button type="button" className="btn quiet" onClick={fill}><Icon name="spark" size={18} />Fill nutrition</button></div>
        {nutri && <div className="banner ok" style={{ fontWeight: 500 }}>{nutri}</div>}
        <div className="row">
          {[['kcal_100g', 'kcal'], ['protein_100g', 'Protein g'], ['carbs_100g', 'Carbs g'], ['fat_100g', 'Fat g']].map(([k2, l]) => <label key={k2} className="field" style={{ flex: 1 }}>{l}<input className="input num" inputMode="decimal" value={f[k2]} onChange={(e) => set({ [k2]: e.target.value })} /></label>)}
        </div>
        <button className="btn primary block" disabled={busy || !f.name_en.trim()} onClick={save}>{busy ? 'Saving…' : 'Save ingredient'}</button>
      </div>
    </Sheet>
  );
}
