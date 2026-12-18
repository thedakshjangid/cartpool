// Licensed product photos live in src/assets/products/<product id>.(webp|jpg|png),
// with their source and licence recorded in src/assets/products/CREDITS.md.
// Any product without a photo falls back to the original illustration below.
const PHOTOS = Object.fromEntries(
  Object.entries(import.meta.glob('../assets/products/*.{webp,jpg,jpeg,png}', { eager: true, import: 'default' }))
    .map(([path, url]) => [path.split('/').pop().replace(/\.[^.]+$/, ''), url]),
);

// Original flat illustrations drawn for CartPool (no third-party images or licences needed).
// Keyed by product id with a category fallback, so new catalogue items still get artwork.

const TILE = {
  Staples: '#f3ead7',
  Snacks: '#fbe3d3',
  Dairy: '#e3eef8',
  Bakery: '#f6e6cf',
  Fruit: '#e6f3d8',
};

const ART = {
  'grocery-pack': (
    <>
      <path d="M30 44h60l-6 50a8 8 0 0 1-8 7H44a8 8 0 0 1-8-7z" fill="#17714a" />
      <path d="M44 44c0-12 7-20 16-20s16 8 16 20" fill="none" stroke="#0d4630" strokeWidth="5" strokeLinecap="round" />
      <circle cx="47" cy="40" r="9" fill="#e9473b" />
      <path d="M61 30c5-6 14-4 16 2-6 4-12 3-16-2z" fill="#7cc243" />
      <rect x="64" y="28" width="12" height="20" rx="3" fill="#f2c14e" />
      <rect x="42" y="62" width="36" height="16" rx="8" fill="#c8ef3f" />
    </>
  ),
  noodles: (
    <>
      <path d="M26 52h68c0 22-15 40-34 40S26 74 26 52z" fill="#e9473b" />
      <rect x="22" y="46" width="76" height="10" rx="5" fill="#c23a2f" />
      <path d="M38 46c2-10 6-10 8 0m4 0c2-12 6-12 8 0m4 0c2-10 6-10 8 0m4 0c2-12 6-12 8 0" fill="none" stroke="#f6d27a" strokeWidth="4" strokeLinecap="round" />
      <path d="M70 18l-14 34M80 20l-18 32" stroke="#8a5a32" strokeWidth="4" strokeLinecap="round" />
      <circle cx="60" cy="72" r="8" fill="#fff4dc" />
    </>
  ),
  milk: (
    <>
      <path d="M44 22h32v12l8 12v52a6 6 0 0 1-6 6H42a6 6 0 0 1-6-6V46l8-12z" fill="#ffffff" stroke="#9cc0e0" strokeWidth="3" />
      <rect x="44" y="16" width="32" height="10" rx="3" fill="#2f7ed8" />
      <rect x="36" y="58" width="48" height="26" fill="#2f7ed8" />
      <path d="M48 71c4-6 8 6 12 0s8 6 12 0" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  bread: (
    <>
      <path d="M24 56c0-14 16-22 36-22s36 8 36 22c0 6-4 8-8 8v26a6 6 0 0 1-6 6H38a6 6 0 0 1-6-6V64c-4 0-8-2-8-8z" fill="#d99a4e" />
      <path d="M34 60c0-8 12-14 26-14s26 6 26 14" fill="none" stroke="#b5762f" strokeWidth="3" />
      <path d="M46 70l6-6m6 12l8-8m4 14l6-6" stroke="#f3c98a" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  eggs: (
    <>
      <rect x="18" y="62" width="84" height="30" rx="8" fill="#8fb3a0" />
      <ellipse cx="38" cy="58" rx="12" ry="15" fill="#fff8ec" />
      <ellipse cx="60" cy="54" rx="12" ry="15" fill="#f4e2c8" />
      <ellipse cx="82" cy="58" rx="12" ry="15" fill="#fff8ec" />
      <path d="M18 72h84" stroke="#6f9784" strokeWidth="3" />
    </>
  ),
  rice: (
    <>
      <path d="M34 30h52l6 64a6 6 0 0 1-6 6H34a6 6 0 0 1-6-6z" fill="#f4eee0" stroke="#d8c9a6" strokeWidth="3" />
      <path d="M34 30c4-8 48-8 52 0" fill="#e5d7b4" />
      <rect x="38" y="52" width="44" height="28" rx="6" fill="#17714a" />
      <path d="M50 66c3-6 6-6 9 0m3 0c3-6 6-6 9 0" stroke="#c8ef3f" strokeWidth="3" strokeLinecap="round" fill="none" />
    </>
  ),
  apples: (
    <>
      <path d="M60 40c-18-10-38 4-34 26 3 18 16 30 26 28 4-1 6-2 8-2s4 1 8 2c10 2 23-10 26-28 4-22-16-36-34-26z" fill="#e0413a" />
      <path d="M60 40c0-8 2-14 6-18" stroke="#6b4423" strokeWidth="4" strokeLinecap="round" />
      <path d="M64 30c8-8 20-6 22 0-8 6-16 6-22 0z" fill="#5aa83a" />
      <ellipse cx="42" cy="56" rx="5" ry="9" fill="#f37a6f" />
    </>
  ),
  bananas: (
    <>
      <path d="M28 46c6 30 30 46 62 40-4 8-18 14-32 12C38 94 24 74 22 50z" fill="#f2c94c" />
      <path d="M34 40c8 28 30 40 58 34-2 6-14 12-28 10-20-2-34-20-36-42z" fill="#f7d96b" />
      <path d="M24 46l6-8m-2 6l4-10" stroke="#6b4423" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  biscuits: (
    <>
      <circle cx="48" cy="60" r="24" fill="#d49b52" />
      <circle cx="72" cy="60" r="24" fill="#e2ad66" />
      <g fill="#a8702e">
        <circle cx="64" cy="52" r="3" /><circle cx="78" cy="54" r="3" /><circle cx="70" cy="66" r="3" /><circle cx="82" cy="68" r="3" />
      </g>
    </>
  ),
  curd: (
    <>
      <path d="M30 50h60l-6 40a8 8 0 0 1-8 7H44a8 8 0 0 1-8-7z" fill="#ffffff" stroke="#9cc0e0" strokeWidth="3" />
      <ellipse cx="60" cy="50" rx="31" ry="9" fill="#2f7ed8" />
      <ellipse cx="60" cy="49" rx="24" ry="5" fill="#fffdf7" />
      <rect x="40" y="64" width="40" height="14" rx="7" fill="#c8ef3f" />
    </>
  ),
};

const FALLBACK = (
  <>
    <rect x="34" y="34" width="52" height="56" rx="10" fill="#17714a" />
    <rect x="44" y="52" width="32" height="18" rx="9" fill="#c8ef3f" />
  </>
);

export function ProductArt({ product, className = '' }) {
  const photo = PHOTOS[product.id];
  if (photo) {
    return (
      <div className={`aspect-square overflow-hidden rounded-2xl bg-white ${className}`}>
        <img src={photo} alt="" loading="lazy" className="size-full object-cover" />
      </div>
    );
  }
  return (
    <div
      className={`grid aspect-square place-items-center rounded-2xl ${className}`}
      style={{ background: TILE[product.category] || '#eef2ec' }}
    >
      <svg viewBox="0 0 120 120" className="h-4/5 w-4/5" aria-hidden="true" focusable="false">
        {ART[product.id] || FALLBACK}
      </svg>
    </div>
  );
}
