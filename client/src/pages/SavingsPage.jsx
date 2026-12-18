import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Avatar } from '../components/Avatar';
import { Money } from '../components/Money';
import { Card, Notice, Spinner } from '../components/ui';
import { useCountUp } from '../hooks/useCountUp';
import { useSavings } from '../hooks/useSavings';
import { formatPaise } from '../lib/money';

const dateFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });

export function SavingsPage() {
  const { user } = useAuth();
  const { data, error, loading } = useSavings();
  const total = useCountUp(data?.totalSavedPaise ?? 0);

  if (loading) return <Spinner label="Loading your savings" />;
  if (error) {
    const pending = error.status === 404;
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Link to="/" className="text-sm font-semibold text-brand-700">← Hostel board</Link>
        <Notice tone={pending ? 'info' : 'error'} title={pending ? 'Savings are on the way' : 'Could not load your savings'}>
          {pending ? 'Your lifetime savings will show here once the savings service is switched on.' : error.message}
        </Notice>
      </div>
    );
  }

  const paidFees = data.sharedFeesPaise;
  const soloFees = Math.max(data.soloFeesPaise ?? 0, paidFees);
  const paidPct = soloFees > 0 ? Math.max(4, Math.round((paidFees / soloFees) * 100)) : 0;

  return (
    <div className="space-y-6">
      <Link to="/" className="text-sm font-semibold text-brand-700">← Hostel board</Link>

      <section className="relative overflow-hidden rounded-[2rem] bg-brand-900 p-6 text-white sm:p-8">
        <span className="pointer-events-none absolute -right-20 -bottom-24 size-72 rounded-full bg-lime-400/20 blur-2xl" aria-hidden />
        <div className="relative flex items-center gap-4">
          <Avatar name={user?.name} src={user?.avatarUrl} size="lg" ring="ring-lime-400" />
          <div>
            <p className="text-sm font-semibold text-lime-300">Your CartPool savings</p>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{user?.name}, you have saved</h1>
          </div>
        </div>
        <p className="relative mt-5 text-5xl font-extrabold tracking-tight text-lime-300 tabular-nums sm:text-6xl" aria-hidden>
          {formatPaise(total)}
        </p>
        <p className="sr-only">Total saved: {formatPaise(data.totalSavedPaise)}</p>
        <p className="relative mt-2 text-brand-100">
          compared with ordering every pooled cart on your own.
        </p>
      </section>

      <dl className="grid gap-3 sm:grid-cols-3">
        <Stat label="Total saved" value={<Money paise={data.totalSavedPaise} />} tone="lime" />
        <Stat label="Completed orders" value={data.completedOrders} />
        <Stat label="Delivery fees you shared" value={<Money paise={paidFees} />} />
      </dl>

      {data.completedOrders > 0 && (
        <Card>
          <h2 className="text-lg font-extrabold">Fees: pooled vs alone</h2>
          <p className="mt-1 text-sm text-slate-600">What you paid in delivery and handling fees, against what ordering alone would have cost.</p>
          <div className="mt-4 space-y-3 text-sm">
            <Bar label="You paid" paise={paidFees} pct={paidPct} className="bg-brand-600" />
            <Bar label="Alone" paise={soloFees} pct={100} className="bg-slate-300" />
          </div>
        </Card>
      )}

      <Card>
        <h2 className="mb-3 text-lg font-extrabold">Recent pooled orders</h2>
        {data.recent?.length ? (
          <ul className="divide-y divide-slate-100">
            {data.recent.map((r) => (
              <li key={r.cartId} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{r.title}</p>
                  <p className="text-sm text-slate-500">
                    {r.completedAt ? dateFmt.format(new Date(r.completedAt)) : ''} · items <Money paise={r.itemsPaise} /> · fees <Money paise={r.feePaise} />
                  </p>
                </div>
                <span className="shrink-0 rounded-xl bg-lime-300 px-2.5 py-1 text-sm font-extrabold text-brand-950">
                  Saved <Money paise={r.savedPaise} />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-2xl border border-dashed border-brand-200 p-6 text-center">
            <p className="font-semibold text-slate-800">No completed orders yet</p>
            <p className="mt-1 text-sm text-slate-500">Join a cart in your hostel. Your savings appear here once it is ready for pickup.</p>
            <Link to="/" className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-brand-700 px-4 text-sm font-bold text-white hover:bg-brand-800">Find a cart</Link>
          </div>
        )}
      </Card>
    </div>
  );
}

function Stat({ label, value, tone }) {
  return (
    <div className={`rounded-3xl p-4 ring-1 ${tone === 'lime' ? 'bg-lime-300 ring-lime-400 text-brand-950' : 'bg-white ring-slate-200'}`}>
      <dt className={`text-sm font-medium ${tone === 'lime' ? 'text-brand-900' : 'text-slate-500'}`}>{label}</dt>
      <dd className="mt-1 text-2xl font-extrabold tabular-nums">{value}</dd>
    </div>
  );
}

function Bar({ label, paise, pct, className }) {
  return (
    <div className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-3">
      <span className="font-medium text-slate-600">{label}</span>
      <span className="h-3 overflow-hidden rounded-full bg-slate-100" aria-hidden>
        <span className={`block h-full rounded-full transition-[width] duration-700 ${className}`} style={{ width: `${pct}%` }} />
      </span>
      <Money paise={paise} className="font-bold" />
    </div>
  );
}
