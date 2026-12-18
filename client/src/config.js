// The single development flag that swaps the real API for the in-browser mock.
// Default is OFF. Turn it on with `npm run dev:mock` or VITE_USE_MOCKS=true.
export const USE_MOCKS =
  import.meta.env.MODE === 'mock' || import.meta.env.VITE_USE_MOCKS === 'true';

export const POLL_INTERVAL_MS = 4000;
export const MAX_BACKOFF_MS = 30000;
export const FREE_DELIVERY_PAISE = 19900; // fallback only; the server sends remainingPaise
