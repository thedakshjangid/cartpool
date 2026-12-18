import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Money } from './Money';
import { ProductArt } from './ProductArt';
import { useSavings } from '../hooks/useSavings';

// Shown at the end of the nearby-carts rail so a single cart never looks lonely.
export function StartCartTile() {
  return (
    <li className="flex w-[15rem] shrink-0 snap-start sm:w-auto">
      <Link to="/carts/new"
        className="flex w-full flex-col justify-between gap-6 rounded-3xl border-2 border-dashed border-brand-200 bg-white/70 p-5 text-brand-900 transition hover:border-brand-500 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
        <span className="grid size-12 place-items-center rounded-2xl bg-lime-300 text-2xl font-bold" aria-hidden>+</span>
        <span>
          <span className="block text-lg font-extrabold">Host your own cart</span>
          <span className="mt-1 block text-sm text-slate-600">Pick a pickup point, share the link, and split the fee with whoever joins.</span>
        </span>
      </Link>
    </li>
  );
}

export function SavingsTeaser() {
  const { data, error, loading } = useSavings();
  if (loading || error || !data) return null;
  return (
    <Link to="/savings"
      className="group flex flex-col justify-between gap-4 rounded-3xl bg-lime-300 lg:w-80 lg:shrink-0 p-5 text-brand-950 transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">
      <span className="text-sm font-bold text-brand-800">Your lifetime savings</span>
      <span>
        <span className="block text-4xl font-extrabold tracking-tight tabular-nums"><Money paise={data.totalSavedPaise} /></span>
        <span className="mt-1 block text-sm text-brand-900">
          across {data.completedOrders} {data.completedOrders === 1 ? 'pooled order' : 'pooled orders'} · fees shared <Money paise={data.sharedFeesPaise} />
        </span>
      </span>
      <span className="text-sm font-extrabold">See savings dashboard <span aria-hidden className="inline-block transition group-hover:translate-x-1">→</span></span>
    </Link>
  );
}

const STEPS = [
  ['Join or host', 'Pick an open cart in your hostel or start one with a pickup point.'],
  ['Add your items', 'Everyone shops the same store. The fee bar shows how close you are to free delivery.'],
  ['Split and collect', 'Each person confirms their own share, then collects at the pickup point.'],
];

export function HowItWorks() {
  return (
    <section aria-label="How CartPool works" className="flex-1 rounded-3xl bg-white p-5 ring-1 ring-slate-200">
      <h2 className="text-lg font-extrabold">How CartPool works</h2>
      <ol className="mt-3 grid gap-3 sm:grid-cols-3">
        {STEPS.map(([title, text], i) => (
          <li key={title} className="rounded-2xl bg-cream p-3">
            <span className="grid size-7 place-items-center rounded-full bg-brand-800 text-sm font-bold text-lime-300" aria-hidden>{i + 1}</span>
            <p className="mt-2 font-bold">{title}</p>
            <p className="text-sm text-slate-600">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function ShelfPreview() {
  const [products, setProducts] = useState([]);
  useEffect(() => {
    api.products().then(setProducts).catch(() => setProducts([]));
  }, []);
  if (!products.length) return null;
  return (
    <section aria-label="On the shelf today">
      <p className="text-xs font-bold tracking-widest text-brand-600 uppercase">QuickMart shelf</p>
      <h2 className="mb-3 text-xl font-extrabold tracking-tight">On the shelf today</h2>
      <ul className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 lg:grid-cols-6">
        {products.slice(0, 6).map((p) => (
          <li key={p.id} className="w-36 shrink-0 snap-start rounded-2xl bg-white p-2 ring-1 ring-slate-200 sm:w-auto">
            <ProductArt product={p} />
            <p className="mt-2 truncate px-0.5 text-sm font-semibold">{p.name}</p>
            <p className="px-0.5 text-sm text-slate-500">{p.unit} · <Money paise={p.pricePaise} className="font-bold text-slate-900" /></p>
          </li>
        ))}
      </ul>
      <p className="mt-1 text-sm text-slate-500">Join or start a cart to add these.</p>
    </section>
  );
}
