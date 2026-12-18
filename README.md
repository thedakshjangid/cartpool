# CartPool

CartPool is a shared grocery cart for hostel residents. People ordering from the same shop can combine their baskets, qualify for free delivery, split the remaining fees, and confirm only their own frozen share.

**Integrated MERN prototype.** React, Vite, Tailwind, Express, Node.js and MongoDB. QuickMart and its fees are fictional; payments and order placement are simulated. No real money or grocery orders move.

## Start the demo

Use Node.js 24 and Git. Clone this repository or update your existing checkout to `main`. Stop any older CartPool demo first (Ctrl+C in its terminal).

- Windows: double-click `Start-CartPool.cmd` in the repository root. Keep that terminal open.
- macOS/Linux: from the repository root run `npm run setup`, then `VITE_USE_MOCKS=false npm run demo`.

Open **http://127.0.0.1:5174**. The first run downloads npm dependencies and a private MongoDB binary. No separate MongoDB installation is required for the demo. Data persists locally in `CartPoolDemo/mongo-repo` under LOCALAPPDATA (Windows) or your home directory. Sign in again after restarting. The server is loopback-only, so links work across browser profiles on the same computer, not across phones.

## Two-user walkthrough

Sign in with `asha@example.test` in a normal browser window and `ravi@example.test` in a private window. Both use the public demo password `CartPoolDemo1!`.

1. Asha starts a cart and adds one ₹169 Grocery pack.
2. Ravi joins from the hostel board and adds ₹30 Noodles.
3. The subtotal reaches ₹199, removing the delivery fee. Each shopper shares ₹4.50 of the ₹9 handling fee.
4. Asha locks the cart. Place order stays disabled until both have confirmed.
5. Asha confirms ₹173.50 and Ravi confirms ₹34.50. Ravi saves ₹59.50 versus ordering alone.
6. Asha places the simulated order and marks it ready for pickup. Ravi sees the same status on refresh/poll.

Use `sana@example.test` (same demo password) to verify that a Hostel B account cannot join the Hostel A cart.

## Development and verification

```sh
npm run setup
npm test
npm run lint
npm run build
```

The fixtures, API and UI tests run from the root. For separate development servers, run `npm install` in the root (concurrently), copy `server/.env.example` to `server/.env` and configure a separate MongoDB URI and JWT secret, seed via `npm run seed`, and start with `npm run dev`. Vite proxies /api to port 5000. Mocks are off by default; don't enable them for integration validation.

- [Master plan and API contract](CartPool-Master-Plan.md)
- [Test evidence and outstanding checks](docs/testing.md)
- [Code0 development log](docs/code0-log.md)
- [Backend implementation, PR #3](https://github.com/thedakshjangid/cartpool/pull/3)
- [Frontend implementation, PR #2](https://github.com/thedakshjangid/cartpool/pull/2)

Backend: Codex. Frontend: Claude Code, with a later Codex integration fix. Daksh owns acceptance, Code0 sessions and submission. Code0 work is logged separately.
