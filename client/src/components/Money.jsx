import { formatPaise } from '../lib/money';

export function Money({ paise, className }) {
  return <span className={['tabular-nums', className].filter(Boolean).join(' ')}>{formatPaise(paise)}</span>;
}
