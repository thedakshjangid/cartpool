// All amounts arrive from the server as integer paise. Format only at the edge.
export function formatPaise(paise) {
  if (typeof paise !== 'number' || Number.isNaN(paise)) return '—';
  const negative = paise < 0;
  const abs = Math.abs(paise);
  const rupees = Math.floor(abs / 100);
  const rest = abs % 100;
  const body = rest === 0 ? rupees.toLocaleString('en-IN') : `${rupees.toLocaleString('en-IN')}.${String(rest).padStart(2, '0')}`;
  return `${negative ? '−' : ''}₹${body}`;
}
