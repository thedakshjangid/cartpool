# CartPool client

React 19 + Vite + Tailwind CSS 4 + React Router 7 + Axios. Tests use Vitest and React Testing Library. This folder is owned by the UI workstream (feature/ui) and follows the v1.1 contract in [CartPool-Master-Plan.md](../CartPool-Master-Plan.md).

## Run

```bash
cd client
npm ci
npm run dev        # real API: Vite proxies /api to http://localhost:5000 (start server/ first)
npm run dev:mock   # in-browser mock API, no server or MongoDB needed
npm test           # Vitest, 30 tests
npm run lint
npm run build
```

**Mocks are off by default.** The only switch is `npm run dev:mock` (Vite mode `mock`) or `VITE_USE_MOCKS=true`. When mocks are on, the header shows a yellow **MOCK API** badge. Mock accounts mirror the server seed: asha@example.test and ravi@example.test (Hostel A), sana@example.test (Hostel B), password `CartPoolDemo1!`. The mock seeds Asha's open "Evening snacks" cart with a ₹169 grocery pack so the ₹30 noodles demo works immediately. Mock data is kept in localStorage (`cartpool.mockdb`); clear it to reset.

## Structure

| Path | Purpose |
|---|---|
| `src/api/http.js` | Axios instance (`baseURL: /api`), Bearer token, 401 → clear session and redirect once |
| `src/api/index.js` | One function per contract endpoint |
| `src/api/errors.js` | Normalises `{"error":{code,message,details}}` and network failures; friendly copy per error code |
| `src/hooks/usePolling.js` | 4 s polling, ignores responses with an older `version`, exponential backoff, refresh on tab focus / reconnect, stops on 401/403/404 and final states |
| `src/hooks/useItemEditor.js` | Serialises quantity edits per product; sends absolute `qty`, last value wins |
| `src/lib/time.js` | Countdown on the server clock using `serverNow` skew |
| `src/lib/returnPath.js` | Validates `?next=` so login only returns to local paths such as `/join/:code` |
| `src/pages/` | Login, register, hostel board, start a cart, invite preview, cart room |
| `src/mocks/` | Mock adapter used only when the flag is on, and by UI tests |

The UI never computes bills. Every amount shown comes from the server cart view (integer paise, formatted at the edge). The free-delivery bar target is `subtotalPaise + remainingPaise`.

## Tests

- `src/lib/lib.test.js` money formatting, return-path validation, server-clock countdown
- `src/hooks/usePolling.test.jsx` older poll ignored after a newer mutation, 401 stops polling, recovery after a network error
- `src/components/FeeProgress.test.jsx` progress bar below, at and above ₹199
- `src/pages/fixture.test.jsx` renders the shared `docs/fixtures` (Ravi's locked cart) without mocks: frozen bill, ₹34.50 confirm, no item or host controls
- `src/pages/flows.test.jsx` against the mock API: inline login error, invite link preserved through login, other-hostel invite, 401 recovery, Ravi's ₹34.50 / ₹59.50 bill, rapid clicks, lock → blocked placement → confirm → order → pickup, unpaid expiry, host cancel and empty-at-deadline messages (`cancelReason`), stale-version conflict, edit after lock

## Screenshots

Taken against the real API (feature/api 0657b5b) with mocks off.

| Asha, ₹30 short | Ravi's board (phone) | Ravi's bill (phone) |
|---|---|---|
| ![](screenshots/01-asha-cart-169.png) | ![](screenshots/02-ravi-board-mobile.png) | ![](screenshots/03-ravi-bill-mobile.png) |

| Host, locked and unpaid | Ready for pickup (phone) | Hostel B blocked |
|---|---|---|
| ![](screenshots/04-asha-locked-host.png) | ![](screenshots/05-ravi-ready-mobile.png) | ![](screenshots/07-sana-blocked.png) |

| Host cancelled (phone) | Unpaid at payment deadline (phone) | Finished carts with reasons |
|---|---|---|
| ![](screenshots/08-ravi-host-cancelled.png) | ![](screenshots/09-ravi-unpaid-cancelled.png) | ![](screenshots/10-asha-board-finished.png) |
