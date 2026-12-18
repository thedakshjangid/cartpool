import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth/AuthContext';
import { CartCard } from '../components/CartCard';
import { HowItWorks, SavingsTeaser, ShelfPreview, StartCartTile } from '../components/BoardExtras';
import { Notice, Spinner } from '../components/ui';
import { usePolling } from '../hooks/usePolling';

async function loadBoard() {
  const [hostel, mine] = await Promise.all([api.listCarts('hostel'), api.listCarts('mine')]);
  const receivedAt = Date.now();
  const stamp = (list) => list.map((c) => ({ ...c, receivedAt }));
  return { hostel: stamp(hostel), mine: stamp(mine) };
}

export function BoardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data, error, loading, refresh } = usePolling(loadBoard);
  const [joiningId, setJoiningId] = useState(null);
  const [joinError, setJoinError] = useState(null);

  const mineIds = new Set((data?.mine || []).map((c) => c.id));
  // Carts I already host or joined live under My carts, so the hostel list shows only ones I can join.
  const openHere = (data?.hostel || []).filter((c) => c.status === 'open' && !mineIds.has(c.id));
  const myActive = (data?.mine || []).filter((c) => !['ready', 'cancelled'].includes(c.status));
  const myPast = (data?.mine || []).filter((c) => ['ready', 'cancelled'].includes(c.status));

  const join = async (cart) => {
    setJoiningId(cart.id);
    setJoinError(null);
    try {
      const joined = await api.joinInvite(cart.inviteCode);
      navigate(`/carts/${joined.id}`);
    } catch (err) {
      setJoinError(err);
      refresh();
    } finally {
      setJoiningId(null);
    }
  };

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[2rem] bg-brand-900 p-5 text-white sm:p-8">
        <span className="pointer-events-none absolute -right-16 -bottom-24 size-72 rounded-full bg-lime-400/20 blur-2xl" aria-hidden />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-lime-300">
              <span className="size-2 rounded-full bg-lime-400" aria-hidden /> {user?.hostel?.name} · live carts
            </p>
            <h1 className="mt-3 max-w-xl text-2xl leading-tight font-extrabold tracking-tight sm:text-4xl">
              Hi {user?.name}, share the delivery fee
            </h1>
            <p className="mt-2 hidden max-w-lg text-brand-100 sm:block">
              Join an open cart in your hostel and pay only for your items plus a fair share of the fees.
            </p>
          </div>
          <Link to="/carts/new" className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-2xl bg-lime-400 px-6 font-extrabold text-brand-950 shadow-lg hover:bg-lime-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300">
            Start a cart
          </Link>
        </div>
      </section>

      {joinError && <Notice title="Could not join that cart">{joinError.message}</Notice>}
      {error && !data && <Notice title="Could not load carts">{error.message}</Notice>}
      {error && data && <Notice tone="warn">Connection trouble. Showing the last carts we loaded and retrying.</Notice>}

      {loading && !data ? (
        <Spinner label="Loading carts" />
      ) : (
        <>
          <BoardSection title="Open in your hostel" eyebrow="Nearby carts" rail
            empty="No other open carts right now. Start one and share the link."
            trailing={<StartCartTile />}
            aside={openHere.length > 0 && (
              <p className="text-sm font-semibold text-brand-700">
                {openHere.length} open · {openHere.reduce((n, c) => n + (c.activeCount || 0), 0)} shopping now
              </p>
            )}>
            {openHere.map((c) => (
              <CartCard key={c.id} cart={c} isMember={false} onJoin={join} joining={joiningId === c.id} />
            ))}
          </BoardSection>
          <div className="flex flex-col gap-4 lg:flex-row">
            <SavingsTeaser />
            <HowItWorks />
          </div>
          <BoardSection title="My carts" empty="Carts you host or join appear here.">
            {myActive.map((c) => <CartCard key={c.id} cart={c} isMember />)}
          </BoardSection>
          <ShelfPreview />
          {myPast.length > 0 && (
            <BoardSection title="Finished">
              {myPast.map((c) => <CartCard key={c.id} cart={c} isMember />)}
            </BoardSection>
          )}
        </>
      )}
    </div>
  );
}

function BoardSection({ title, eyebrow, empty, rail = false, trailing = null, aside = null, children }) {
  const items = Array.isArray(children) ? children.filter(Boolean) : children;
  const isEmpty = Array.isArray(items) && items.length === 0;
  return (
    <section aria-label={title}>
      {eyebrow && <p className="text-xs font-bold tracking-widest text-brand-600 uppercase">{eyebrow}</p>}
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-xl font-extrabold tracking-tight text-slate-900">{title}</h2>
        {aside}
      </div>
      {isEmpty && !trailing ? (
        <p className="rounded-3xl border border-dashed border-brand-200 bg-white/60 p-6 text-center text-slate-500">{empty}</p>
      ) : (
        <ul className={rail
          ? 'no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3'
          : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3'}>
          {isEmpty && <li className="flex w-[15rem] shrink-0 items-center rounded-3xl bg-white/60 p-5 text-sm text-slate-500 sm:w-auto">{empty}</li>}
          {items}
          {trailing}
        </ul>
      )}
    </section>
  );
}
