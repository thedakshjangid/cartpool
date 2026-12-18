import { useState } from 'react';

// Profile picture when the API sends avatarUrl (proposed on issue #8), otherwise
// initials on a colour picked from the name, so the same person always looks the same.
const PALETTE = [
  ['#c8ef3f', '#0a3324'],
  ['#fcd34d', '#3b2a05'],
  ['#7dd3fc', '#0b2a3b'],
  ['#fda4af', '#3d0b14'],
  ['#c4b5fd', '#1e1240'],
  ['#86efac', '#06301a'],
];

function hash(text = '') {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return h;
}

function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

const SIZES = { xs: 'size-6 text-[10px]', sm: 'size-8 text-xs', md: 'size-10 text-sm', lg: 'size-16 text-xl' };

export function Avatar({ name, src, size = 'sm', ring = 'ring-white', decorative = false, className = '' }) {
  const [broken, setBroken] = useState(false);
  const [bg, fg] = PALETTE[hash(name) % PALETTE.length];
  const base = `inline-grid shrink-0 place-items-center overflow-hidden rounded-full font-bold ring-2 ${ring} ${SIZES[size]} ${className}`;
  const label = decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': name };
  if (src && !broken) {
    return (
      <span className={base} {...label}>
        <img src={src} alt="" className="size-full object-cover" onError={() => setBroken(true)} loading="lazy" />
      </span>
    );
  }
  return (
    <span className={base} style={{ background: bg, color: fg }} {...label}>
      {initials(name)}
    </span>
  );
}

// Overlapping stack. Guests never learn other members' names, so unnamed
// shoppers show as neutral placeholders.
export function AvatarStack({ people = [], extra = 0, size = 'xs', ring = 'ring-white', max = 4 }) {
  const shown = people.slice(0, max);
  const more = Math.max(0, people.length - shown.length) + extra;
  return (
    <span className="flex -space-x-1.5" aria-hidden>
      {shown.map((p, i) => <Avatar key={p.key ?? i} name={p.name} src={p.avatarUrl} size={size} ring={ring} decorative />)}
      {more > 0 && (
        <span className={`inline-grid place-items-center rounded-full bg-brand-100 font-bold text-brand-800 ring-2 ${ring} ${SIZES[size]}`}>+{more}</span>
      )}
    </span>
  );
}
