import { useState } from 'react';
import { api } from '../api';
import { TopBar, Spinner, Sheet, useToast, useAsync } from '../components/ui';

const JOBS: [string, string][] = [['READ_PHOTO', 'Reading photos'], ['PARSE_TEXT', 'Reading text the rules miss'], ['SUGGEST', 'Suggestions (nutrition, matches)']];
const usd = (n: number) => `$${n.toFixed(2)}`;

export default function AiSettings() {
  const toast = useToast();
  const { data, reload } = useAsync(() => api('/admin/ai'), []);
  const [lim, setLim] = useState<any>(null);
  const [editing, setEditing] = useState<any>(null);
  if (!data) return <Spinner />;
  const L = lim ?? data.limits;
  const pct = Math.min(100, (data.month.usd / (L.monthly_budget_usd || 1)) * 100);
  const field = (k: string, label: string, unit: string) => (
    <label key={k} className="between" style={{ minHeight: 56, borderBottom: '1px solid var(--pole)', fontWeight: 600 }}>{label}
      <span className="row" style={{ gap: 6 }}><input className="input num" style={{ width: 92, textAlign: 'right' }} inputMode="decimal" value={L[k]} onChange={(e) => setLim({ ...L, [k]: e.target.value })} /><span className="muted" style={{ width: 38, fontSize: 14 }}>{unit}</span></span>
    </label>
  );
  async function saveLimits() {
    try { await api('/admin/ai/limits', { method: 'PUT', body: L }); toast('Limits saved'); setLim(null); reload(); } catch (e: any) { toast(e.message); }
  }
  return (
    <main className="screen" style={{ paddingBottom: 120 }}>
      <TopBar title="AI usage & limits" back="/more" />
      <section className="panel" style={{ background: 'var(--road)', color: '#fff' }}>
        <div className="eyebrow" style={{ color: 'var(--road-dash)' }}>{new Date().toLocaleDateString('en-GB', { month: 'long' })}</div>
        <div style={{ fontSize: 30, fontWeight: 800 }}>{usd(data.month.usd)} <span style={{ fontSize: 15, fontWeight: 500, color: '#e9e4dc' }}>of {usd(Number(L.monthly_budget_usd))} budget</span></div>
        <div style={{ height: 8, borderRadius: 4, background: '#4a4545', margin: '10px 0 6px', overflow: 'hidden' }}><div style={{ width: `${pct}%`, height: '100%', background: pct >= Number(L.warn_pct) ? 'var(--spice-red)' : 'var(--road-dash)' }} /></div>
        <div className="between" style={{ fontSize: 13, color: '#e9e4dc' }}><span>{data.month.calls} of {L.monthly_requests} calls</span><span>Hard stop at {usd(Number(L.max_usd))}</span></div>
      </section>
      {pct >= Number(L.warn_pct) && <div className="banner suggest" style={{ marginTop: 10 }}>You've used {Math.round(pct)} % of this month's AI budget.</div>}

      <h2 className="h2">Limits</h2>
      {field('monthly_requests', 'Monthly calls (all users)', 'calls')}
      {field('monthly_budget_usd', 'Monthly budget', 'USD')}
      {field('max_usd', 'Max limit, never passed', 'USD')}
      {field('per_user_requests', 'Per user, calls', 'calls')}
      {field('per_user_usd', 'Per user, budget', 'USD')}
      {field('warn_pct', 'Warn me at', '%')}
      <p className="muted" style={{ fontSize: 13 }}>When a limit is reached, paid models stop until the 1st. Typed recipes still work with the rules and free models; photos wait on their draft.</p>
      {lim && <button className="btn primary block" onClick={saveLimits}>Save limits</button>}

      <h2 className="h2">Connections</h2>
      {data.connections.map((c: any) => (
        <div key={c.id} className="list-row" style={{ flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 180 }}><b>{c.name}</b>{!c.enabled && <span className="muted"> · off</span>}<div className="muted" style={{ fontSize: 13 }}>{c.model} · {c.price_in_per_m || c.price_out_per_m ? `$${c.price_in_per_m}/$${c.price_out_per_m} per M tokens` : 'free'}{c.supports_vision ? ' · reads photos' : ''}</div></div>
          <span className={`pill ${c.has_key ? 'ok' : 'new'}`}>{c.has_key ? (c.key_from_env ? '✓ key from server' : '✓ key saved') : 'no key'}</span>
          <button className="btn quiet" style={{ minHeight: 36 }} onClick={() => setEditing(c)}>Edit</button>
        </div>
      ))}
      <h2 className="h2">Order of use</h2>
      {JOBS.map(([job, label]) => {
        const ids = data.routes.filter((r: any) => r.job === job).map((r: any) => r.connection_id);
        return <div key={job} className="list-row"><div style={{ flex: 1 }}><b>{label}</b><div className="muted" style={{ fontSize: 13 }}>{ids.map((i: number, k: number) => `${k + 1}. ${data.connections.find((c: any) => c.id === i)?.name}`).join('  ') || 'none'}</div></div></div>;
      })}

      <h2 className="h2">This month by user</h2>
      {data.byUser.length === 0 && <p className="muted">No AI calls yet this month.</p>}
      {data.byUser.map((u: any) => <div key={u.name} className="between" style={{ padding: '10px 0', borderBottom: '1px solid var(--pole)' }}><b>{u.name ?? '—'}</b><span className="muted">{u.calls} calls</span><b>{usd(u.usd)}</b></div>)}
      <h2 className="h2">By model</h2>
      {data.byModel.map((m: any, i: number) => <div key={i} className="between" style={{ padding: '10px 0', borderBottom: '1px solid var(--pole)' }}><b>{m.name} <span className="muted" style={{ fontWeight: 400 }}>· {m.job.toLowerCase().replace('_', ' ')}</span></b><span className="muted">{m.calls} calls{m.failed ? ` · ${m.failed} failed` : ''}</span><b>{usd(m.usd)}</b></div>)}

      {editing && <EditConnection c={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </main>
  );
}

function EditConnection({ c, onClose, onSaved }: { c: any; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [f, setF] = useState<any>({ model: c.model, base_url: c.base_url ?? '', enabled: c.enabled, daily_limit: c.daily_limit ?? '', api_key: '' });
  const [models, setModels] = useState<any[] | null>(null);
  const [test, setTest] = useState<string>('');
  async function save() {
    try { await api(`/admin/ai/connections/${c.id}`, { method: 'PUT', body: { model: f.model, base_url: f.base_url || null, enabled: f.enabled, daily_limit: f.daily_limit === '' ? null : Number(f.daily_limit), ...(f.api_key ? { api_key: f.api_key } : {}) } }); toast('Saved'); onSaved(); } catch (e: any) { toast(e.message); }
  }
  return (
    <Sheet title={c.name} onClose={onClose}>
      <div className="stack" style={{ gap: 10 }}>
        <label className="field">API key {c.has_key && <span className="muted" style={{ fontWeight: 400 }}>(saved; type a new one to replace it)</span>}<input className="input" type="password" autoComplete="off" value={f.api_key} onChange={(e) => setF({ ...f, api_key: e.target.value })} placeholder={c.provider === 'anthropic' ? 'sk-ant-…' : 'sk-or-…'} /></label>
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>Keys are stored encrypted on the server and never shown again.</p>
        <label className="field">Model<input className="input" value={f.model} onChange={(e) => setF({ ...f, model: e.target.value })} /></label>
        {c.provider === 'openai_compat' && <>
          <label className="field">Base URL<input className="input" value={f.base_url} onChange={(e) => setF({ ...f, base_url: e.target.value })} placeholder="https://openrouter.ai/api/v1 or http://omniroute:20128/v1" /></label>
          <button className="btn quiet" onClick={() => api(`/admin/ai/connections/${c.id}/models`).then((r) => setModels(r.items)).catch((e) => toast(e.message))}>Show models (free first)</button>
          {models && <select className="select" value={f.model} onChange={(e) => setF({ ...f, model: e.target.value })}>{models.slice(0, 200).map((m) => <option key={m.id} value={m.id}>{m.id}{m.free ? ' · free' : ''}{m.vision ? ' · vision' : ''}</option>)}</select>}
        </>}
        <label className="field">Daily call limit (optional)<input className="input num" inputMode="numeric" value={f.daily_limit} onChange={(e) => setF({ ...f, daily_limit: e.target.value })} /></label>
        <label className="row" style={{ minHeight: 44 }}><input type="checkbox" className="check" checked={f.enabled} onChange={(e) => setF({ ...f, enabled: e.target.checked })} /> Use this connection</label>
        <button className="btn primary block" onClick={save}>Save</button>
        <button className="btn secondary block" onClick={async () => { setTest('Testing…'); const r = await api(`/admin/ai/connections/${c.id}/test`, { method: 'POST' }); setTest(r.ok ? `✓ Works: “peyaj” → ${r.answer} ($${r.cost_usd.toFixed(5)})` : `✗ ${r.error}`); }}>Test connection</button>
        {test && <div className={`banner ${test.startsWith('✓') ? 'ok' : test.startsWith('✗') ? 'danger' : 'suggest'}`}>{test}</div>}
      </div>
    </Sheet>
  );
}
