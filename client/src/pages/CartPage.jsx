import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { REFRESH_CODES } from '../api/errors';
import { BillPanel } from '../components/BillPanel';
import { Catalogue } from '../components/Catalogue';
import { Countdown } from '../components/Countdown';
import { PaymentList, ShoppingList } from '../components/HostPanel';
import { InviteBox } from '../components/InviteBox';
import { Money } from '../components/Money';
import { AvatarStack } from '../components/Avatar';
import { Button, Card, Notice, Spinner, StatusBadge } from '../components/ui';
import { useItemEditor } from '../hooks/useItemEditor';
import { usePolling } from '../hooks/usePolling';
import { allPaymentsConfirmed, cancelExplanation, FINAL_STATUSES } from '../lib/cartStatus';

export function CartPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const fetchCart = useCallback(() => api.getCart(id), [id]);
  const { data: cart, error, loading, apply, refresh } = usePolling(fetchCart, {
    stopWhen: (c) => c && FINAL_STATUSES.has(c.status),
  });
  const [products, setProducts] = useState([]);
  const [actionError, setActionError] = useState(null);
  const [busyAction, setBusyAction] = useState(null);

  useEffect(() => {
    api.products().then(setProducts).catch(() => setProducts([]));
  }, []);

  const handleError = useCallback((err) => {
    setActionError(err);
    if (REFRESH_CODES.has(err.code) || err.status >= 500 || err.code === 'NETWORK_ERROR') refresh();
  }, [refresh]);

  const editor = useItemEditor(id, { onCart: apply, onError: handleError });

  const run = async (action, fn) => {
    setBusyAction(action);
    setActionError(null);
    try {
      const result = await fn();
      if (action === 'leave') {
        navigate('/', { replace: true });
        return;
      }
      apply(result);
    } catch (err) {
      handleError(err);
    } finally {
      setBusyAction(null);
    }
  };

  if (loading && !cart) return <Spinner label="Loading cart" />;
  if (!cart) {
    return (
      <Notice title="We could not open this cart" action={<Link to="/" className="font-semibold underline">Hostel board</Link>}>
        {error?.message}
      </Notice>
    );
  }

  const open = cart.status === 'open';
  const locked = cart.status === 'locked';
  const paymentsComplete = allPaymentsConfirmed(cart);
  const awaitingPayment = locked && !paymentsComplete && cart.confirmedCount < cart.activeCount;
  const owes = cart.myBill?.duePaise > 0;

  return (
    <div className="space-y-5">
      <header className="relative overflow-hidden rounded-[2rem] bg-brand-900 p-5 text-white sm:p-6">
        <span className="pointer-events-none absolute -top-16 -right-10 size-48 rounded-full bg-lime-400/15" aria-hidden />
        <Link to="/" className="relative text-sm font-semibold text-lime-300 hover:underline">← Hostel board</Link>
        <div className="relative mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{cart.title}</h1>
              <StatusBadge status={cart.status} label={paymentsComplete ? 'All payments confirmed' : undefined} />
            </div>
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-brand-100">
              <AvatarStack people={[{ name: cart.hostName, avatarUrl: cart.hostAvatarUrl }]} extra={Math.max(0, cart.participantCount - 1)} size="sm" ring="ring-brand-900" />
              {cart.isHost ? 'You are hosting' : `Hosted by ${cart.hostName}`} · Pickup at {cart.pickup} · {cart.participantCount} {cart.participantCount === 1 ? 'member' : 'members'}
            </p>
          </div>
          {open && (
            <p className="flex items-center gap-2 self-start rounded-2xl bg-lime-400 px-4 py-2 text-sm font-semibold text-brand-950 sm:self-auto">
              Closes in <Countdown deadline={cart.deadline} serverNow={cart.serverNow} receivedAt={cart.receivedAt} label="Time left to add items" className="text-lg" />
            </p>
          )}
          {awaitingPayment && cart.paymentDeadline && (
            <p className="flex items-center gap-2 self-start rounded-2xl bg-white px-4 py-2 text-sm font-semibold text-brand-950 sm:self-auto">
              Payments close in <Countdown deadline={cart.paymentDeadline} serverNow={cart.serverNow} receivedAt={cart.receivedAt} label="Time left to confirm" className="text-lg" />
            </p>
          )}
        </div>
      </header>

      {location.state?.created && open && (
        <Notice tone="success" title="Cart created. Share this link with your hostel">
          <div className="mt-2"><InviteBox code={cart.inviteCode} /></div>
        </Notice>
      )}
      {actionError && (
        <Notice title={actionError.code === 'STALE_VERSION' ? 'The cart just changed' : 'That did not work'}
          action={<button type="button" className="text-sm font-semibold underline" onClick={() => setActionError(null)}>Dismiss</button>}>
          {actionError.message}
        </Notice>
      )}
      {error && cart && error.status !== 401 && (
        <Notice tone="warn">Connection trouble. Showing the last version we loaded and retrying.</Notice>
      )}

      <StatusBanner cart={cart} paymentsComplete={paymentsComplete} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xl font-extrabold tracking-tight">{open ? 'Add your items' : 'Your items'}</h2>
              {editor.saving && <span className="text-xs text-slate-500" role="status">Saving…</span>}
            </div>
            {open ? (
              products.length ? (
                <Catalogue products={products} myItems={cart.myItems} pending={editor.pending} onChange={editor.setQty} editable />
              ) : (
                <Spinner label="Loading catalogue" />
              )
            ) : cart.myItems.length ? (
              <ul className="divide-y divide-slate-100 text-sm">
                {cart.myItems.map((i) => (
                  <li key={i.productId} className="flex justify-between py-2">
                    <span>{i.name} × {i.qty}</span>
                    <Money paise={i.qty * i.pricePaise} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">You did not add any items, so you owe nothing.</p>
            )}
          </Card>

          {cart.isHost && (
            <Card>
              <h2 className="mb-3 text-lg font-extrabold">Host tools</h2>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <h3 className="mb-1 text-sm font-semibold text-slate-700">Shopping list</h3>
                  <ShoppingList items={cart.shoppingList} />
                </div>
                <div>
                  <h3 className="mb-1 text-sm font-semibold text-slate-700">
                    Payments {cart.status !== 'open' && `· ${cart.confirmedCount}/${cart.activeCount} confirmed`}
                  </h3>
                  <PaymentList payments={cart.payments} />
                </div>
              </div>
            </Card>
          )}

          {open && (
            <Card>
              <h2 className="mb-2 text-lg font-extrabold">Invite people from your hostel</h2>
              <InviteBox code={cart.inviteCode} />
            </Card>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Card id="bill" className="scroll-mt-24">
            <BillPanel cart={cart} />
            <div className="mt-4 space-y-2">
              {locked && owes && !cart.myBill.confirmed && (
                <Button className="w-full" busy={busyAction === 'confirm'}
                  onClick={() => run('confirm', () => api.confirm(cart.id, cart.version, cart.quoteId))}>
                  Simulate payment of <Money paise={cart.myBill.duePaise} />
                </Button>
              )}
              {locked && owes && cart.myBill.confirmed && (
                <Notice tone="success">You confirmed <Money paise={cart.myBill.duePaise} />. {paymentsComplete ? 'All payments confirmed.' : 'Waiting for others.'}</Notice>
              )}
              {cart.isHost && open && (
                <Button className="w-full" variant="secondary" busy={busyAction === 'lock'} disabled={cart.activeCount === 0}
                  onClick={() => run('lock', () => api.lock(cart.id, cart.version))}>
                  Lock cart and collect payments
                </Button>
              )}
              {cart.isHost && locked && (
                <Button className="w-full" busy={busyAction === 'order'} disabled={!cart.canOrder}
                  onClick={() => run('order', () => api.order(cart.id, cart.version))}>
                  {cart.canOrder ? 'Place order' : `Place order (${cart.confirmedCount}/${cart.activeCount} paid)`}
                </Button>
              )}
              {cart.isHost && cart.status === 'ordered' && (
                <Button className="w-full" busy={busyAction === 'ready'}
                  onClick={() => run('ready', () => api.ready(cart.id, cart.version))}>
                  Mark ready for pickup
                </Button>
              )}
              {cart.isHost && (open || locked) && (
                <Button className="w-full" variant="danger" busy={busyAction === 'cancel'}
                  onClick={() => window.confirm('Cancel this cart for everyone?') && run('cancel', () => api.cancel(cart.id, cart.version))}>
                  Cancel cart
                </Button>
              )}
              {!cart.isHost && open && (
                <Button className="w-full" variant="ghost" busy={busyAction === 'leave'}
                  onClick={() => run('leave', () => api.leave(cart.id, cart.version))}>
                  Leave cart
                </Button>
              )}
            </div>
          </Card>
        </aside>
      </div>

      {/* Mobile sticky bill */}
      <div className="fixed inset-x-0 bottom-0 z-20 px-3 pb-3 lg:hidden">
        <a href="#bill" className="mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-2xl bg-brand-800 px-4 py-3 text-white shadow-2xl ring-1 ring-black/10">
          <span>
            <span className="block text-xs text-brand-100">{open ? 'Estimated total' : 'Your total'}</span>
            <span key={cart.myBill?.duePaise ?? 0} className="block animate-pop text-lg font-extrabold"><Money paise={cart.myBill?.duePaise ?? 0} /></span>
          </span>
          {cart.myBill?.savedPaise > 0 && (
            <span className="rounded-xl bg-lime-400 px-2.5 py-1 text-sm font-bold text-brand-950">
              Saving <Money paise={cart.myBill.savedPaise} />
            </span>
          )}
          <span className="text-sm font-bold text-lime-300">View bill</span>
        </a>
      </div>
    </div>
  );
}

function StatusBanner({ cart, paymentsComplete }) {
  switch (cart.status) {
    case 'locked':
      if (paymentsComplete) {
        return <Notice tone="success" title="Everyone has confirmed">{cart.isHost ? 'You can place the order now.' : `Waiting for ${cart.hostName} to place the order.`}</Notice>;
      }
      return (
        <Notice tone="warn" title="The quote is locked">
          Each shopper confirms their exact amount below. If anyone has not confirmed when the timer ends, the simulated order is cancelled and nobody is charged.
          {' '}{cart.confirmedCount}/{cart.activeCount} confirmed.
        </Notice>
      );
    case 'ordered':
      return <Notice tone="info" title="Order placed">{cart.hostName} placed the simulated order. You will be told when it is ready at {cart.pickup}.</Notice>;
    case 'ready':
      return <Notice tone="success" title="Ready for pickup">Collect your items at {cart.pickup}.</Notice>;
    case 'cancelled':
      return <Notice tone="warn" title="Cart cancelled">{cancelExplanation(cart)}</Notice>;
    default:
      return null;
  }
}
