import { Money } from './Money';

export function QuantityStepper({ name, qty, onChange, disabled, saving }) {
  return (
    <div className="flex items-center gap-1" aria-label={`${name} quantity`}>
      <button type="button" className="size-9 rounded-lg bg-slate-100 text-lg font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-40"
        onClick={() => onChange(qty - 1)} disabled={disabled || qty <= 0} aria-label={`Remove one ${name}`}>−</button>
      <span className={`w-7 text-center font-semibold tabular-nums ${saving ? 'text-slate-400' : ''}`} aria-live="polite" data-testid={`qty-${name}`}>{qty}</span>
      <button type="button" className="size-9 rounded-lg bg-brand-600 text-lg font-bold text-white hover:bg-brand-700 disabled:bg-slate-300"
        onClick={() => onChange(qty + 1)} disabled={disabled || qty >= 10} aria-label={`Add one ${name}`}>+</button>
    </div>
  );
}

export function Catalogue({ products, myItems, pending, onChange, editable }) {
  const qtyOf = (id) => pending[id] ?? myItems.find((i) => i.productId === id)?.qty ?? 0;
  const byCategory = products.reduce((acc, p) => {
    (acc[p.category] ||= []).push(p);
    return acc;
  }, {});
  return (
    <div className="space-y-5">
      {Object.entries(byCategory).map(([category, list]) => (
        <div key={category}>
          <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">{category}</h3>
          <ul className="divide-y divide-slate-100 rounded-xl ring-1 ring-slate-200">
            {list.map((p) => {
              const qty = qtyOf(p.id);
              return (
                <li key={p.id} className={`flex items-center justify-between gap-3 p-3 ${qty > 0 ? 'bg-brand-50/50' : ''}`}>
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900">{p.name}</p>
                    <p className="text-sm text-slate-500">{p.unit} · <Money paise={p.pricePaise} /></p>
                  </div>
                  {editable ? (
                    <QuantityStepper name={p.name} qty={qty} saving={p.id in pending} onChange={(q) => onChange(p.id, q)} />
                  ) : (
                    qty > 0 && <span className="text-sm font-semibold">× {qty}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
