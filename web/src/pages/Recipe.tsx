import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, photoUrl, taka, minutes, hasBangla } from '../api';
import { Icon } from '../components/Icon';
import { Stepper, Spinner, Sheet, useToast, Octa } from '../components/ui';
import AddToCookList from '../components/AddToCookList';
import TellChange from '../components/TellChange';
import { PhotoSlider, PhotoEditor } from '../components/Photos';

export default function Recipe() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const [r, setR] = useState<any>(null);
  const [servings, setServings] = useState<number | null>(null);
  const [err, setErr] = useState('');
  const [editMenu, setEditMenu] = useState(false);
  const [tell, setTell] = useState(false);
  const [adding, setAdding] = useState(false);
  const [versions, setVersions] = useState<any[] | null>(null);
  const [photoSheet, setPhotoSheet] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);

  const load = (s?: number | null) => api(`/recipes/${id}${s ? `?servings=${s}` : ''}`).then((d) => { setR(d); if (servings == null) setServings(d.yield_qty); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [id]);
  useEffect(() => { if (r && servings && servings !== r.target) load(servings); }, [servings]);

  if (err) return <main className="screen"><p className="banner danger">{err}</p><Link to="/" className="btn secondary">Back to the book</Link></main>;
  if (!r) return <Spinner />;
  const qtyYield = r.yield_kind === 'quantity';
  const groups: { title: string | null; lines: any[] }[] = [];
  for (const l of r.lines) { const g = groups.find((x) => x.title === (l.group ?? null)); if (g) g.lines.push(l); else groups.push({ title: l.group ?? null, lines: [l] }); }
  const t = r.totals;
  const ps = t.per_serving;
  const est = t.estimatedShare > 0.1;
  const macro = (ps.protein * 4 + ps.carbs * 4 + ps.fat * 9) || 1;

  async function del() {
    if (!confirm(`Delete "${r.title}"? This can't be undone.`)) return;
    try { await api(`/recipes/${id}`, { method: 'DELETE' }); toast('Recipe deleted'); nav('/'); } catch (e: any) { toast(e.message); }
  }
  async function restore(v: any) {
    await api(`/recipes/${id}/restore/${v.id}`, { method: 'POST' });
    toast(`Restored version ${v.version}`); setVersions(null); load(servings);
  }
  async function cooked() {
    await api(`/recipes/${id}/cooked`, { body: { servings } }); toast('Marked as cooked today'); load(servings);
  }

  const dishIds: number[] = r.photos.filter((x: any) => x.kind === 'dish').map((x: any) => Number(x.id));
  return (
    <main className="screen warm" style={{ paddingTop: 0 }}>
      <div className="cover">
        <PhotoSlider ids={dishIds} title={r.title} />
        <div className="top">
          <button className="icon-btn" aria-label="Back" onClick={() => nav(-1)}><Icon name="back" /></button>
          <span className="row" style={{ gap: 8 }}>
            <button className="edit" aria-label={dishIds.length ? 'Change photos' : 'Add a photo'} onClick={() => setPhotoSheet(true)}><Icon name="camera" size={18} />{dishIds.length ? '' : 'Photo'}</button>
            <button className="edit" onClick={() => setEditMenu(true)}><Icon name="edit" size={18} />Edit</button>
          </span>
        </div>
        <div className="txt">
          {(r.source || r.cuisine) && <div className="eyebrow" style={{ color: '#fff' }}>{[r.source && `Source · ${r.source}`, r.cuisine].filter(Boolean).join(' · ')}</div>}
          <h1 lang={hasBangla(r.title) ? 'bn' : undefined}>{r.title}</h1>
          <div style={{ fontSize: 14, fontWeight: 600 }}>{[minutes(r), r.title_bn, r.cooked_count ? `cooked ${r.cooked_count}×` : ''].filter(Boolean).join(' · ')}</div>
        </div>
      </div>

      {r.labels.length > 0 && <div className="chips" style={{ marginTop: 14 }}>{r.labels.map((l: string) => <span key={l} className="chip label">{l}</span>)}</div>}
      {r.is_placeholder && <div className="banner suggest" style={{ marginTop: 12 }}>This recipe was created as a placeholder. Tap Edit to fill it in.</div>}

      <div className="between" style={{ marginTop: 14, flexWrap: 'wrap' }}>
        {qtyYield ? <Stepper value={servings ?? r.yield_qty} onChange={setServings} label="Amount to make" unit={r.yield_unit ?? ''} />
          : <Stepper value={servings ?? r.yield_qty} onChange={setServings} label="Servings" />}
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 20, fontWeight: 800 }}>{t.priced ? '≈ ' + taka(t.cost) : '–'}</div>
          <div className="muted" style={{ fontSize: 13 }}>{t.priced && !qtyYield ? `${taka(ps.cost)} a serving` : t.unpriced.length ? `${t.unpriced.length} without price` : ''}</div>
        </div>
      </div>

      {t.kcal > 0 && (
        <section className="panel nutri" style={{ marginTop: 14 }} aria-label="Nutrition per serving">
          <div className="between"><span className="eyebrow">{qtyYield ? 'Whole batch' : 'Per serving'}</span>{est && <span className="pill suggest">≈ includes estimates</span>}</div>
          <div style={{ fontSize: 30, fontWeight: 800 }}>{est ? '≈ ' : ''}{Math.round((qtyYield ? t.kcal : ps.kcal) / 5) * 5} <span className="muted" style={{ fontSize: 14, fontWeight: 500 }}>kcal{!qtyYield && ` · ${Math.round(t.kcal / 5) * 5} total`}</span></div>
          <div className="bar"><span style={{ flex: ps.protein * 4 / macro, background: 'var(--road)' }} /><span style={{ flex: ps.carbs * 4 / macro, background: 'var(--road-dash)', boxShadow: 'inset 0 0 0 1px var(--line-strong)' }} /><span style={{ flex: ps.fat * 9 / macro, background: 'var(--spice-red)' }} /></div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', fontSize: 13 }}>
            {[['Protein', ps.protein], ['Carbs', ps.carbs], ['Fat', ps.fat]].map(([k, v]) => <span key={k as string}>{k}<b style={{ display: 'block', fontSize: 16 }}>{Math.round(v as number)} g</b></span>)}
          </div>
          <p className="muted" style={{ fontSize: 12, margin: '10px 0 0' }}>Estimated from ingredients, not lab tested.{t.noNutrition.length ? ` ${t.noNutrition.length} ingredient${t.noNutrition.length > 1 ? 's' : ''} without nutrition.` : ''}</p>
        </section>
      )}

      <h2 className="h2">Ingredients</h2>
      {t.missing_sub?.length > 0 && <div className="banner suggest">Sub-recipe to fill in: {t.missing_sub.join(', ')}</div>}
      {groups.map((g, gi) => (
        <div key={gi}>
          {g.title && <div className="group-title">{g.title}</div>}
          {g.lines.map((l: any) => {
            const to = l.sub_recipe_id ? `/recipe/${l.sub_recipe_id}` : l.ingredient_id ? `/ingredient/${l.ingredient_id}` : null;
            const inner = (<>
              <div className="n">{l.sub_recipe_id && <span style={{ marginRight: 4 }}><Icon name="link" size={15} /></span>}{l.display_name}{l.banglish && l.banglish.toLowerCase() !== String(l.display_name).toLowerCase() && <span> · {l.banglish}</span>}{l.prep && <span>, {l.prep}</span>}</div>
              <div className="q">{l.qty_text}</div>
              {(l.est_text || l.note) && <div className="raw">{l.note && <span>{l.note}</span>}{l.est_text && <span className="pill suggest">{l.est_text}</span>}</div>}
            </>);
            return to ? <Link key={l.id} to={to} className="line">{inner}</Link> : <div key={l.id} className="line">{inner}</div>;
          })}
        </div>
      ))}

      <h2 className="h2">Steps</h2>
      <ol style={{ margin: 0, paddingLeft: 22, fontSize: 16, lineHeight: '25px' }}>
        {r.steps.map((s: any) => <li key={s.id} style={{ marginBottom: 8 }}>{s.text}{s.timer_sec ? <span className="pill ok" style={{ marginLeft: 6 }}><Icon name="timer" size={13} /> {Math.round(s.timer_sec / 60)} min</span> : null}</li>)}
      </ol>

      {r.story && (<><h2 className="h2">Story</h2><div className="story">{r.story}</div></>)}

      {(r.uses.length > 0 || r.used_in.length > 0) && (<>
        <h2 className="h2">Linked recipes</h2>
        {r.uses.map((u: any) => <Link key={u.id} to={`/recipe/${u.id}`} className="list-row"><Icon name="link" size={18} /><span style={{ flex: 1 }}>Uses <b>{u.title}</b></span></Link>)}
        {r.used_in.map((u: any) => <Link key={u.id} to={`/recipe/${u.id}`} className="list-row"><Icon name="link" size={18} /><span style={{ flex: 1 }}>Used in <b>{u.title}</b></span></Link>)}
      </>)}

      <h2 className="h2">History</h2>
      {r.history.map((h: any, i: number) => (
        <div key={i} className="row" style={{ alignItems: 'flex-start', padding: '10px 0', borderBottom: '1px solid var(--pole)' }}>
          <span className="timeline-dot" style={{ background: h.kind === 'cooked' ? 'var(--spice-red)' : 'var(--ok)' }} />
          <div><div style={{ fontWeight: 700 }}>{h.kind === 'cooked' ? `Cooked${h.servings ? ` · ${h.servings} servings` : ''}` : `Changed · ${h.detail}`}</div>
            <div className="muted" style={{ fontSize: 13 }}>{new Date(h.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}{h.kind === 'cooked' && h.detail ? ` · ${h.detail}` : ''}</div></div>
        </div>
      ))}
      <div className="row" style={{ alignItems: 'flex-start', padding: '10px 0' }}>
        <span className="timeline-dot" style={{ background: 'var(--road)' }} />
        <div><div style={{ fontWeight: 700 }}>Created</div><div className="muted" style={{ fontSize: 13 }}>{new Date(r.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} · version {r.version}</div></div>
      </div>
      <div className="row" style={{ flexWrap: 'wrap', marginTop: 8 }}>
        <button className="btn quiet" onClick={cooked}>Mark cooked today</button>
        <button className="btn quiet" onClick={() => api(`/recipes/${id}/versions`).then((v) => setVersions(v.items))}><Icon name="history" size={18} />Older versions</button>
      </div>

      {r.photos.filter((p: any) => p.kind === 'scan').length > 0 && (<>
        <h2 className="h2">Original notes</h2>
        <div className="row" style={{ flexWrap: 'wrap', gap: 14 }}>
          {r.photos.filter((p: any) => p.kind === 'scan').map((p: any) => <a key={p.id} href={photoUrl(p.id)!} target="_blank" rel="noreferrer"><img src={photoUrl(p.id, true)!} alt="Original handwritten note" style={{ width: 96, height: 120, objectFit: 'cover', borderRadius: 6, transform: 'rotate(-2deg)', boxShadow: 'var(--shadow-card)' }} /></a>)}
        </div>
      </>)}

      <div className="bottom-actions" style={{ bottom: 0 }}>
        <button className="btn secondary" onClick={() => setAdding(true)}><Icon name="listPlus" size={20} />Add to cook list</button>
        <Link className="btn primary" to={`/cook/new/start?recipe=${r.id}&servings=${servings}`}><Icon name="chef" size={20} />Cook now</Link>
      </div>

      {editMenu && (
        <Sheet title="Edit recipe" onClose={() => setEditMenu(false)}>
          <div className="stack" style={{ marginTop: 8 }}>
            <button className="btn primary block" onClick={() => { setEditMenu(false); setTell(true); }}><Icon name="spark" size={20} />Say what to change</button>
            <Link className="btn secondary block" to={`/recipe/${r.id}/edit`}><Icon name="edit" size={20} />Edit by hand</Link>
            <button className="btn secondary block" onClick={() => { setEditMenu(false); setPhotoSheet(true); }}><Icon name="camera" size={20} />Change photos</button>
            <button className="btn danger block" onClick={del}><Icon name="trash" size={20} />Delete recipe</button>
          </div>
        </Sheet>
      )}
      {photoSheet && (
        <Sheet title="Recipe photos" onClose={() => setPhotoSheet(false)}>
          <PhotoEditor ids={dishIds} busy={photoBusy}
            onChange={async (ids) => { const res = await api(`/recipes/${r.id}/photos`, { method: 'PUT', body: { ids } }); setR({ ...r, photos: res.photos, cover_photo_id: ids[0] ?? null }); }}
            onAdd={async (files) => { setPhotoBusy(true); try { const f = new FormData(); for (const x of Array.from(files)) f.append('file', x); const res = await api(`/recipes/${r.id}/photos`, { form: f }); setR({ ...r, photos: res.photos, cover_photo_id: res.photos.find((x: any) => x.kind === 'dish')?.id ?? null }); toast(files.length > 1 ? `${files.length} photos added` : 'Photo added'); } catch (e: any) { toast(e.message); } finally { setPhotoBusy(false); } }} />
          <button className="btn primary block" style={{ marginTop: 14 }} onClick={() => setPhotoSheet(false)}>Done</button>
        </Sheet>
      )}
      {tell && <TellChange recipe={r} onClose={() => setTell(false)} onApplied={(summary, undoVersion) => { setTell(false); load(servings); toast(`Recipe updated · ${summary}`, undoVersion ? () => restore(undoVersion).catch(() => {}) : undefined); }} />}
      {adding && <AddToCookList recipe={r} servings={servings ?? r.yield_qty} onClose={() => setAdding(false)} />}
      {versions && (
        <Sheet title="Older versions" onClose={() => setVersions(null)}>
          {versions.length === 0 && <p className="muted">No earlier versions yet.</p>}
          {versions.map((v) => (
            <div key={v.id} className="list-row">
              <div style={{ flex: 1 }}><div style={{ fontWeight: 700 }}>Version {v.version}</div><div className="muted" style={{ fontSize: 13 }}>{v.summary} · {new Date(v.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}{v.edited_by ? ` · ${v.edited_by}` : ''}</div></div>
              <button className="btn secondary" style={{ minHeight: 40 }} onClick={() => restore(v)}>Restore</button>
            </div>
          ))}
        </Sheet>
      )}
      <span hidden><Octa n={0} word="" /></span>
    </main>
  );
}
