import { Link } from 'react-router-dom';
import { Button, StatusBadge } from './ui';
import { Countdown } from './Countdown';
import { Money } from './Money';
import { allPaymentsConfirmed, CANCEL_SHORT } from '../lib/cartStatus';

export function CartCard({ cart, isMember, onJoin, joining }) {
  // Summaries carry confirmedCount, so the board can tell "waiting for payments"
  // apart from "everyone paid, waiting for the host to order".
  const paid = allPaymentsConfirmed(cart);
  const timed = cart.status === 'open' ? cart.deadline : cart.status === 'locked' && !paid ? cart.paymentDeadline : null;
  return (
    <li className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-slate-900">{cart.title}</h3>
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
      <dl className="grid grid-cols-3 gap-2 text-sm">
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
            {cart.remainingPaise > 0 ? <Money paise={cart.remainingPaise} /> : <span className="text-emerald-700">Unlocked</span>}
          </dd>
        </div>
      </dl>
      )}
      {isMember ? (
        <Link to={`/carts/${cart.id}`} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-white px-4 text-sm font-semibold text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50">
          Open cart
        </Link>
      ) : (
        <Button onClick={() => onJoin(cart)} busy={joining} aria-label={`Join ${cart.title}`}>
          Join and add items
        </Button>
      )}
    </li>
  );
}
