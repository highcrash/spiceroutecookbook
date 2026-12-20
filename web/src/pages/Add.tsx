import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, photoUrl } from '../api';
import { Icon } from '../components/Icon';
import { TopBar, useToast } from '../components/ui';

/** Only a dish name ("Greek Salad", "beef bhuna for 6"): same test as the server. */
export function looksLikeDishName(text: string): boolean {
  const t = text.trim();
  if (!t || t.length > 80) return false;
  if (t.split(/\n+/).filter((l) => l.trim()).length > 2) return false;
  if (/[,;:]|\b\d+\s*(g|gm|kg|ml|tsp|tbsp|cup|ta|pc|chamoch)\b/i.test(t)) return false;
  return t.split(/\s+/).length <= 8;
}

export default function Add() {
  const nav = useNavigate();
  const toast = useToast();
  const [text, setText] = useState(() => localStorage.getItem('sr_quick_draft') ?? '');
  const [notes, setNotes] = useState<{ id: number }[]>([]);
  const [dish, setDish] = useState<{ id: number }[]>([]);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [ai, setAi] = useState<any>(null);
  const [asWritten, setAsWritten] = useState(false);
  const noteRef = useRef<HTMLInputElement>(null);
  const dishRef = useRef<HTMLInputElement>(null);
  useEffect(() => { api('/ai/status').then(setAi).catch(() => {}); }, []);
  useEffect(() => { localStorage.setItem('sr_quick_draft', text); }, [text]);

  async function upload(files: FileList | null, kind: 'scan' | 'dish') {
    if (!files?.length) return;
    setUploading(true);
    try {
      const f = new FormData(); for (const x of Array.from(files)) f.append('file', x);
      const r = await api(`/photos?kind=${kind}`, { form: f });
      kind === 'scan' ? setNotes((n) => [...n, ...r.items]) : setDish((n) => [...n, ...r.items]);
    } catch (e: any) { toast(e.message); } finally { setUploading(false); }
  }
  async function read() {
    setBusy(true);
    try {
      const r = await api('/imports', { body: { text, photo_ids: notes.map((n) => n.id), mode: find ? 'find' : 'read' } });
      localStorage.removeItem('sr_quick_draft');
      nav(`/add/review/${r.id}`, { state: { dish: dish.map((d) => d.id) } });
    } catch (e: any) { toast(e.message); setBusy(false); }
  }
  const thumb = (p: { id: number }, remove: () => void, label: string) => (
    <div key={p.id} style={{ position: 'relative', width: 84, height: 104, flexShrink: 0, borderRadius: 10, overflow: 'hidden', background: 'var(--pole)' }}>
      <img src={photoUrl(p.id, true)!} alt={label} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      <button aria-label={`Remove ${label}`} onClick={remove} style={{ position: 'absolute', top: 4, right: 4, width: 28, height: 28, borderRadius: 14, border: 0, background: 'rgba(0,0,0,.7)', color: '#fff', fontSize: 16, cursor: 'pointer' }}>×</button>
    </div>
  );
  const canRead = text.trim().length > 0 || notes.length > 0;
  const nameOnly = !notes.length && looksLikeDishName(text);
  const find = nameOnly && !asWritten;
  const textAi = ai?.available?.PARSE_TEXT;
  const photoAi = ai?.available?.READ_PHOTO;
  return (
    <main className="screen" style={{ paddingBottom: 150 }}>
      <TopBar title="Add recipe" back="/" />
      <div role="tablist" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', background: '#f1ede6', borderRadius: 10, padding: 4, marginBottom: 14 }}>
        <button role="tab" aria-selected="true" style={{ height: 40, border: 0, borderRadius: 8, background: '#fff', fontWeight: 700, boxShadow: '0 1px 3px rgba(0,0,0,.1)' }}>Quick add</button>
        <Link role="tab" aria-selected="false" to="/add/manual" style={{ display: 'grid', placeItems: 'center', height: 40, borderRadius: 8, fontWeight: 600, color: 'var(--ink-muted)' }}>Manual</Link>
      </div>
      <label className="field" htmlFor="qa">Write or paste your recipe, any language</label>
      <textarea id="qa" className="textarea" rows={9} style={{ marginTop: 6 }} value={text} onChange={(e) => setText(e.target.value)}
        placeholder={'Prawn Chowder (6 jon)\nSeafood stock 1 liter, chingri 500 gm, 2 ta alu kuchi, lobon sad moto…\nButter e peyaj bhejo, alu dao…'} />
      <p className="muted" style={{ fontSize: 13, margin: '6px 0 0' }}>Only know the name? Type just the dish, like <b>Greek Salad</b> or <b>beef bhuna for 6</b>, and AI finds a recipe for you to change.</p>
      {nameOnly && (
        <div className="banner suggest" style={{ marginTop: 10, display: 'flex', gap: 10, alignItems: 'center' }}>
          <Icon name="spark" size={20} />
          <span style={{ flex: 1 }}>{find ? <>AI will find a recipe for <b>{text.trim()}</b>. You can change, add or remove anything before saving.</> : 'This will be read as written.'}</span>
          <button className="btn quiet" style={{ minHeight: 36, padding: '0 10px' }} onClick={() => setAsWritten(!asWritten)}>{find ? 'Read as written' : 'Find with AI'}</button>
        </div>
      )}
      {find && ai && !textAi && <div className="banner danger" style={{ marginTop: 8 }}>Finding recipes needs AI, which isn't set up yet. The admin can add it in More → AI usage & limits.</div>}

      <div className="between" style={{ margin: '18px 0 8px' }}><b style={{ fontSize: 14 }}>Photos of notes · {notes.length}</b><span className="muted" style={{ fontSize: 13 }}>pages are read in order</span></div>
      <div className="row" style={{ overflowX: 'auto', margin: '0 -16px', padding: '0 16px', gap: 10 }}>
        <button className="btn secondary" style={{ width: 84, height: 104, flexDirection: 'column', padding: 0, flexShrink: 0, borderStyle: 'dashed', fontSize: 13 }} onClick={() => noteRef.current?.click()} disabled={uploading}><Icon name="camera" />{uploading ? 'Uploading' : 'Add pages'}</button>
        {notes.map((p, i) => thumb(p, () => setNotes(notes.filter((x) => x.id !== p.id)), `note page ${i + 1}`))}
      </div>
      <input ref={noteRef} type="file" accept="image/*" multiple hidden onChange={(e) => { upload(e.target.files, 'scan'); e.target.value = ''; }} />

      <div className="between" style={{ margin: '18px 0 8px' }}><b style={{ fontSize: 14 }}>Dish photo (optional)</b></div>
      <div className="row" style={{ gap: 10 }}>
        <button className="btn secondary" style={{ width: 84, height: 104, flexDirection: 'column', padding: 0, borderStyle: 'dashed', fontSize: 13 }} onClick={() => dishRef.current?.click()} disabled={uploading}><Icon name="camera" />Add dish</button>
        {dish.map((p) => thumb(p, () => setDish(dish.filter((x) => x.id !== p.id)), 'dish photo'))}
      </div>
      <input ref={dishRef} type="file" accept="image/*" hidden onChange={(e) => { upload(e.target.files, 'dish'); e.target.value = ''; }} />

      <p className="muted" style={{ fontSize: 13, lineHeight: '19px', marginTop: 14 }}>Several recipes in one note or photo? They are split for you. A recipe that runs onto another page is joined up.</p>
      {notes.length > 0 && ai && !photoAi && <div className="banner suggest">Reading photos needs AI, which isn't set up yet. The admin can add it in More → AI usage & limits. You can still type the recipe.</div>}
      {ai?.limitReached && <div className="banner danger">AI limit reached for this month. Typed recipes still work; photos wait until next month or until the admin raises the limit.</div>}
      <div className="bottom-actions" style={{ gridAutoFlow: 'row' }}>
        <button className="btn primary block" disabled={!canRead || busy || uploading} onClick={read}><Icon name="spark" size={20} />{busy ? (find ? 'Finding…' : 'Reading…') : find ? 'Find recipe with AI' : 'Read recipe'}</button>
        <span className="muted" style={{ fontSize: 12, textAlign: 'center' }}>{find ? 'Uses one AI request' : notes.length ? 'Photos are read with AI' : 'Typed text is read on the server, no AI cost'}</span>
      </div>
    </main>
  );
}
