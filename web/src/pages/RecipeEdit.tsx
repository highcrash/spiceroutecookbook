import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { api, photoUrl } from '../api';
import { Icon } from '../components/Icon';
import { Spinner, useToast, Sheet } from '../components/ui';
import IngredientPicker, { type PickResult } from '../components/IngredientPicker';

export interface EditLine { key: string; group: string; raw: string; ingredient_id: string | null; sub_recipe_id: number | null; name: string; qty_lo: number | null; qty_hi: number | null; unit: string | null; kind: string; prep: string | null; note: string | null }
export interface EditRecipe { title: string; title_bn: string; yield_kind: 'servings' | 'quantity'; yield_qty: number; yield_unit: string; story: string; cuisine: string; source: string; labels: string[]; prep_min: number | null; cook_min: number | null; cover_photo_id: number | null; photo_ids: number[]; lines: EditLine[]; steps: { key: string; text: string }[]; is_placeholder?: boolean }

let k = 0; export const key = () => `k${++k}`;
const UNITS = ['', 'g', 'kg', 'ml', 'L', 'tsp', 'tbsp', 'cup', 'pinch', 'pc', 'clove', 'bunch', 'handful', 'slice', 'packet', 'head', 'stalk'];
const KINDS: [string, string][] = [['exact', 'Amount'], ['to_taste', 'To taste'], ['as_needed', 'As needed'], ['optional', 'Optional'], ['ratio', 'Ratio %']];

export const blank = (): EditRecipe => ({ title: '', title_bn: '', yield_kind: 'servings', yield_qty: 4, yield_unit: '', story: '', cuisine: '', source: '', labels: [], prep_min: null, cook_min: null, cover_photo_id: null, photo_ids: [], lines: [], steps: [{ key: key(), text: '' }] });

export function fromServer(r: any): EditRecipe {
  return {
    title: r.title, title_bn: r.title_bn ?? '', yield_kind: r.yield_kind, yield_qty: r.yield_qty, yield_unit: r.yield_unit ?? '', story: r.story ?? '', cuisine: r.cuisine ?? '', source: r.source ?? '',
    labels: r.labels ?? [], prep_min: r.prep_min, cook_min: r.cook_min, cover_photo_id: r.cover_photo_id, photo_ids: (r.photos ?? []).map((p: any) => p.id), is_placeholder: r.is_placeholder,
    lines: (r.lines ?? []).map((l: any) => ({ key: key(), group: l.group ?? '', raw: l.raw ?? '', ingredient_id: l.ingredient_id, sub_recipe_id: l.sub_recipe_id, name: l.sub_recipe_title ?? l.display_name ?? l.name ?? '', qty_lo: l.qty_lo, qty_hi: l.qty_hi, unit: l.unit, kind: l.kind, prep: l.prep, note: l.note })),
    steps: (r.steps ?? []).map((s: any) => ({ key: key(), text: s.text })),
  };
}
export function toServer(e: EditRecipe, summary?: string) {
  return {
    ...e, summary, is_placeholder: false, yield_unit: e.yield_kind === 'quantity' ? e.yield_unit || null : null,
    lines: e.lines.filter((l) => l.name || l.ingredient_id || l.sub_recipe_id).map((l) => ({ group: l.group || null, raw: l.raw || [l.qty_lo, l.unit, l.name].filter(Boolean).join(' '), ingredient_id: l.ingredient_id, sub_recipe_id: l.sub_recipe_id, name: l.name, qty_lo: l.qty_lo, qty_hi: l.qty_hi ?? l.qty_lo, unit: l.unit || null, kind: l.kind, prep: l.prep, note: l.note })),
    steps: e.steps.filter((s) => s.text.trim()).map((s) => ({ text: s.text })),
  };
}

