import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../lib/auth';

export default function AppLayout() {
  const { business, user, signOut } = useAuth();

  const link = (to: string, label: string) => (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        `rounded-lg px-3 py-2 text-sm font-medium transition ${
          isActive ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
        }`
      }
    >
      {label}
    </NavLink>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-6">
            <div>
              <div className="text-lg font-bold text-brand-600">LedgerBook</div>
              <div className="text-xs text-slate-500">{business?.name}</div>
            </div>
            <nav className="flex items-center gap-1">
              {link('/', 'Dashboard')}
              {link('/parties', 'Parties')}
              {link('/settings', 'Settings')}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-slate-500 sm:inline">{user?.email}</span>
            <button onClick={signOut} className="btn-ghost">
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
