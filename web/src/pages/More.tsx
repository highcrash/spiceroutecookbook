import { Link } from 'react-router-dom';
import { api } from '../api';
import { Icon } from '../components/Icon';
import { useMe } from '../App';

export default function More() {
  const { me, setMe } = useMe();
  const row = (to: string, icon: string, title: string, sub: string) => (
    <Link to={to} className="list-row" style={{ minHeight: 64 }}>
      <span style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--surface-warm)', display: 'grid', placeItems: 'center' }}><Icon name={icon} size={20} /></span>
      <span style={{ flex: 1 }}><b style={{ display: 'block' }}>{title}</b><span className="muted" style={{ fontSize: 13 }}>{sub}</span></span>
      <span aria-hidden="true" style={{ fontSize: 20 }}>›</span>
    </Link>
  );
  return (
    <main className="screen">
      <header className="row" style={{ padding: '18px 0 8px' }}>
        <img src="/brand/spice-route-horizontal.svg" alt="Spice Route, Cookbook by Aupee" style={{ height: 56 }} />
      </header>
      <div className="panel row" style={{ marginBottom: 12 }}>
        <span className="oct" style={{ width: 44, height: 44, background: 'var(--sign-red)', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800 }}>{me?.name.slice(0, 1).toUpperCase()}</span>
        <div style={{ flex: 1 }}><b>{me?.name}</b><div className="muted" style={{ fontSize: 13 }}>@{me?.username} · {me?.role === 'admin' ? 'Admin' : 'Cook'} · your book is private</div></div>
        <button className="btn quiet" onClick={async () => { await api('/auth/logout', { method: 'POST' }); setMe(null); location.href = '/'; }}><Icon name="logout" size={18} />Sign out</button>
      </div>
      {row('/more/diary', 'diary', 'Make my recipe diary', 'A printable, handwritten-style PDF book')}
      {row('/ingredients', 'leaf', 'Ingredients', 'Names, prices, where to buy, nutrition')}
      {row('/more/prices', 'refresh', 'Ingredient prices', 'Update supermarket prices')}
      {me?.role === 'admin' && row('/more/ai', 'spark', 'AI usage & limits', 'Models, monthly limits, spending')}
      {me?.role === 'admin' && row('/more/users', 'user', 'Users', 'Add cooks, reset passwords')}
    </main>
  );
}
