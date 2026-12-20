import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Sheet, useToast } from './ui';

export default function TellChange({ recipe, onClose, onApplied }: { recipe: any; onClose: () => void; onApplied: (summary: string, undoVersion?: any) => void }) {
  const toast = useToast();
  const [text, setText] = useState('');
  const [preview, setPreview] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    try { setPreview(await api(`/recipes/${recipe.id}/change/preview`, { body: { text, servings: recipe.target } })); } catch (e: any) { toast(e.message); } finally { setBusy(false); }
  }
  async function apply() {
    setBusy(true);
    try {
      await api(`/recipes/${recipe.id}/change/apply`, { body: { recipe: preview.recipe, summary: preview.summary } });
      const v = await api(`/recipes/${recipe.id}/versions`);
      onApplied(`${preview.changes.filter((c: any) => c.kind !== 'step').length} change${preview.changes.length > 1 ? 's' : ''}`, v.items[0]);
    } catch (e: any) { toast(e.message); setBusy(false); }
  }
  if (preview) {
    const n = preview.changes.length;
    return (
      <Sheet title={n ? `${n} change${n > 1 ? 's' : ''}` : 'Nothing to change'} onClose={onClose}>
        <span className={`pill ${preview.method === 'rules' ? 'ok' : 'suggest'}`}>{preview.method === 'rules' ? '✓ Understood without AI' : 'Read with AI'}</span>
        <div style={{ marginTop: 10, borderTop: '1px solid var(--pole)' }}>
          {preview.changes.map((c: any, i: number) => (
            <div key={i} style={{ padding: '12px 0', borderBottom: '1px solid var(--pole)' }}>
              <div className="eyebrow">{c.where}</div>
              {c.kind === 'step' ? <div style={{ fontSize: 15, lineHeight: '22px', marginTop: 2 }}><s style={{ color: 'var(--danger)' }}>{c.before}</s><br />{c.after}</div>
                : c.kind === 'remove' ? <div style={{ fontWeight: 600, marginTop: 2 }}><s style={{ color: 'var(--danger)' }}>{c.before}</s> removed</div>
                : c.kind === 'add' ? <div style={{ fontWeight: 600, marginTop: 2 }}>+ {c.after}</div>
                : <div style={{ fontWeight: 600, marginTop: 2 }}><s style={{ color: 'var(--danger)', fontWeight: 400 }}>{c.before}</s> → <b>{c.after}</b></div>}
            </div>
          ))}
        </div>
        {preview.unresolved.length > 0 && <div className="banner suggest" style={{ marginTop: 10 }}>Couldn't place: “{preview.unresolved.join('”, “')}”. {preview.ai_note ?? 'Try saying it another way, or edit by hand.'}</div>}
        <p className="muted" style={{ fontSize: 13 }}>Cost and nutrition update after you apply.</p>
        <div className="row" style={{ marginTop: 10 }}>
          <button className="btn secondary" style={{ flex: 1 }} onClick={() => setPreview(null)}>Change text</button>
          <button className="btn primary" style={{ flex: 1 }} disabled={!n || busy} onClick={apply}>Apply</button>
        </div>
      </Sheet>
    );
  }
  return (
    <Sheet title="What should change?" onClose={onClose}>
      <p className="muted" style={{ marginTop: 0 }}>Write it like you'd say it, in English, Banglish or Bangla.</p>
      <textarea className="textarea" rows={3} autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Feta cheese 100 gm, don't use paprika" />
      <div className="chips" style={{ marginTop: 10 }}>
        {['olive oil 30 ml', 'lebur bodole vinegar', 'serves 6', 'add 2 ta kacha morich'].map((s) => <button key={s} className="chip label" style={{ cursor: 'pointer' }} onClick={() => setText(text ? `${text}, ${s}` : s)}>e.g. {s}</button>)}
      </div>
      <button className="btn primary block" style={{ marginTop: 14 }} disabled={!text.trim() || busy} onClick={go}>{busy ? 'Reading…' : 'Preview changes'}</button>
      <Link className="btn quiet block" style={{ marginTop: 6 }} to={`/recipe/${recipe.id}/edit`}>Edit by hand instead</Link>
    </Sheet>
  );
}
