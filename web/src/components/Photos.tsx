import { useEffect, useRef, useState } from 'react';
import { photoUrl } from '../api';
import { Icon } from './Icon';

/** Swipeable dish photos at the top of a recipe: scroll-snap slides, dots, "2 / 4" counter, tap for full screen. */
export function PhotoSlider({ ids, title }: { ids: number[]; title: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [full, setFull] = useState<number | null>(null);
  useEffect(() => { setAt(0); track.current?.scrollTo({ left: 0 }); }, [ids.join(',')]);
  const go = (k: number) => { const el = track.current; if (el) el.scrollTo({ left: k * el.clientWidth, behavior: 'smooth' }); };
  if (!ids.length) return <div style={{ height: '100%', display: 'grid', placeItems: 'center' }}><img src="/brand/spice-route-icon.svg" alt="" style={{ width: 90, opacity: .2 }} /></div>;
  return (
    <>
      <div ref={track} className="slides" aria-roledescription="carousel" aria-label={`${title} photos`}
        onScroll={(e) => { const el = e.currentTarget; setAt(Math.round(el.scrollLeft / Math.max(1, el.clientWidth))); }}>
        {ids.map((id, k) => (
          <img key={id} src={photoUrl(id)!} alt={k === 0 ? title : `${title}, photo ${k + 1}`} loading={k === 0 ? 'eager' : 'lazy'} onClick={() => setFull(k)} draggable={false} />
        ))}
      </div>
      {ids.length > 1 && <>
        <span className="slide-count">{at + 1} / {ids.length}</span>
        <div className="slide-dots" role="tablist">
          {ids.map((id, k) => <button key={id} role="tab" aria-selected={k === at} aria-label={`Photo ${k + 1}`} onClick={() => go(k)} />)}
        </div>
      </>}
      {full != null && <FullScreen ids={ids} start={full} title={title} onClose={() => setFull(null)} />}
    </>
  );
}

function FullScreen({ ids, start, title, onClose }: { ids: number[]; start: number; title: string; onClose: () => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(start);
  useEffect(() => { const el = track.current; if (el) el.scrollLeft = start * el.clientWidth; }, []);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  return (
    <div role="dialog" aria-label={`${title} photos`} style={{ position: 'fixed', inset: 0, zIndex: 80, background: '#000', display: 'flex', flexDirection: 'column' }}>
      <div className="row" style={{ color: '#fff', padding: '8px 8px 4px' }}>
        <button className="icon-btn" style={{ color: '#fff' }} aria-label="Close" onClick={onClose}><Icon name="close" /></button>
        <span style={{ flex: 1 }} />
        {ids.length > 1 && <b style={{ paddingRight: 12 }}>{at + 1} / {ids.length}</b>}
      </div>
      <div ref={track} className="slides" style={{ flex: 1 }} onScroll={(e) => { const el = e.currentTarget; setAt(Math.round(el.scrollLeft / Math.max(1, el.clientWidth))); }}>
        {ids.map((id, k) => <img key={id} src={photoUrl(id)!} alt={`${title}, photo ${k + 1}`} style={{ objectFit: 'contain' }} draggable={false} />)}
      </div>
    </div>
  );
}

/** Edit a list of dish photos: first is the cover; make cover, move, remove, add from gallery or camera. */
export function PhotoEditor({ ids, onChange, onAdd, busy }: { ids: number[]; onChange: (ids: number[]) => void; onAdd: (files: FileList) => void; busy?: boolean }) {
  const gallery = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const move = (k: number, d: number) => { const n = [...ids]; const [x] = n.splice(k, 1); n.splice(k + d, 0, x); onChange(n); };
  return (
    <div>
      <div className="photo-grid">
        {ids.map((id, k) => (
          <div key={id} className="photo-tile">
            <img src={photoUrl(id, true)!} alt={k === 0 ? 'Cover photo' : `Photo ${k + 1}`} />
            {k === 0 ? <span className="badge">Cover</span> : <button type="button" className="badge ghost" onClick={() => onChange([id, ...ids.filter((x) => x !== id)])}>Make cover</button>}
            <div className="tile-actions">
              <button type="button" aria-label="Move left" disabled={k === 0} onClick={() => move(k, -1)}>‹</button>
              <button type="button" aria-label="Remove photo" className="del" onClick={() => { if (confirm('Remove this photo?')) onChange(ids.filter((x) => x !== id)); }}><Icon name="trash" size={16} /></button>
              <button type="button" aria-label="Move right" disabled={k === ids.length - 1} onClick={() => move(k, 1)}>›</button>
            </div>
          </div>
        ))}
        <button type="button" className="photo-tile add" disabled={busy} onClick={() => gallery.current?.click()}>
          {busy ? <span className="spinner" style={{ width: 22, height: 22, margin: 0, borderWidth: 2 }} /> : <><Icon name="plus" size={24} /><span>Add photos</span></>}
        </button>
      </div>
      <div className="row" style={{ marginTop: 10, gap: 8 }}>
        <button type="button" className="btn secondary" style={{ flex: 1, minHeight: 44 }} disabled={busy} onClick={() => camera.current?.click()}><Icon name="camera" size={18} />Take a photo</button>
        <button type="button" className="btn secondary" style={{ flex: 1, minHeight: 44 }} disabled={busy} onClick={() => gallery.current?.click()}><Icon name="plus" size={18} />From gallery</button>
      </div>
      <input ref={gallery} type="file" accept="image/*" multiple hidden onChange={(x) => { if (x.target.files?.length) onAdd(x.target.files); x.target.value = ''; }} />
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(x) => { if (x.target.files?.length) onAdd(x.target.files); x.target.value = ''; }} />
      {ids.length > 1 && <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>The first photo is the cover. Photos slide in this order on the recipe page.</p>}
    </div>
  );
}
