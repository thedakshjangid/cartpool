import { Money } from './Money';
import { FeeProgress } from './FeeProgress';

// Every number here comes straight from the server's cart view.
export function BillPanel({ cart }) {
  const bill = cart.myBill;
  const estimate = cart.status === 'open';
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xl font-extrabold tracking-tight">Your bill</h2>
        {estimate ? (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">Estimate until locked</span>
        ) : (
          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">Final quote</span>
        )}
      </div>
      <FeeProgress subtotalPaise={cart.subtotalPaise} remainingPaise={cart.remainingPaise} />
      <dl className="mt-4 space-y-2 text-sm">
        <Row label="Your items" value={bill.itemsPaise} />
        <Row label={`Your share of fees (${cart.activeCount || 0} ${cart.activeCount === 1 ? 'shopper' : 'shoppers'})`} value={bill.feePaise} />
        <div className="flex justify-between border-t border-dashed border-slate-300 pt-3 text-lg font-extrabold">
          <dt>You pay</dt>
          <dd key={bill.duePaise} className="animate-pop"><Money paise={bill.duePaise} /></dd>
        </div>
        {bill.itemsPaise > 0 && (
          <>
            <Row label="Ordering alone would cost" value={bill.soloPaise} muted />
            <div className="mt-2 flex items-center justify-between rounded-2xl bg-lime-300 px-3 py-2.5 font-extrabold text-brand-950">
              <dt>You save</dt>
              <dd><Money paise={bill.savedPaise} /></dd>
            </div>
          </>
        )}
      </dl>
      <p className="mt-3 text-xs text-slate-500">
        Cart total <Money paise={cart.subtotalPaise} /> + fees <Money paise={cart.feesPaise} />, shared by shoppers with items.
      </p>
    </div>
  );
}

function Row({ label, value, muted }) {
  return (
    <div className={`flex justify-between ${muted ? 'text-slate-500' : ''}`}>
      <dt>{label}</dt>
      <dd><Money paise={value} /></dd>
    </div>
  );
}
