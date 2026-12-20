import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { api, photoUrl } from '../api';
import { Icon } from '../components/Icon';
import { TopBar, Spinner, useToast, Octa, Sheet } from '../components/ui';
import IngredientPicker from '../components/IngredientPicker';
import NewIngredient from '../components/NewIngredient';

const UNITS = ['', 'g', 'kg', 'ml', 'L', 'tsp', 'tbsp', 'cup', 'pinch', 'pc', 'clove', 'bunch', 'handful', 'slice', 'packet', 'head', 'stalk'];
const KINDS: [string, string][] = [['exact', 'Amount'], ['to_taste', 'To taste'], ['as_needed', 'As needed'], ['optional', 'Optional']];
const qtyText = (l: any) => l.kind === 'to_taste' ? 'to taste' : l.kind === 'as_needed' && l.qty_lo == null ? 'as needed' : l.kind === 'ratio' ? `${l.ratio_pct}%`
  : [l.qty_lo == null ? null : l.qty_lo === l.qty_hi || l.qty_hi == null ? l.qty_lo : `${l.qty_lo}–${l.qty_hi}`, l.unit].filter((x) => x != null && x !== '').join(' ') + (l.kind === 'optional' ? ' (opt.)' : '');

/** Edit one ingredient line: what it is (ingredient or one of your recipes), amount, unit, prep. */
function LineSheet({ line, onSave, onRemove, onClose, onChange, onNew }: { line: any; onSave: (p: any) => void; onRemove: () => void; onClose: () => void; onChange: () => void; onNew: () => void }) {
  const [f, setF] = useState({ qty_lo: line.qty_lo ?? '', qty_hi: line.qty_hi != null && line.qty_hi !== line.qty_lo ? line.qty_hi : '', unit: line.unit ?? '', kind: line.kind === 'ratio' ? 'exact' : line.kind, prep: line.prep ?? '', group: line.group ?? '' });
  const set = (p: any) => setF({ ...f, ...p });
  const isNew = line.status === 'new' && !line.new_sub_recipe && !line.ingredient_id && !line.sub_recipe_id;
  function save() {
    const lo = f.qty_lo === '' ? null : Number(f.qty_lo), hi = f.qty_hi === '' ? lo : Number(f.qty_hi);
    const patch: any = { qty_lo: lo, qty_hi: hi, unit: f.unit || null, kind: f.kind, prep: f.prep.trim() || null, group: f.group.trim() || null };
    if (line.added) patch.raw = [qtyText({ ...line, ...patch }), line.display, patch.prep ? `, ${patch.prep}` : ''].filter(Boolean).join(' ').replace(' ,', ',');
    onSave(patch);
  }
  return (
    <Sheet title={line.added && line.qty_lo == null ? 'Add amount' : 'Edit ingredient'} onClose={onClose}>
      <div className="stack" style={{ gap: 12 }}>
        <div className="list-row" style={{ border: '1px solid var(--pole)', borderRadius: 12, padding: '10px 12px' }}>
          {line.sub_recipe_id && <Icon name="link" size={18} />}
          <span style={{ flex: 1 }}><b>{line.display}</b><br /><span className="muted" style={{ fontSize: 13 }}>{line.sub_recipe_id ? 'Your recipe, used as a sub-recipe' : line.new_sub_recipe && !line.ingredient_id ? 'New sub-recipe, saved empty for you to fill in' : isNew ? 'Not in the ingredient list yet' : 'Ingredient'}</span></span>
          <button className="btn quiet" style={{ minHeight: 36, padding: '0 10px' }} onClick={onChange}>Change</button>
        </div>
        {isNew && <button className="btn secondary block" onClick={onNew}><Icon name="spark" size={18} />Create “{line.display}” as a new ingredient</button>}
        <label className="field">How much<select className="select" value={f.kind} onChange={(e) => set({ kind: e.target.value })}>{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        {(f.kind === 'exact' || f.kind === 'optional' || f.kind === 'as_needed') && (
          <div className="row">
            <label className="field" style={{ flex: 1 }}>Amount<input className="input num" inputMode="decimal" autoFocus={line.added} value={f.qty_lo} onChange={(e) => set({ qty_lo: e.target.value })} placeholder="200" /></label>
            <label className="field" style={{ flex: 1 }}>to (optional)<input className="input num" inputMode="decimal" value={f.qty_hi} onChange={(e) => set({ qty_hi: e.target.value })} placeholder="250" /></label>
            <label className="field" style={{ width: 100 }}>Unit<select className="select" value={f.unit} onChange={(e) => set({ unit: e.target.value })}>{UNITS.map((u) => <option key={u} value={u}>{u || '—'}</option>)}</select></label>
          </div>
        )}
        <div className="row">
          <label className="field" style={{ flex: 1 }}>Prep<input className="input" value={f.prep} onChange={(e) => set({ prep: e.target.value })} placeholder="chopped" /></label>
          <label className="field" style={{ flex: 1 }}>Part of<input className="input" value={f.group} onChange={(e) => set({ group: e.target.value })} placeholder="Dressing" /></label>
        </div>
        <div className="row">
          <button className="btn quiet" style={{ color: 'var(--danger)' }} onClick={onRemove}><Icon name="trash" size={18} />Remove</button>
          <button className="btn primary" style={{ flex: 1 }} onClick={save}>Done</button>
        </div>
      </div>
    </Sheet>
  );
}

const STATUS: Record<string, [string, string]> = { matched: ['ok', '✓ matched'], linked: ['ok', '✓ linked to your recipe'], estimate: ['suggest', '≈ estimated for shopping'], suggest: ['suggest', '? check this match'], new: ['new', '+ New ingredient'] };

export default function Review() {
  const { id } = useParams();
  const nav = useNavigate();
  const loc = useLocation();
  const toast = useToast();
  const dishIds: number[] = (loc.state as any)?.dish ?? [];
  const [job, setJob] = useState<any>(null);
  const [recipes, setRecipes] = useState<any[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [meta, setMeta] = useState<any>(null);
  const [pick, setPick] = useState<number | null>(null);
  const [create, setCreate] = useState<number | null>(null);
  const [edit, setEdit] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => { api('/meta').then(setMeta); }, []);
  useEffect(() => {
    let live = true;
    const poll = async () => {
      const j = await api(`/imports/${id}`);
      if (!live) return;
      setJob(j);
      if (j.status === 'ready' && !recipes) setRecipes(j.draft.recipes.map((r: any) => ({ ...r, cover: dishIds[0] ?? null })));
      if (j.status === 'pending' || j.status === 'reading') setTimeout(poll, 1200);
    };
    poll();
    return () => { live = false; };
  }, [id]);

  if (!job || job.status === 'pending' || job.status === 'reading') return (
    <main className="screen"><TopBar title={job?.mode === 'find' ? 'Finding a recipe…' : 'Reading your recipe…'} back="/add" /><Spinner /><p className="muted" style={{ textAlign: 'center' }}>{job?.mode === 'find' ? 'AI is writing a recipe for you to check. This takes a few seconds.' : job?.photo_ids?.length ? 'Reading the photos. Handwriting can take up to a minute.' : 'Reading…'}</p></main>
  );
  if (job.status === 'failed') return (
    <main className="screen"><TopBar title="Couldn't read it" back="/add" /><div className="banner danger">{job.error}</div>
      <div className="stack" style={{ marginTop: 14 }}><button className="btn secondary" onClick={() => api(`/imports/${id}/retry`, { method: 'POST' }).then(() => location.reload())}>Try again</button><button className="btn quiet" onClick={() => nav('/add/manual')}>Type it in instead</button></div></main>
  );
  if (!recipes || !meta) return <Spinner />;
  if (!recipes.length) return <main className="screen"><TopBar title="No recipe found" back="/add" /><p className="muted">Nothing that looks like a recipe was found. Add the ingredients as a list, or type it in by hand.</p></main>;
  const r = recipes[idx];
  const set = (p: any) => setRecipes(recipes.map((x, i) => (i === idx ? { ...x, ...p } : x)));
  const setLine = (k: number, p: any) => set({ lines: r.lines.map((l: any, i: number) => (i === k ? { ...l, ...p } : l)) });
  const draft = job.draft;

  async function saveAll() {
    setSaving(true);
    try {
      const res = await api(`/imports/${id}/confirm`, { body: { recipes: recipes!.map((x) => ({ ...x, photo_ids: [...(job.photo_ids ?? []), ...(x.cover ? [x.cover] : [])] })), cover_photo_ids: recipes!.map((x) => x.cover) } });
      toast(`${res.ids.length} recipe${res.ids.length > 1 ? 's' : ''} saved`);
      nav(res.ids.length === 1 ? `/recipe/${res.ids[0]}` : '/', { replace: true });
    } catch (e: any) { toast(e.message); setSaving(false); }
  }
  const problems = r.lines.filter((l: any) => l.status === 'new' && !l.new_sub_recipe).length;
  return (
    <main className="screen warm" style={{ paddingBottom: 120 }}>
      <TopBar title={`Review · ${recipes.length} recipe${recipes.length > 1 ? 's' : ''} found`} back="/add" right={<span className="muted" style={{ fontWeight: 600, paddingRight: 8 }}>{idx + 1} of {recipes.length}</span>} />
      <div className="row" style={{ gap: 6, margin: '0 0 10px' }}>{recipes.map((_, i) => <button key={i} aria-label={`Recipe ${i + 1}`} onClick={() => setIdx(i)} style={{ flex: 1, height: 6, border: 0, borderRadius: 3, background: i === idx ? 'var(--spice-red)' : 'var(--pole)', cursor: 'pointer' }} />)}</div>
      {draft.warnings?.map((w: string) => <div key={w} className="banner suggest" style={{ marginBottom: 8 }}>{w}</div>)}
      <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>{draft.method === 'rules' ? '✓ Read on the server, no AI used' : `${draft.mode === 'find' ? 'Found by' : 'Read with'} ${draft.ai?.connection ?? 'AI'}${draft.ai ? ` · $${draft.ai.costUsd.toFixed(3)}` : ''}`}</div>

      <div className="row" style={{ alignItems: 'center' }}>
        <Octa n={r.yield_kind === 'quantity' ? `${r.yield_qty}${r.yield_unit ?? ''}` : r.yield_qty} word={r.yield_kind === 'quantity' ? 'MAKES' : 'SERVES'} />
        <div style={{ flex: 1 }}>
          <input className="input" aria-label="Recipe title" value={r.title} onChange={(e) => set({ title: e.target.value })} style={{ fontWeight: 800, fontSize: 20 }} />
        </div>
      </div>
      <div className="row" style={{ marginTop: 10, flexWrap: 'wrap' }}>
        <label className="field" style={{ width: 110 }}>{r.yield_kind === 'quantity' ? `Makes (${r.yield_unit ?? ''})` : 'Serves'}<input className="input num" inputMode="decimal" value={r.yield_qty} onChange={(e) => set({ yield_qty: Number(e.target.value) || 1, servings_guessed: false })} /></label>
        <label className="field" style={{ flex: 1 }}>Cuisine<input className="input" list="rv-c" value={r.cuisine ?? ''} onChange={(e) => set({ cuisine: e.target.value })} /></label>
        <label className="field" style={{ flex: 1 }}>Source<input className="input" list="rv-s" value={r.source ?? ''} onChange={(e) => set({ source: e.target.value })} /></label>
      </div>
      {r.servings_guessed && <p className="muted" style={{ fontSize: 13 }}>Servings weren't written, so 4 is a guess. Change it if needed.</p>}
      <datalist id="rv-c">{meta.cuisines.map((c: string) => <option key={c} value={c} />)}</datalist>
      <datalist id="rv-s">{meta.sources.map((c: string) => <option key={c} value={c} />)}</datalist>
      <div className="chips" style={{ marginTop: 10 }}>
        {[...r.labels.filter((l: string) => !meta.labels.slice(0, 14).includes(l)), ...meta.labels.slice(0, 14)].map((l: string) => { const on = r.labels.includes(l); return <button key={l} className={`chip${on ? '' : ''}`} aria-pressed={on} onClick={() => set({ labels: on ? r.labels.filter((x: string) => x !== l) : [...r.labels, l] })}>{on ? l : `+ ${l}`}</button>; })}
      </div>

      <h2 className="h2">Ingredients · {r.lines.length}</h2>
      {problems > 0 && <div className="banner suggest">{problems} ingredient{problems > 1 ? 's are' : ' is'} not in the list yet. Tap “+ New ingredient” to add it (AI can fill it in), or “Link” to use one that exists or one of your recipes.</div>}
      <p className="muted" style={{ fontSize: 13, margin: '0 0 4px' }}>Tap a line to change the amount, swap the ingredient or link one of your recipes.</p>
      {r.lines.map((l: any, k: number) => {
        const [cls, txt] = l.new_sub_recipe && !l.ingredient_id && !l.sub_recipe_id ? ['ok', `↳ new sub-recipe “${l.new_sub_recipe}”`] : STATUS[l.status] ?? STATUS.new;
        const isNew = l.status === 'new' && !l.new_sub_recipe && !l.ingredient_id && !l.sub_recipe_id;
        return (
          <div key={k} className="line" role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => setEdit(k)} onKeyDown={(e) => e.key === 'Enter' && setEdit(k)}>
            <div className="n">{l.sub_recipe_id && <Icon name="link" size={15} />} {l.display}{l.group && <span> · {l.group}</span>}{l.prep && <span>, {l.prep}</span>}</div>
            <div className="q">{qtyText(l) || <span className="muted" style={{ fontWeight: 500 }}>add amount</span>}</div>
            <div className="raw" onClick={(e) => e.stopPropagation()}>{!l.added && <>“{l.raw}”</>}
              {isNew ? <button className="pill new" style={{ cursor: 'pointer' }} onClick={() => setCreate(k)}>{txt}</button> : <span className={`pill ${cls}`}>{txt}</span>}
              {l.alternatives?.map((a: any) => <button key={a.id} className="pill suggest" style={{ cursor: 'pointer', border: 0 }} onClick={() => setLine(k, { ingredient_id: a.id, display: a.name, status: 'matched', alternatives: [] })}>or {a.name}?</button>)}
              <button className="pill" style={{ cursor: 'pointer', border: '1px solid var(--pole)', background: '#fff' }} onClick={() => setPick(k)}><Icon name="link" size={13} /> Link</button>
              <button className="pill" style={{ cursor: 'pointer', border: 0, background: 'none', color: 'var(--danger)' }} aria-label={`Remove ${l.display}`} onClick={() => set({ lines: r.lines.filter((_: any, i: number) => i !== k) })}>remove</button>
            </div>
          </div>
        );
      })}
      <button className="btn secondary block" style={{ marginTop: 12 }} onClick={() => setAdding(true)}><Icon name="plus" size={20} />Add ingredient or recipe</button>

      <h2 className="h2">Steps · {r.steps.length}</h2>
      {r.steps.map((s: string, k: number) => <textarea key={k} className="textarea" rows={2} style={{ marginBottom: 8 }} value={s} aria-label={`Step ${k + 1}`} onChange={(e) => set({ steps: r.steps.map((x: string, i: number) => (i === k ? e.target.value : x)) })} />)}
      <button className="btn quiet" onClick={() => set({ steps: [...r.steps, ''] })}>+ Add step</button>
      <h2 className="h2">Story</h2>
      <textarea className="textarea" rows={3} value={r.story ?? ''} onChange={(e) => set({ story: e.target.value })} placeholder="The little story behind it (optional)" />

      {(dishIds.length > 0 || job.photo_ids?.length > 0) && (<>
        <h2 className="h2">Cover photo</h2>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          {[...dishIds].map((pid) => <button key={pid} onClick={() => set({ cover: pid })} aria-pressed={r.cover === pid} style={{ padding: 0, width: 84, height: 104, borderRadius: 10, overflow: 'hidden', border: r.cover === pid ? '3px solid var(--spice-red)' : '1px solid var(--pole)', cursor: 'pointer' }}><img src={photoUrl(pid, true)!} alt="Dish" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></button>)}
          <button className="btn quiet" onClick={() => set({ cover: null })}>No cover</button>
        </div>
      </>)}
      <button className="btn quiet" style={{ marginTop: 14 }} onClick={() => api(`/imports/${id}/retry`, { method: 'POST' }).then(() => location.reload())}><Icon name="spark" size={18} />Read again, more carefully</button>

      <div className="bottom-actions">
        {idx < recipes.length - 1 ? <button className="btn secondary" onClick={() => setIdx(idx + 1)}>Next recipe</button> : <button className="btn secondary" onClick={() => setIdx(Math.max(0, idx - 1))} disabled={idx === 0}>Previous</button>}
        <button className="btn primary" disabled={saving} onClick={saveAll}>{saving ? 'Saving…' : recipes.length > 1 ? `Save all ${recipes.length}` : 'Save recipe'}</button>
      </div>
      {pick != null && <IngredientPicker allowRecipes initial={r.lines[pick].added ? '' : r.lines[pick].name} onClose={() => setPick(null)} onPick={(p) => { setLine(pick, p.kind === 'ingredient' ? { ingredient_id: p.id, sub_recipe_id: null, new_sub_recipe: null, display: p.name, status: 'matched', alternatives: [] } : { sub_recipe_id: p.id, ingredient_id: null, new_sub_recipe: null, display: p.name, status: 'linked', alternatives: [] }); setPick(null); }} />}
      {adding && <IngredientPicker allowRecipes onClose={() => setAdding(false)} onPick={(p) => {
        const line = { raw: p.name, name: p.name, display: p.name, qty_lo: null, qty_hi: null, unit: null, kind: 'exact', prep: null, note: null, ratio_pct: null, group: null, alternatives: [], added: true,
          ...(p.kind === 'ingredient' ? { ingredient_id: p.id, sub_recipe_id: null, new_sub_recipe: null, status: 'matched' } : { ingredient_id: null, sub_recipe_id: p.id, new_sub_recipe: null, status: 'linked' }) };
        set({ lines: [...r.lines, line] }); setAdding(false); setEdit(r.lines.length);
      }} />}
      {create != null && <NewIngredient name={r.lines[create].display} onClose={() => setCreate(null)} onCreated={(iid, name) => { setLine(create, { ingredient_id: iid, display: name, status: 'matched', new_sub_recipe: null, alternatives: [] }); setCreate(null); }} />}
      {edit != null && r.lines[edit] && pick == null && create == null && <LineSheet key={`${edit}-${r.lines[edit].display}`} line={r.lines[edit]} onClose={() => setEdit(null)}
        onSave={(p) => { setLine(edit, p); setEdit(null); }} onRemove={() => { set({ lines: r.lines.filter((_: any, i: number) => i !== edit) }); setEdit(null); }}
        onChange={() => setPick(edit)} onNew={() => setCreate(edit)} />}
    </main>
  );
}
