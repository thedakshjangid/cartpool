import { Money } from './Money';
import { FeeProgress } from './FeeProgress';

// Every number here comes straight from the server's cart view.
export function BillPanel({ cart }) {
  const bill = cart.myBill;
  const estimate = cart.status === 'open';
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Your bill</h2>
        {estimate ? (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">Estimate until locked</span>
        ) : (
          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">Final quote</span>
        )}
      </div>
      <FeeProgress subtotalPaise={cart.subtotalPaise} remainingPaise={cart.remainingPaise} />
      <dl className="mt-4 space-y-1.5 text-sm">
        <Row label="Your items" value={bill.itemsPaise} />
        <Row label={`Your share of fees (${cart.activeCount || 0} ${cart.activeCount === 1 ? 'shopper' : 'shoppers'})`} value={bill.feePaise} />
        <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold">
          <dt>You pay</dt>
          <dd><Money paise={bill.duePaise} /></dd>
        </div>
        {bill.itemsPaise > 0 && (
          <>
            <Row label="Ordering alone would cost" value={bill.soloPaise} muted />
            <div className="flex justify-between rounded-lg bg-emerald-50 px-2 py-1.5 font-semibold text-emerald-800">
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
