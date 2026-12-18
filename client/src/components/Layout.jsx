import { Link, NavLink, Outlet } from 'react-router-dom';
import { Avatar } from './Avatar';
import { useAuth } from '../auth/AuthContext';
import { USE_MOCKS } from '../config';
import { useOnline } from '../hooks/useOnline';

export function DemoRibbon() {
  return (
    <div className="bg-brand-950 px-4 py-1.5 text-center text-xs font-medium text-brand-100">
      Demo · No money moves · QuickMart is fictional
      {USE_MOCKS && <span className="ml-2 rounded bg-amber-400 px-1.5 py-0.5 font-bold text-slate-900">MOCK API</span>}
    </div>
  );
}

// Original CartPool mark: two overlapping baskets in a lime tile.
export function LogoMark({ className = 'size-9' }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="#c8ef3f" />
      <path d="M9 16h14l-2 12H11z" fill="#0d4630" />
      <path d="M17 13h14l-2 13H19z" fill="#17714a" opacity="0.9" />
      <circle cx="13" cy="31" r="2" fill="#0d4630" />
      <circle cx="27" cy="31" r="2" fill="#0d4630" />
    </svg>
  );
}

export function Layout() {
  const { user, logout } = useAuth();
  const online = useOnline();
  return (
    <div className="min-h-dvh">
      <DemoRibbon />
      <header className="sticky top-0 z-30 bg-brand-800 text-white shadow-[0_1px_0_rgb(0_0_0/0.1)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-lime-400">
            <LogoMark />
            <span className="leading-tight">
              <span className="block text-lg font-extrabold tracking-tight">CartPool</span>
              {user?.hostel?.name && (
                <span className="block text-xs font-medium text-brand-100">
                  Pooling in <span className="font-bold text-lime-300">{user.hostel.name}</span>
                </span>
              )}
            </span>
          </Link>
          {user && (
            <div className="flex items-center gap-2 text-sm">
              <NavLink to="/savings"
                className={({ isActive }) => `rounded-lg px-3 py-1.5 font-semibold ${isActive ? 'bg-lime-400 text-brand-950' : 'text-lime-300 hover:bg-white/10'}`}>
                Savings
              </NavLink>
              <span className="hidden items-center gap-2 sm:flex">
                <Avatar name={user.name} src={user.avatarUrl} ring="ring-lime-400" decorative />
                <span className="font-medium">{user.name}</span>
              </span>
              <button type="button" onClick={logout}
                className="rounded-lg px-3 py-1.5 font-semibold text-brand-100 ring-1 ring-white/20 hover:bg-white/10">
                Log out
              </button>
            </div>
          )}
        </div>
      </header>
      {!online && (
        <div role="status" className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">
          You are offline. We will refresh the cart as soon as you reconnect.
        </div>
      )}
      <main className="mx-auto max-w-6xl px-4 pt-5 pb-32 lg:pb-10">
        <Outlet />
      </main>
    </div>
  );
}
