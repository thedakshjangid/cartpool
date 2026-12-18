import { FREE_DELIVERY_PAISE } from '../config';
import { Money } from './Money';

// Progress toward free delivery. The target is derived from server values
// (subtotal + remaining) so the client never re-implements fee rules.
export function FeeProgress({ subtotalPaise = 0, remainingPaise = 0, compact = false }) {
  const target = remainingPaise > 0 ? subtotalPaise + remainingPaise : Math.max(subtotalPaise, FREE_DELIVERY_PAISE);
  const pct = target > 0 ? Math.min(100, Math.round((subtotalPaise / target) * 100)) : 0;
  const unlocked = remainingPaise <= 0 && subtotalPaise > 0;
  return (
    <div>
      <div
        className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
        role="progressbar"
        aria-label="Progress to free delivery"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${unlocked ? 'bg-emerald-500' : 'bg-brand-500'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {!compact && (
        <p className="mt-1.5 text-sm text-slate-600">
          {unlocked ? (
            <span className="font-medium text-emerald-700">Free delivery unlocked. The small handling charge is still shared.</span>
          ) : subtotalPaise === 0 ? (
            <>Add items to start the pool. Free delivery at <Money paise={target} />.</>
          ) : (
            <>
              <Money paise={remainingPaise} className="font-semibold text-slate-900" /> more for free delivery
            </>
          )}
        </p>
      )}
    </div>
  );
}
