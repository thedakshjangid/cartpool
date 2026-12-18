import { Avatar } from './Avatar';
import { Money } from './Money';

export function ShoppingList({ items = [] }) {
  if (!items.length) return <p className="text-sm text-slate-500">No items yet.</p>;
  return (
    <ul className="divide-y divide-slate-100 text-sm">
      {items.map((i) => (
        <li key={i.productId} className="flex justify-between py-1.5">
          <span>{i.name}</span>
          <span className="font-semibold tabular-nums">× {i.qty}</span>
        </li>
      ))}
    </ul>
  );
}

export function PaymentList({ payments = [] }) {
  if (!payments.length) return <p className="text-sm text-slate-500">Nobody has items yet.</p>;
  return (
    <ul className="divide-y divide-slate-100 text-sm">
      {payments.map((p) => (
        <li key={p.userId} className="flex items-center justify-between gap-2 py-1.5">
          <span className="flex items-center gap-2">
            <Avatar name={p.name} src={p.avatarUrl} size="xs" decorative />
            {p.name}
          </span>
          <span className="flex items-center gap-2">
            <Money paise={p.duePaise} />
            {p.confirmed ? (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">Confirmed</span>
            ) : (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">Waiting</span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
