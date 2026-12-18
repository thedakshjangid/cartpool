import { useNow } from '../hooks/useNow';
import { clockSkewMs, formatDuration, msUntil } from '../lib/time';

// Shows time left until `deadline`, measured on the server clock.
export function Countdown({ deadline, serverNow, receivedAt, label, className }) {
  const now = useNow(1000, Boolean(deadline));
  if (!deadline) return null;
  const skew = clockSkewMs(serverNow, receivedAt ?? now);
  const left = msUntil(deadline, skew, now);
  const urgent = left !== null && left < 60000;
  return (
    <span className={[className, urgent ? 'text-rose-700' : ''].join(' ')} aria-live="off">
      {label && <span className="sr-only">{label}: </span>}
      <span className="tabular-nums font-semibold">{left === 0 ? 'Time up' : formatDuration(left)}</span>
    </span>
  );
}
