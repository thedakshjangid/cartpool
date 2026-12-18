import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { USE_MOCKS } from '../config';
import { useOnline } from '../hooks/useOnline';

export function DemoRibbon() {
  return (
    <div className="bg-slate-900 px-4 py-1.5 text-center text-xs font-medium text-white">
      Demo · No money moves · QuickMart is fictional
      {USE_MOCKS && <span className="ml-2 rounded bg-amber-400 px-1.5 py-0.5 font-bold text-slate-900">MOCK API</span>}
    </div>
  );
}

export function Layout() {
  const { user, logout } = useAuth();
  const online = useOnline();
  return (
    <div className="min-h-dvh">
      <DemoRibbon />
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold text-brand-700">
            <span aria-hidden>🛒</span> CartPool
          </Link>
          {user && (
            <div className="flex items-center gap-3 text-sm">
              <span className="hidden text-slate-600 sm:inline">
                {user.name} · {user.hostel?.name}
              </span>
              <button type="button" onClick={logout} className="rounded-lg px-2 py-1 font-medium text-slate-600 hover:bg-slate-100">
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
      <main className="mx-auto max-w-6xl px-4 pt-5 pb-28 sm:pb-10">
        <Outlet />
      </main>
    </div>
  );
}