export default function RecipeEdit() {
  const { id } = useParams();
  const loc = useLocation();
  const nav = useNavigate();
  const toast = useToast();
  const [e, setE] = useState<EditRecipe | null>(id ? null : ((loc.state as any)?.draft ?? blank()));
  const [meta, setMeta] = useState<{ labels: string[]; cuisines: string[]; sources: string[] } | null>(null);
  const [photos, setPhotos] = useState<{ id: number }[]>([]);
  const [picker, setPicker] = useState<string | null>(null);
  const [paste, setPaste] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { api('/meta').then(setMeta); }, []);
  useEffect(() => { if (id) api(`/recipes/${id}`).then((r) => { setE(fromServer(r)); setPhotos(r.photos); }); }, [id]);
  if (!e || !meta) return <Spinner />;
  const set = (p: Partial<EditRecipe>) => setE({ ...e, ...p });
  const setLine = (k2: string, p: Partial<EditLine>) => set({ lines: e.lines.map((l) => (l.key === k2 ? { ...l, ...p } : l)) });

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    const f = new FormData(); for (const x of Array.from(files)) f.append('file', x);
    const r = await api('/photos?kind=dish', { form: f });
    const ids = r.items.map((x: any) => x.id);
    setPhotos([...photos, ...r.items]);
    set({ photo_ids: [...e!.photo_ids, ...ids], cover_photo_id: e!.cover_photo_id ?? ids[0] });
  }
  async function save() {
    if (!e!.title.trim()) { toast('Give the recipe a title.'); return; }
    setBusy(true);
    try {
      const r = id ? await api(`/recipes/${id}`, { method: 'PUT', body: toServer(e!, 'Edited by hand') }) : await api('/recipes', { body: toServer(e!) });
      toast(id ? 'Saved · edited by hand' : 'Recipe saved');
      nav(`/recipe/${r.id}`, { replace: true });
    } catch (err: any) { toast(err.message); } finally { setBusy(false); }
  }
  function onPick(lineKey: string, p: PickResult) {
    if (p.kind === 'ingredient') setLine(lineKey, { ingredient_id: p.id, sub_recipe_id: null, name: p.name });
    else setLine(lineKey, { sub_recipe_id: p.id, ingredient_id: null, name: p.name });
    setPicker(null);
  }
  const groupsUsed = [...new Set(e.lines.map((l) => l.group).filter(Boolean))];

  return (
    <main className="screen warm" style={{ paddingBottom: 120 }}>
      <header className="topbar" style={{ background: 'var(--road)', color: '#fff', margin: '0 -16px', padding: '4px 12px' }}>
        <button className="icon-btn" aria-label="Cancel" style={{ color: '#fff' }} onClick={() => nav(-1)}><Icon name="close" /></button>
        <h1>{id ? 'Editing by hand · no AI used' : 'New recipe'}</h1>
        <button className="btn primary" style={{ minHeight: 40 }} disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
      </header>

      <div className="stack" style={{ marginTop: 14, gap: 14 }}>
        <label className="field">Title<input className="input" value={e.title} onChange={(x) => set({ title: x.target.value })} placeholder="Prawn Chowder" /></label>
        <label className="field">Bangla title (optional)<input className="input" lang="bn" value={e.title_bn} onChange={(x) => set({ title_bn: x.target.value })} placeholder="চিংড়ি চাউডার" /></label>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <label className="field" style={{ flex: '1 1 140px' }}>Makes
            <select className="select" value={e.yield_kind} onChange={(x) => set({ yield_kind: x.target.value as any })}><option value="servings">Servings</option><option value="quantity">An amount (stock, paste…)</option></select>
          </label>
          <label className="field" style={{ width: 96 }}>{e.yield_kind === 'servings' ? 'Servings' : 'Amount'}<input className="input num" type="number" min={0.1} step="any" inputMode="decimal" value={e.yield_qty} onChange={(x) => set({ yield_qty: Number(x.target.value) })} /></label>
          {e.yield_kind === 'quantity' && <label className="field" style={{ width: 96 }}>Unit<select className="select" value={e.yield_unit} onChange={(x) => set({ yield_unit: x.target.value })}>{['L', 'ml', 'kg', 'g', 'pcs', 'cup'].map((u) => <option key={u}>{u}</option>)}</select></label>}
        </div>
        <div className="row">
          <label className="field" style={{ flex: 1 }}>Prep min<input className="input num" type="number" inputMode="numeric" value={e.prep_min ?? ''} onChange={(x) => set({ prep_min: x.target.value ? Number(x.target.value) : null })} /></label>
          <label className="field" style={{ flex: 1 }}>Cook min<input className="input num" type="number" inputMode="numeric" value={e.cook_min ?? ''} onChange={(x) => set({ cook_min: x.target.value ? Number(x.target.value) : null })} /></label>
        </div>
        <div className="row">
          <label className="field" style={{ flex: 1 }}>Cuisine<input className="input" list="cuisines" value={e.cuisine} onChange={(x) => set({ cuisine: x.target.value })} /></label>
          <label className="field" style={{ flex: 1 }}>Source<input className="input" list="sources" value={e.source} onChange={(x) => set({ source: x.target.value })} placeholder="My fusion" /></label>
        </div>
        <datalist id="cuisines">{meta.cuisines.map((c) => <option key={c} value={c} />)}</datalist>
        <datalist id="sources">{meta.sources.map((c) => <option key={c} value={c} />)}</datalist>
        <div>
          <div className="field">Labels</div>
          <div className="chips" style={{ marginTop: 6 }}>
            {meta.labels.map((l) => { const on = e.labels.includes(l); return <button type="button" key={l} className="chip" aria-pressed={on} onClick={() => set({ labels: on ? e.labels.filter((x) => x !== l) : [...e.labels, l] })}>{l}</button>; })}
          </div>
        </div>

        <div>
          <div className="between"><span className="field">Photos</span><button type="button" className="btn quiet" onClick={() => fileRef.current?.click()}><Icon name="camera" size={18} />Add photos</button></div>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(x) => upload(x.target.files)} />
          <div className="row" style={{ flexWrap: 'wrap', marginTop: 6 }}>
            {photos.map((p) => (
              <button type="button" key={p.id} onClick={() => set({ cover_photo_id: p.id })} aria-pressed={e.cover_photo_id === p.id} aria-label="Use as cover photo"
                style={{ padding: 0, border: e.cover_photo_id === p.id ? '3px solid var(--spice-red)' : '1px solid var(--pole)', borderRadius: 10, overflow: 'hidden', width: 84, height: 104, cursor: 'pointer', background: 'var(--pole)' }}>
                <img src={photoUrl(p.id, true)!} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </button>
            ))}
          </div>
          {photos.length > 0 && <p className="muted" style={{ fontSize: 13 }}>Tap a photo to make it the cover.</p>}
        </div>
      </div>

      <div className="between"><h2 className="h2">Ingredients</h2><button type="button" className="btn quiet" onClick={() => setPaste(true)}>Paste a list</button></div>
      {e.lines.map((l) => (
        <div key={l.key} className="panel" style={{ marginBottom: 10, padding: 12 }}>
          <div className="row">
            <button type="button" className="input" style={{ textAlign: 'left', flex: 1, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }} onClick={() => setPicker(l.key)}>
              {l.sub_recipe_id && <Icon name="link" size={16} />}
              <span style={{ fontWeight: 600 }}>{l.name || 'Pick ingredient…'}</span>
              {!l.ingredient_id && !l.sub_recipe_id && l.name && <span className="pill new">not linked</span>}
            </button>
            <button type="button" className="icon-btn" aria-label={`Remove ${l.name || 'line'}`} style={{ color: 'var(--danger)' }} onClick={() => set({ lines: e.lines.filter((x) => x.key !== l.key) })}><Icon name="trash" size={20} /></button>
          </div>
          <div className="row" style={{ marginTop: 8, flexWrap: 'wrap' }}>
            <select className="select" style={{ width: 118 }} aria-label="Amount type" value={l.kind} onChange={(x) => setLine(l.key, { kind: x.target.value })}>{KINDS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
            {(l.kind === 'exact' || l.kind === 'optional' || l.kind === 'as_needed') && <>
              <input className="input num" style={{ width: 76 }} aria-label="Amount" inputMode="decimal" value={l.qty_lo ?? ''} onChange={(x) => setLine(l.key, { qty_lo: x.target.value === '' ? null : Number(x.target.value), qty_hi: x.target.value === '' ? null : Number(x.target.value) })} />
              <select className="select" style={{ width: 92 }} aria-label="Unit" value={l.unit ?? ''} onChange={(x) => setLine(l.key, { unit: x.target.value || null })}>{UNITS.map((u) => <option key={u} value={u}>{u || '—'}</option>)}</select>
            </>}
            <input className="input" style={{ flex: '1 1 110px' }} aria-label="Preparation" placeholder="chopped…" value={l.prep ?? ''} onChange={(x) => setLine(l.key, { prep: x.target.value || null })} />
            <input className="input" style={{ flex: '1 1 110px' }} aria-label="Group" list="groups" placeholder="Group (Dressing…)" value={l.group} onChange={(x) => setLine(l.key, { group: x.target.value })} />
          </div>
        </div>
      ))}
      <datalist id="groups">{groupsUsed.map((g) => <option key={g} value={g} />)}</datalist>
      <button type="button" className="btn secondary block" onClick={() => { const nk = key(); set({ lines: [...e.lines, { key: nk, group: e.lines.at(-1)?.group ?? '', raw: '', ingredient_id: null, sub_recipe_id: null, name: '', qty_lo: null, qty_hi: null, unit: null, kind: 'exact', prep: null, note: null }] }); setPicker(nk); }}><Icon name="plus" size={20} />Add ingredient</button>

      <h2 className="h2">Steps</h2>
      {e.steps.map((s, i) => (
        <div key={s.key} className="row" style={{ alignItems: 'flex-start', marginBottom: 8 }}>
          <span style={{ width: 22, paddingTop: 12, fontWeight: 700 }}>{i + 1}.</span>
          <textarea className="textarea" rows={2} value={s.text} aria-label={`Step ${i + 1}`} onChange={(x) => set({ steps: e.steps.map((y) => (y.key === s.key ? { ...y, text: x.target.value } : y)) })} />
          <div className="stack" style={{ gap: 2 }}>
            <button type="button" className="icon-btn" style={{ height: 32 }} aria-label="Move up" disabled={i === 0} onClick={() => { const a = [...e.steps]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; set({ steps: a }); }}>↑</button>
            <button type="button" className="icon-btn" style={{ height: 32, color: 'var(--danger)' }} aria-label="Delete step" onClick={() => set({ steps: e.steps.filter((y) => y.key !== s.key) })}>×</button>
          </div>
        </div>
      ))}
      <button type="button" className="btn secondary block" onClick={() => set({ steps: [...e.steps, { key: key(), text: '' }] })}><Icon name="plus" size={20} />Add step</button>

      <h2 className="h2">Story</h2>
      <textarea className="textarea" rows={4} value={e.story} onChange={(x) => set({ story: x.target.value })} placeholder="The little story behind this dish, tips, who taught you…" />

      {picker && <IngredientPicker allowRecipes onClose={() => setPicker(null)} onPick={(p) => onPick(picker, p)} />}
      {paste && <PasteLines onClose={() => setPaste(false)} onAdd={(lines) => { set({ lines: [...e.lines, ...lines] }); setPaste(false); }} />}
    </main>
  );
}

function PasteLines({ onClose, onAdd }: { onClose: () => void; onAdd: (l: EditLine[]) => void }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    const r = await api('/parse/lines', { body: { text } });
    onAdd(r.items.map((p: any) => ({ key: key(), group: '', raw: p.raw, ingredient_id: p.match?.id ?? null, sub_recipe_id: null, name: p.match?.ingredient?.name_en ?? p.name, qty_lo: p.qty_lo, qty_hi: p.qty_hi, unit: p.unit, kind: p.kind, prep: p.prep, note: p.note })));
    setBusy(false);
  }
  return (
    <Sheet title="Paste a list" onClose={onClose}>
      <p className="muted" style={{ marginTop: 0 }}>Any language. Commas or new lines between items: “2 cha chamoch morich, ek chimti lobon”.</p>
      <textarea className="textarea" rows={6} autoFocus value={text} onChange={(x) => setText(x.target.value)} />
      <button className="btn primary block" style={{ marginTop: 12 }} disabled={!text.trim() || busy} onClick={go}>{busy ? 'Reading…' : 'Add these'}</button>
    </Sheet>
  );
}
