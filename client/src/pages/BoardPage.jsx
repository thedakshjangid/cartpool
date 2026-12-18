import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth/AuthContext';
import { CartCard } from '../components/CartCard';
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
      <section className="flex flex-col gap-4 rounded-3xl bg-gradient-to-br from-brand-600 to-brand-800 p-5 text-white sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div>
          <p className="text-sm text-brand-100">{user?.hostel?.name}</p>
          <h1 className="text-2xl font-bold sm:text-3xl">Hi {user?.name}, share the delivery fee</h1>
          <p className="mt-1 max-w-xl text-brand-50">
            Join an open cart in your hostel and pay only for your items plus a fair share of the fees.
          </p>
        </div>
        <Link to="/carts/new" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-white px-5 font-semibold text-brand-800 shadow hover:bg-brand-50">
          Start a cart
        </Link>
      </section>

      {joinError && <Notice title="Could not join that cart">{joinError.message}</Notice>}
      {error && !data && <Notice title="Could not load carts">{error.message}</Notice>}
      {error && data && <Notice tone="warn">Connection trouble. Showing the last carts we loaded and retrying.</Notice>}

      {loading && !data ? (
        <Spinner label="Loading carts" />
      ) : (
        <>
          <BoardSection title="Open in your hostel" empty="No other open carts right now. Start one and share the link.">
            {openHere.map((c) => (
              <CartCard key={c.id} cart={c} isMember={false} onJoin={join} joining={joiningId === c.id} />
            ))}
          </BoardSection>
          <BoardSection title="My carts" empty="Carts you host or join appear here.">
            {myActive.map((c) => <CartCard key={c.id} cart={c} isMember />)}
          </BoardSection>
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

function BoardSection({ title, empty, children }) {
  const items = Array.isArray(children) ? children.filter(Boolean) : children;
  const isEmpty = Array.isArray(items) && items.length === 0;
  return (
    <section aria-label={title}>
      <h2 className="mb-3 text-lg font-semibold text-slate-900">{title}</h2>
      {isEmpty ? (
        <p className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-slate-500">{empty}</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items}</ul>
      )}
    </section>
  );
}
