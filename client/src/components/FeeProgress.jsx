import { useEffect, useRef, useState } from 'react';
import { FREE_DELIVERY_PAISE } from '../config';
import { Money } from './Money';

const CONFETTI_COLOURS = ['#c8ef3f', '#17714a', '#fcd34d', '#7dd3fc', '#fda4af'];
const PIECES = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2;
  const dist = 40 + (i % 4) * 14;
  return {
    left: `${10 + ((i * 53) % 80)}%`,
    '--dx': `${Math.round(Math.cos(angle) * dist)}px`,
    '--dy': `${Math.round(Math.sin(angle) * dist - 30)}px`,
    '--rot': `${(i % 2 ? 1 : -1) * (120 + i * 20)}deg`,
    background: CONFETTI_COLOURS[i % CONFETTI_COLOURS.length],
    animationDelay: `${(i % 5) * 30}ms`,
  };
});

// Celebrate only when free delivery flips from locked to unlocked while the
// page is open, never on first load.
function useUnlockMoment(unlocked) {
  const prev = useRef(unlocked);
  const [celebrating, setCelebrating] = useState(false);
  useEffect(() => {
    let timer;
    if (unlocked && !prev.current) {
      setCelebrating(true);
      timer = setTimeout(() => setCelebrating(false), 1600);
    }
    prev.current = unlocked;
    return () => clearTimeout(timer);
  }, [unlocked]);
  return celebrating;
}

// Progress toward free delivery. The target is derived from server values
// (subtotal + remaining) so the client never re-implements fee rules.
export function FeeProgress({ subtotalPaise = 0, remainingPaise = 0, compact = false, tone = 'light' }) {
  const target = remainingPaise > 0 ? subtotalPaise + remainingPaise : Math.max(subtotalPaise, FREE_DELIVERY_PAISE);
  const pct = target > 0 ? Math.min(100, Math.round((subtotalPaise / target) * 100)) : 0;
  const unlocked = remainingPaise <= 0 && subtotalPaise > 0;
  const celebrating = useUnlockMoment(unlocked);
  return (
    <div className="relative">
      {celebrating && (
        <span className="pointer-events-none absolute inset-x-0 top-0 h-3" aria-hidden>
          {PIECES.map((style, i) => <span key={i} className="confetti-piece" style={style} />)}
        </span>
      )}
      <div
        className={`h-2.5 w-full overflow-hidden rounded-full ${tone === 'dark' ? 'bg-white/15' : 'bg-brand-100'} ${celebrating ? 'animate-glow' : ''}`}
        role="progressbar"
        aria-label="Progress to free delivery"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-700 ease-out ${tone === 'dark' ? 'bg-lime-400' : unlocked ? 'bg-lime-500' : 'bg-brand-600'} ${celebrating ? 'bar-shimmer' : ''}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {!compact && (
        <p className="mt-1.5 text-sm text-slate-600" aria-live="polite">
          {unlocked ? (
            <span className={`inline-block font-medium text-brand-700 ${celebrating ? 'animate-pop' : ''}`}>
              Free delivery unlocked. The small handling charge is still shared.
            </span>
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
