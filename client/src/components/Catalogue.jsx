import { useMemo, useState } from 'react';
import { Money } from './Money';
import { ProductArt } from './ProductArt';

// One wrapper whose "+" button keeps its identity from ADD to stepper, so quick
// repeated taps (and assistive tech focus) stay on the same control.
export function QuantityStepper({ name, qty, onChange, disabled, saving }) {
  const empty = qty <= 0;
  return (
    <div
      className={`flex min-h-10 w-full items-center justify-between rounded-xl transition ${empty ? 'bg-white ring-2 ring-brand-600' : 'bg-brand-700 text-white'}`}
      aria-label={`${name} quantity`} role="group">
      {!empty && (
        <button type="button" className="grid size-10 place-items-center rounded-xl text-xl font-bold hover:bg-brand-800 disabled:opacity-40"
          onClick={() => onChange(qty - 1)} disabled={disabled} aria-label={`Remove one ${name}`}>−</button>
      )}
      <span className={empty ? 'sr-only' : `text-center font-bold tabular-nums ${saving ? 'opacity-60' : ''}`}
        aria-live="polite" data-testid={`qty-${name}`}>
        <span key={qty} className={empty ? '' : 'inline-block animate-pop'}>{qty}</span>
      </span>
      <button type="button"
        className={empty
          ? 'min-h-10 flex-1 rounded-xl text-sm font-extrabold tracking-wide text-brand-700 hover:bg-brand-50 disabled:text-slate-400'
          : 'grid size-10 place-items-center rounded-xl text-xl font-bold hover:bg-brand-800 disabled:opacity-40'}
        onClick={() => onChange(qty + 1)} disabled={disabled || qty >= 10} aria-label={`Add one ${name}`}>
        {empty ? 'ADD' : '+'}
      </button>
    </div>
  );
}

const ALL = 'All';

export function Catalogue({ products, myItems, pending, onChange, editable }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(ALL);
  // Last item added, to replay a small bump on its card.
  const [flash, setFlash] = useState({ id: null, n: 0 });
  const change = (product, next, current) => {
    if (next > current) setFlash((f) => ({ id: product.id, n: f.n + 1 }));
    onChange(product.id, next);
  };
  const qtyOf = (id) => pending[id] ?? myItems.find((i) => i.productId === id)?.qty ?? 0;

  const categories = useMemo(() => [ALL, ...new Set(products.map((p) => p.category))], [products]);
  const q = query.trim().toLowerCase();
  const visible = products.filter(
    (p) => (category === ALL || p.category === category) && (!q || `${p.name} ${p.category}`.toLowerCase().includes(q)),
  );

  return (
    <div className="space-y-4">
      <div className="relative">
        <svg viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-slate-400" aria-hidden="true">
          <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Search milk, noodles, fruit…" aria-label="Search products"
          className="block w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pr-4 pl-11 text-base outline-none transition focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-100" />
      </div>

      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter by category">
        {categories.map((c) => {
          const active = c === category;
          return (
            <button key={c} type="button" aria-pressed={active} onClick={() => setCategory(c)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${active ? 'bg-brand-800 text-lime-300' : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:ring-brand-500'}`}>
              {c}
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-slate-500">
          Nothing matches “{query}”. Try another word or category.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {visible.map((p) => {
            const qty = qtyOf(p.id);
            return (
              <li key={p.id}
                className={`flex flex-col rounded-2xl bg-white p-2.5 ring-1 transition ${qty > 0 ? 'ring-2 ring-brand-500' : 'ring-slate-200 hover:shadow-md'}`}>
                <div className="relative">
                  <div key={flash.id === p.id ? flash.n : 0} className={flash.id === p.id ? 'animate-bump' : ''}>
                    <ProductArt product={p} />
                  </div>
                  {flash.id === p.id && (
                    <span key={`f${flash.n}`} className="animate-float-up pointer-events-none absolute bottom-2 left-1/2 rounded-full bg-brand-800 px-2 py-0.5 text-xs font-bold text-lime-300" aria-hidden>
                      +<Money paise={p.pricePaise} />
                    </span>
                  )}
                  {qty > 0 && (
                    <span className="absolute top-2 left-2 rounded-full bg-brand-800 px-2 py-0.5 text-xs font-bold text-lime-300">In cart</span>
                  )}
                </div>
                <div className="mt-2 flex flex-1 flex-col px-0.5">
                  <p className="text-xs font-medium text-slate-500">{p.unit}</p>
                  <p className="leading-snug font-semibold text-slate-900">{p.name}</p>
                  <p className="mt-1 mb-2 font-bold text-slate-900"><Money paise={p.pricePaise} /></p>
                  <div className="mt-auto">
                    {editable ? (
                      <QuantityStepper name={p.name} qty={qty} saving={p.id in pending} onChange={(n) => change(p, n, qty)} />
                    ) : (
                      qty > 0 && <span className="text-sm font-semibold">× {qty}</span>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
