// Countdowns use the server clock. We measure how far the browser clock is
// from serverNow when a response arrives and correct every tick by that skew.
export function clockSkewMs(serverNow, receivedAt = Date.now()) {
  const server = Date.parse(serverNow);
  return Number.isNaN(server) ? 0 : server - receivedAt;
}

export function msUntil(isoDeadline, skewMs = 0, now = Date.now()) {
  const deadline = Date.parse(isoDeadline);
  if (Number.isNaN(deadline)) return null;
  return Math.max(0, deadline - (now + skewMs));
}

export function formatDuration(ms) {
  if (ms == null) return '—';
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mmss = `${String(m).padStart(h ? 2 : 1, '0')}:${String(s).padStart(2, '0')}`;
  return h ? `${h}:${mmss}` : mmss;
}
