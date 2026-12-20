// Small fetch wrapper: JSON in/out, cookie session, friendly errors.
export class ApiError extends Error { status: number; constructor(status: number, msg: string) { super(msg); this.status = status; } }

let onUnauthorized: () => void = () => {};
export function setUnauthorizedHandler(fn: () => void) { onUnauthorized = fn; }

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; form?: FormData; signal?: AbortSignal } = {}): Promise<T> {
  const init: RequestInit = { method: opts.method ?? (opts.body || opts.form ? 'POST' : 'GET'), credentials: 'same-origin', signal: opts.signal };
  if (opts.form) init.body = opts.form;
  else if (opts.body !== undefined) { init.body = JSON.stringify(opts.body); init.headers = { 'Content-Type': 'application/json' }; }
  const res = await fetch(`/api${path}`, init);
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (res.status === 401 && path !== '/auth/login') onUnauthorized();
  if (!res.ok) throw new ApiError(res.status, data?.error || `Request failed (${res.status})`);
  return data as T;
}

export const photoUrl = (id: number | null | undefined, thumb = false) => (id ? `/api/photos/${id}${thumb ? '?size=thumb' : ''}` : null);

export function taka(n: number | null | undefined): string {
  if (n == null || !isFinite(n)) return '–';
  return '৳ ' + Math.round(n).toLocaleString('en-IN');
}
export function round5(n: number) { return Math.round(n / 5) * 5; }
export function minutes(r: { prep_min?: number | null; cook_min?: number | null }): string {
  const m = (r.prep_min || 0) + (r.cook_min || 0);
  if (!m) return '';
  return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}` : `${m} min`;
}
export const hasBangla = (s?: string | null) => !!s && /[\u0980-\u09FF]/.test(s);
