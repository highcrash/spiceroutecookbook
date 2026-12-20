import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Icon } from './Icon';
import { photoUrl, hasBangla } from '../api';

export function TopBar({ title, back, right }: { title: ReactNode; back?: string | true; right?: ReactNode }) {
  const nav = useNavigate();
  return (
    <header className="topbar">
      {back && <button className="icon-btn" aria-label="Back" onClick={() => (back === true ? nav(-1) : nav(back))}><Icon name="back" /></button>}
      <h1>{title}</h1>
      {right}
    </header>
  );
}

export function BottomNav() {
  const cls = ({ isActive }: { isActive: boolean }) => (isActive ? 'active' : '');
  return (
    <nav className="nav" aria-label="Main">
      <NavLink to="/" end className={cls}><Icon name="book" />Book</NavLink>
      <NavLink to="/cook" className={cls}><Icon name="list" />Cook lists</NavLink>
      <Link to="/add" className="add oct" aria-label="Add recipe"><Icon name="plus" stroke={2.25} /></Link>
      <NavLink to="/shopping" className={cls}><Icon name="basket" />Shopping</NavLink>
      <NavLink to="/more" className={cls}><Icon name="menu" />More</NavLink>
    </nav>
  );
}

export function Octa({ n, word }: { n: string | number; word: string }) {
  return <span className="octa">{n}<small>{word}</small></span>;
}

export interface CardRecipe { id: number; title: string; yield_kind: string; yield_qty: number; yield_unit: string | null; cover_photo_id: number | null; kcal_serving?: number | null; prep_min?: number | null; cook_min?: number | null; source?: string | null; is_placeholder?: boolean }

export function RecipeCard({ r, meta, onAdd }: { r: CardRecipe; meta?: string; onAdd?: (r: CardRecipe) => void }) {
  const isQty = r.yield_kind === 'quantity';
  const bn = hasBangla(r.title);
  return (
    <div className="card">
      {r.cover_photo_id ? <img className="cover" src={photoUrl(r.cover_photo_id, true)!} alt="" loading="lazy" /> : <img className="ph" src="/brand/spice-route-icon.svg" alt="" />}
      <Octa n={isQty ? `${r.yield_qty}${r.yield_unit ?? ''}` : r.yield_qty} word={isQty ? 'MAKES' : 'SERVES'} />
      <Link to={`/recipe/${r.id}`} style={{ position: 'absolute', inset: 0, zIndex: 1 }} aria-label={r.title} />
      {onAdd && <button className="add" style={{ zIndex: 2 }} aria-label={`Add ${r.title} to a cook list`} onClick={() => onAdd(r)}><Icon name="listPlus" stroke={2.25} /></button>}
      <div className="body">
        <div className="t" lang={bn ? 'bn' : undefined}>{r.title}</div>
        <div className="m" lang={meta && hasBangla(meta) ? 'bn' : undefined}>{meta}</div>
      </div>
    </div>
  );
}

export function Stepper({ value, onChange, min = 1, max = 500, label, unit = 'servings', small }: { value: number; onChange: (v: number) => void; min?: number; max?: number; label: string; unit?: string; small?: boolean }) {
  return (
    <div className={`stepper${small ? ' sm' : ''}`} role="group" aria-label={label}>
      <button type="button" aria-label="Fewer" onClick={() => onChange(Math.max(min, value - 1))}>−</button>
      <span className="v" aria-live="polite"><b>{value}</b>{unit ? ` ${unit}` : ''}</span>
      <button type="button" aria-label="More" onClick={() => onChange(Math.min(max, value + 1))}>+</button>
    </div>
  );
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-label={title} aria-modal="true">
        <div className="road" aria-hidden="true" />
        <div className="between"><h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{title}</h2><button className="icon-btn" aria-label="Close" onClick={onClose}><Icon name="close" /></button></div>
        {children}
      </div>
    </div>
  );
}

export const Spinner = () => <div className="spinner" role="status" aria-label="Loading" />;
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="empty"><img src="/brand/spice-route-icon.svg" alt="" /><p style={{ fontSize: 17, fontWeight: 700, color: 'var(--ink)' }}>{title}</p>{children}</div>;
}

interface ToastMsg { text: string; undo?: () => void; id: number }
const ToastCtx = createContext<(text: string, undo?: () => void) => void>(() => {});
export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<ToastMsg | null>(null);
  const timer = useRef<number>();
  const show = useCallback((text: string, undo?: () => void) => {
    window.clearTimeout(timer.current);
    setMsg({ text, undo, id: Date.now() });
    timer.current = window.setTimeout(() => setMsg(null), undo ? 7000 : 3500);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg && <div className="toast" role="status"><span style={{ flex: 1 }}>{msg.text}</span>{msg.undo && <button onClick={() => { msg.undo!(); setMsg(null); }}>Undo</button>}</div>}
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]): { data: T | null; error: string | null; loading: boolean; reload: () => void; setData: (d: T) => void } {
  const [state, set] = useState<{ data: T | null; error: string | null; loading: boolean }>({ data: null, error: null, loading: true });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    set((s) => ({ ...s, loading: true }));
    fn().then((data) => live && set({ data, error: null, loading: false })).catch((e) => live && set({ data: null, error: e.message, loading: false }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { ...state, reload: () => setTick((t) => t + 1), setData: (d: T) => set({ data: d, error: null, loading: false }) };
}
