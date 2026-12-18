import { Link } from 'react-router-dom';
import { Button, StatusBadge } from './ui';
import { Countdown } from './Countdown';
import { FeeProgress } from './FeeProgress';
import { Money } from './Money';
import { allPaymentsConfirmed, CANCEL_SHORT } from '../lib/cartStatus';
import { FREE_DELIVERY_PAISE } from '../config';

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M12 7v5l3 2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function Shoppers({ count, dark }) {
  const dots = Math.min(count, 4);
  return (
    <span className="flex items-center gap-2">
      <span className="flex -space-x-1.5" aria-hidden>
        {Array.from({ length: Math.max(dots, 1) }, (_, i) => (
          <span key={i} className={`size-5 rounded-full ring-2 ${dark ? 'ring-brand-800' : 'ring-white'} ${dots === 0 ? 'bg-white/20' : ['bg-lime-400', 'bg-amber-300', 'bg-sky-300', 'bg-rose-300'][i]}`} />
        ))}
      </span>
      <span className="font-bold">{count}</span>
    </span>
  );
}

// A nearby cart the user can join: the most prominent card on the board.
function JoinCard({ cart, onJoin, joining }) {
  return (
    <li className="relative flex w-[19rem] shrink-0 snap-start flex-col gap-4 overflow-hidden rounded-3xl bg-brand-800 p-5 text-white shadow-lg sm:w-auto">
      <span className="pointer-events-none absolute -top-12 -right-12 size-28 rounded-full bg-lime-400/10" aria-hidden />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-lg font-extrabold">{cart.title}</h3>
          <p className="text-sm text-brand-100">Hosted by {cart.hostName} · {cart.pickup}</p>
        </div>
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-lime-400 px-2.5 py-1 text-sm text-brand-900">
          <ClockIcon />
          <Countdown deadline={cart.deadline} serverNow={cart.serverNow} receivedAt={cart.receivedAt} label="Time left" />
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-3 rounded-2xl bg-white/8 p-3 text-sm ring-1 ring-white/10">
        <div>
          <dt className="text-brand-100">Shoppers</dt>
          <dd className="mt-0.5"><Shoppers count={cart.activeCount} dark /></dd>
        </div>
        <div>
          <dt className="text-brand-100">To free delivery</dt>
          <dd className="mt-0.5 text-base font-extrabold text-lime-300">
            {cart.remainingPaise > 0 ? <Money paise={cart.remainingPaise} /> : 'Unlocked'}
          </dd>
        </div>
      </dl>
      {/* Summaries carry remainingPaise only, so the bar uses the display fallback target. */}
      <FeeProgress subtotalPaise={cart.subtotalPaise ?? Math.max(0, FREE_DELIVERY_PAISE - cart.remainingPaise)}
        remainingPaise={cart.remainingPaise} compact tone="dark" />
      <Button variant="lime" onClick={() => onJoin(cart)} busy={joining} aria-label={`Join ${cart.title}`} className="mt-auto w-full">
        Join and add items
      </Button>
    </li>
  );
}

export function CartCard({ cart, isMember, onJoin, joining }) {
  if (!isMember) return <JoinCard cart={cart} onJoin={onJoin} joining={joining} />;
  // Summaries carry confirmedCount, so the board can tell "waiting for payments"
  // apart from "everyone paid, waiting for the host to order".
  const paid = allPaymentsConfirmed(cart);
  const timed = cart.status === 'open' ? cart.deadline : cart.status === 'locked' && !paid ? cart.paymentDeadline : null;
  return (
    <li className="flex flex-col gap-3 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate font-bold text-slate-900">{cart.title}</h3>
          <p className="text-sm text-slate-600">
            {cart.isHost ? 'You are hosting' : `Hosted by ${cart.hostName}`} · {cart.pickup}
          </p>
        </div>
        <StatusBadge status={cart.status} label={paid ? 'All payments confirmed' : undefined} />
      </div>
      {cart.status === 'cancelled' && CANCEL_SHORT[cart.cancelReason] && (
        <p className="-mt-1 text-sm text-slate-500">{CANCEL_SHORT[cart.cancelReason]}</p>
      )}
      {!['ready', 'cancelled'].includes(cart.status) && (
        <dl className="grid grid-cols-3 gap-2 rounded-2xl bg-cream p-3 text-sm">
          <div>
            <dt className="text-slate-500">Shoppers</dt>
            <dd className="font-semibold">{cart.activeCount}</dd>
          </div>
          <div>
            <dt className="text-slate-500">{cart.status === 'locked' ? (paid ? 'Paid' : 'Pay within') : 'Time left'}</dt>
            <dd>
              {paid ? (
                <span className="font-semibold">{cart.confirmedCount}/{cart.activeCount}</span>
              ) : timed ? (
                <Countdown deadline={timed} serverNow={cart.serverNow} receivedAt={cart.receivedAt} />
              ) : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">To free delivery</dt>
            <dd className="font-semibold">
              {cart.remainingPaise > 0 ? <Money paise={cart.remainingPaise} /> : <span className="text-brand-600">Unlocked</span>}
            </dd>
          </div>
        </dl>
      )}
      <Link to={`/carts/${cart.id}`} className="mt-auto inline-flex min-h-11 items-center justify-center rounded-xl bg-white px-4 text-sm font-bold text-brand-800 ring-1 ring-brand-200 hover:bg-brand-50">
        Open cart
      </Link>
    </li>
  );
}
