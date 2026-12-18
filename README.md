# CartPool

**A shared grocery cart for hostel residents.** People in the same building pool their quick-commerce orders, cross the free-delivery threshold together, split the remaining fees fairly to the paisa, and each confirm only their own frozen share before the host places the order.

MERN stack: MongoDB, Express, React and Node.js. Built for the Frigga Cloud Software Developer Intern assessment.

> **Demo boundary.** QuickMart, its catalogue, prices and fees are fictional. Payments, order placement and pickup are simulated. No real money or groceries move. The app shows a persistent “Demo · No money moves” label.

![Both shoppers confirmed, host can place the order](client/demo/screenshots/desktop-05-all-confirmed.png)

**[Watch the 97-second two-user walkthrough](client/demo/cartpool-demo.mp4)** · [Demo notes and all screenshots](client/demo.md)

## Contents

- [The problem](#the-problem)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Setup and running](#setup-and-running)
- [Demo accounts and walkthrough](#demo-accounts-and-walkthrough)
- [API summary](#api-summary)
- [Tests and quality checks](#tests-and-quality-checks)
- [Known limitations](#known-limitations)
- [Code0 usage](#code0-usage)
- [How other AI tools were used](#how-other-ai-tools-were-used)
- [Bug log](#bug-log)
- [Repository map](#repository-map)

## The problem

Quick-commerce apps charge delivery, small-cart and handling fees that hit small orders hardest. A student who wants ₹30 of noodles pays ₹94 on their own. Meanwhile someone two floors up is about to order ₹169 of groceries and is ₹30 short of free delivery. Neither knows about the other, and if they did, they would still have to work out who owes what, chase payments, and trust the host not to change the bill.

**How this differs from Swiggy and Zomato group ordering.** Both apps launched group ordering in 2024 ([YourStory](https://yourstory.com/2024/08/zomato-swiggy-unveil-group-ordering-feature), [Swiggy engineering blog](https://blog.swiggy.com/2024/08/31/heres-how-swiggy-built-the-group-ordering-feature/)). A host shares a link with friends, everyone adds to one cart, and the host checks out for the whole order. That works for a group that already knows each other and has agreed who pays. CartPool targets a different case:

| | Platform group ordering | CartPool |
|---|---|---|
| Who joins | Friends the host invites by link | Anyone in the same hostel can find the cart on a hostel board, or use a link |
| Who pays | Host checks out for the whole order; settling up happens outside the app | Each shopper confirms only their own share |
| Fee split | Not the app's concern | Fees split equally among shoppers with items, to the paisa, with a “you save ₹X vs ordering alone” comparison |
| Price changes | Cart stays editable until checkout | Host locks a frozen quote. Amounts can't change after someone has agreed to them |
| Someone drops out | Host absorbs it | If anyone hasn't confirmed by the payment deadline, the whole order is cancelled rather than silently raising others' bills |

## Features

- **Accounts per hostel.** Email/password registration with a demo hostel code (A or B), JWT login, invite links preserved through login.
- **Hostel board.** Open carts in your building with host first name, pickup point, shopper count, time left and the amount still needed for free delivery. Other people's items are never shown. “My carts” keeps hosted and joined carts after they close, with the reason a cart was cancelled.
- **Start or join a cart.** Title, pickup point and a 5–60 minute window. Join from the board or a `/join/:code` link. Another hostel's cart can't be joined by either route.
- **Cart room.** Fixed catalogue, quantity controls, your own lines only, a live bill (items, fee share, total, what you'd pay alone, what you save), a free-delivery progress bar and a countdown on server time. Updates arrive by 4-second polling.
- **Fair fee split.** Fees are split equally among shoppers with items. Leftover paise go one each to the first shoppers by stable user ID. A host who buys nothing owes nothing. All money is integer paise.
- **Checkout.** The host locks the cart, which freezes a quote. Each shopper presses “Simulate payment” for their exact frozen amount within 15 minutes. Placement stays disabled until everyone has confirmed. The host then places the order and marks it ready for pickup.
- **Deadlines without timers.** The server checks deadlines on every read and write. An empty cart is cancelled at its deadline, a full one is locked, and an unpaid locked cart is cancelled when the payment window closes. Restarting the server doesn't reset any window.
- **Safe under concurrency.** Cart edits are atomic and versioned, a late edit after lock is rejected, and two shoppers confirming at the same moment both succeed once.
- **Mobile friendly.** Layouts tested at iPhone 13 size as well as desktop.

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19, Vite 8, Tailwind CSS 4, React Router 7, Axios |
| Backend | Node.js, Express 5, Mongoose 9, Zod 4, bcryptjs, jsonwebtoken, helmet, express-rate-limit |
| Database | MongoDB (8 used in testing) |
| Tests | Jest (pricing), Node test runner + Supertest + mongodb-memory-server (API), Vitest + React Testing Library (UI) |
| Quality | ESLint in both packages, a root fixture check that keeps the shared API example in sync |

## Architecture

```text
 Browser (React SPA)                          Express API (/api)                     MongoDB
┌────────────────────────────┐   HTTPS/JSON   ┌───────────────────────────────┐     ┌──────────────┐
│ pages/  Board, Cart, Join  │ ─────────────► │ app.js   routes, Zod, JWT,    │ ──► │ users        │
│ hooks/  usePolling (4 s),  │  Bearer token  │          rate limit, errors   │     │ products     │
│         useItemEditor      │ ◄───────────── │ cart.js  lifecycle, views,    │ ◄── │ carts        │
│ api/    Axios + error map  │   cart view    │          permissions          │     │  (members,   │
│ lib/    money, time skew   │                │ pricing.js  pure fee split    │     │   items,     │
└────────────────────────────┘                │ db.js    schemas, seed        │     │   version)   │
                                              └───────────────────────────────┘     └──────────────┘
```

**Server owns every number.** The client never computes a bill. It formats integer paise that the API returns. Prices, owners and totals sent by a client are ignored.

**Pricing is a pure function.** `server/src/pricing.js` takes members and the fee rules and returns the subtotal, fees, and each person's bill and solo comparison. The same `fees()` function prices the pooled order and each solo comparison, so savings are always consistent. Fee rules are frozen into a cart when it's created, and product prices are frozen when an item is added.

| Item subtotal | Delivery | Small-cart fee | Handling | Total fees |
|---|---:|---:|---:|---:|
| Empty | ₹0 | ₹0 | ₹0 | ₹0 |
| Above ₹0, below ₹99 | ₹30 | ₹25 | ₹9 | ₹64 |
| ₹99 to below ₹199 | ₹30 | ₹0 | ₹9 | ₹39 |
| ₹199 or more | ₹0 | ₹0 | ₹9 | ₹9 |

**Cart lifecycle.** States are evaluated lazily on each request, in order, from timestamps stored in MongoDB.

```text
open ──lock / deadline──► locked ──all confirmed──► (host) ordered ──► ready for pickup
  │                          │
  └─ empty at deadline ──►  cancelled ◄── payment window closes unpaid, or host cancels
```

**Concurrency.** Each cart document has a `version`. Item edits retry internally with a version guard, so two people editing at once both land. Lock, leave, order, ready and cancel require the version the user saw and fail with `STALE_VERSION` otherwise. Confirmation is bound to the frozen `quoteId` instead of the version, so simultaneous confirmations from different shoppers don't conflict, and a repeat click is a no-op.

**Polling, not sockets.** The client polls the cart every 4 seconds, ignores responses older than the version it already has, backs off on network errors, refreshes on tab focus and reconnect, and stops on 401/403/404 or a final state.

The full contract, state rules and decisions are in [CartPool-Master-Plan.md](CartPool-Master-Plan.md).

## Setup and running

Requires **Node.js 24** (the launcher checks for it; tests and builds also passed on Node 22) and Git.

### Option A: one-command local demo (no MongoDB install)

```sh
git clone https://github.com/thedakshjangid/cartpool.git
cd cartpool
npm run setup                      # installs locked deps in server/ and client/
VITE_USE_MOCKS=false npm run demo  # builds the client and starts API + private MongoDB
```

On Windows, double-click `Start-CartPool.cmd` instead. Open **http://127.0.0.1:5174**. The first run downloads a private MongoDB binary. Data persists in `CartPoolDemo/mongo-repo` under `%LOCALAPPDATA%` (Windows) or your home directory. The server listens on loopback only.

### Option B: development servers

1. Start MongoDB locally (or `docker run -d --name mongo -p 27017:27017 mongo:8`).
2. Configure the API:

   ```sh
   cp server/.env.example server/.env
   node -p "require('node:crypto').randomBytes(32).toString('hex')"   # paste as JWT_SECRET
   ```

   `server/.env.example`:

   ```ini
   MONGODB_URI=mongodb://127.0.0.1:27017/cartpool
   JWT_SECRET=
   CLIENT_URL=http://localhost:5173
   PORT=5000
   ```

   The server refuses to start without `MONGODB_URI` and `JWT_SECRET`. `CLIENT_URL` is not read by the current server, because Vite proxies `/api` in development.

3. Install, seed and run:

   ```sh
   npm install        # root: concurrently
   npm run setup      # server/ and client/ locked deps
   npm run seed       # demo accounts and catalogue (safe to re-run)
   npm run dev        # API on :5000, Vite on :5173 with /api proxied
   ```

Open **http://localhost:5173**. Health check: http://localhost:5000/api/health.

`npm --prefix client run dev:mock` runs the UI against an in-browser mock API with no server or database. A yellow **MOCK API** badge shows when mocks are on. They're off by default and were off for every verification below.

## Demo accounts and walkthrough

Public demo password for all three: `CartPoolDemo1!` (demo-only, fictional data).

| Account | Hostel |
|---|---|
| `asha@example.test` | A |
| `ravi@example.test` | A |
| `sana@example.test` | B (used to show cross-hostel access is blocked) |

Sign in as Asha in one browser window and Ravi in a private window.

1. Asha starts a cart and adds a ₹169 grocery pack. She's ₹30 short of free delivery and would pay ₹208 alone.
2. Ravi sees the cart on his hostel board, joins, and adds ₹30 noodles. The subtotal reaches ₹199 and delivery becomes free.
3. The remaining ₹9 handling fee splits ₹4.50 each.

| Shopper | Items | Alone | Fee share | Pooled bill | Saved |
|---|---:|---:|---:|---:|---:|
| Asha | ₹169 | ₹208 | ₹4.50 | ₹173.50 | ₹34.50 |
| Ravi | ₹30 | ₹94 | ₹4.50 | ₹34.50 | ₹59.50 |
| Total | ₹199 | ₹302 | ₹9 | ₹208 | ₹94 |

4. Asha locks the cart. “Place order (0/2 paid)” is disabled.
5. Both press “Simulate payment”. Asha places the order and marks it ready. Ravi's screen shows “Ready for pickup”.
6. Sana opens the invite link and is told the cart belongs to another hostel.

The [video](client/demo/cartpool-demo.mp4) shows exactly this, laptop and phone side by side. [client/demo.md](client/demo.md) has timestamps and every screenshot.

## API summary

All routes are under `/api`. Success responses are `{"data": ...}`. Errors are `{"error": {"code", "message", "details"}}` with codes such as `VALIDATION_ERROR`, `NOT_SAME_HOSTEL`, `CART_LOCKED`, `STALE_VERSION`, `QUOTE_MISMATCH`, `PAYMENT_EXPIRED` and `UNSETTLED_PARTICIPANTS`. Everything except health, register and login needs `Authorization: Bearer <token>`.

| Method and path | Purpose |
|---|---|
| `GET /health` | Health check |
| `POST /auth/register` | `name, email, password, hostelCode` → token and user |
| `POST /auth/login` | `email, password` → token and user (rate-limited) |
| `GET /auth/me` | Current user and hostel |
| `GET /me/savings` | Authenticated personal totals and up to ten recent purchases, newest first. Only ready carts with a positive personal basket count. Earlier orders without completion dates show no date. |
| `GET /products` | Catalogue: `id` (slug), `name`, `category`, `unit`, `pricePaise` |
| `GET /carts?scope=hostel\|mine` | Cart summaries for the board: counts, deadlines, `remainingPaise`, `confirmedCount`, never other people's items |
| `POST /carts` | Start a cart: `title, pickup, durationMinutes` |
| `GET /carts/invite/:code` | Invite preview (same hostel only) |
| `POST /carts/invite/:code/join` | Join (idempotent) |
| `GET /carts/:id` | Participant view: your items and bill, cart totals, host extras for the host |
| `PUT /carts/:id/items/:productId` | Set an absolute `qty` 0–10. 0 removes the line |
| `POST /carts/:id/leave` · `/lock` · `/order` · `/ready` · `/cancel` | Lifecycle actions, each with the `version` the user saw |
| `POST /carts/:id/confirm` | Simulated payment, bound to `quoteId` |

Example responses are in [docs/fixtures](docs/fixtures) and section 5 of the [master plan](CartPool-Master-Plan.md).

## Tests and quality checks

From the repository root:

```sh
npm test        # fixture check, then server tests, then client tests
npm run lint    # ESLint in server/ and client/
npm run build   # production client build
```

| Suite | Count | What it covers |
|---|---:|---|
| Fixture check | 1 script | The shared API example adds up: ₹199 subtotal, ₹9 fees, ₹34.50 + ₹173.50 = ₹208, summary matches cart view |
| Pricing (Jest) | 6 | Fee tier boundaries at ₹0, ₹99 and ₹199; leftover paise across 7 shoppers; host with no items owes ₹0; 200 deterministic carts where bills always sum to the total and nobody saves a negative amount |
| API (Node test runner + Supertest, real MongoDB in memory) | 17 | Private savings history, auth and hostel privacy, permissions, simultaneous additions, lock race, both deadlines across a restart, partial payment expiry, double-click and simultaneous confirmation, cancellation reasons, summary counts |
| UI (Vitest + RTL) | 44 | Savings dashboard, money and server-clock helpers, polling ignores stale responses and stops on 401, fee bar, fixture rendering, full login → join → lock → confirm → order → pickup flow, form error messages |

The API tests download a MongoDB binary on first run. If that download is blocked, point `MONGOMS_SYSTEM_BINARY` at an existing `mongod`.

Manual end-to-end checks with two and three browser contexts and mocks off are recorded in [docs/testing.md](docs/testing.md).

## Known limitations

- **Demo database compatibility.** If MongoDB aborts during CPU detection on Linux, try `MONGOMS_VERSION=7.0.24 npm run demo` for this local prototype. The same override worked for the API tests.
- **Visuals.** Product cards use original illustrations. Profiles fall back to initials. Photo uploads and live retail integration are outside this assessment.

- **Simulated money and stock.** No payment gateway, retailer API, refunds or stock checks. “Simulate payment” only records consent to a frozen amount.
- **Hostel membership is self-declared.** Hostel codes A and B are public labels chosen at registration, not verified residency.
- **All-or-nothing payment.** If one shopper doesn't confirm in time the whole order is cancelled. A “drop and re-quote” flow would need fresh consent from everyone and is left out.
- **Polling, not real time.** Updates can take up to 4 seconds. WebSockets were a stretch goal.
- **Confirmation cutoff.** The server samples the time before the database write. A request checked before the cutoff may finish after it if expiry has not already cancelled the cart.
- **Lazy deadlines.** State advances when someone reads or writes a cart, so an abandoned cart shows as expired only once it's next accessed. That's correct for every user-visible view but means no background notifications.
- **Single shop and fee table.** One fictional platform with fixed rules and a small catalogue.
- **Local demo only.** Not deployed. The one-command demo listens on loopback, so a phone on the same Wi-Fi can't join. The JWT is kept in `localStorage` and lasts 8 hours, which is fine for a demo but would move to an httpOnly cookie in production.
- **Small scale.** Up to 20 participants per cart, no pagination on the board.
- **Dev-only audit warnings.** `npm audit` in `server/` reports 18 moderate issues in `glob` and `minimatch` inside Jest 30, which pins those versions. They only run against our own test files, and `npm audit --omit=dev` reports 0. `client/` reports 0.

## Code0 usage

### Activity 1 — Diagnosing contradictory payment messages

- **Prompt** — After both shoppers confirmed, why did the banner say everyone had confirmed while the card and badge still showed pending payments? Inspect the frontend and recommend regression tests without editing files.
- **Code0’s finding** — The banner checked group readiness, the payment notice checked only the current shopper, and the badge used the cart status alone.
- **Decision** — Keep the cart locked until placement. Derive display readiness from a positive active shopper count and matching confirmation count. Only the host can place an order, so the host’s permission flag cannot determine the guest message.
- **Verification and outcome** — Codex reproduced two failing regression tests, implemented [a519d77](https://github.com/thedakshjangid/cartpool/commit/a519d772964ccb366b2668b66b7852e01ac2e0a5), and verified 34 UI tests at that revision plus a two-shopper browser walkthrough. Code0 contributed the diagnosis and test plan. The separate local implementation attempt remains unverified.
- **Evidence** — [Session log with the original prompt](docs/code0-log.md). The VS Code screenshots were shared privately.

### Activity 2 — Reviewing fee allocation

- **Prompt** — Check seven-way rounding, empty baskets and the ₹199 free-delivery threshold.
- **Code0's suggestion** — Verify full bills and test shuffled member IDs and different remainders.
- **Decision and outcome** — Keep the existing algorithm. Four shares of ₹1.29 and three of ₹1.28 total exactly ₹9.
- **Verification** — Codex ran the six pricing tests and seven additional one-off checks. All passed.
- **Evidence** — [Review and verification log](docs/code0-log.md#18-december-2026--fee-splitting-and-rounding-review). Screenshot retained privately.

### Activity 3 — Concurrent confirmations and payment expiry

- **Prompt** — Review simultaneous confirmations, duplicate clicks and expiry during a payment.
- **Code0’s finding** — The atomic update prevents duplicate confirmations. A request can pass the deadline check before its write finishes.
- **Decision** — Document the simulated checkout's timing rule and verify competing writes. No production code changed.
- **Verification** — Codex ran 15 existing API tests and three local checks covering expiry first, confirmation first and early host placement. All passed.
- **Evidence** — [Detailed review and test environment](docs/code0-log.md#18-december-2026--concurrent-confirmations-and-the-payment-deadline). Screenshot retained privately.

## How other AI tools were used

The project owner set the scope, coordinated the work and ran manual checks. Coding agents worked in separate directories against a shared written contract, with handoffs on [issue #1](https://github.com/thedakshjangid/cartpool/issues/1).

| Tool | Area | What it did |
|---|---|---|
| ChatGPT / Codex | `server/`, root scripts | API, Mongoose models, pricing, lifecycle and concurrency logic, seed data, backend tests ([PR #3](https://github.com/thedakshjangid/cartpool/pull/3)). Also the one-command demo launcher and the integration fix in a519d77, the savings API and the storefront demo refresh |
| Claude Code | `client/` | React UI, API adapter, polling, mocks and UI tests ([PR #2](https://github.com/thedakshjangid/cartpool/pull/2)), the storefront ([PR #10](https://github.com/thedakshjangid/cartpool/pull/10)), the original recording scripts and screenshots ([PR #6](https://github.com/thedakshjangid/cartpool/pull/6)), form error fix ([PR #4](https://github.com/thedakshjangid/cartpool/pull/4)), board confirmation count ([PR #5](https://github.com/thedakshjangid/cartpool/pull/5), which also changed the API with the owner's approval), and a draft of this README |
| Code0 | Review and diagnosis | See [Code0 usage](#code0-usage) |

## Bug log

Real bugs found during integration and manual testing, all fixed with a regression test.

| Bug | Cause | Fix | Verified by |
|---|---|---|---|
| Two shoppers confirming at the same moment: the second got a stale-version error and had to click again | Confirm required the cart `version`, which the first confirmation had just bumped | Confirm is bound to the frozen `quoteId`, and the write adds the shopper once atomically ([7e871c2](https://github.com/thedakshjangid/cartpool/commit/7e871c2)) | API test “two people and a double click confirm the same frozen quote once each”; both HTTP 200 in a browser run |
| After everyone paid, the banner said “Everyone has confirmed” but the payment card said “Waiting for others” and the badge “Awaiting payments” | Three components used different conditions, and `canOrder` is host-only so guests never saw ready | Readiness derived from locked status and `confirmedCount === activeCount` ([a519d77](https://github.com/thedakshjangid/cartpool/commit/a519d77)). Diagnosed first in a Code0 session | Two failing UI tests then passing, browser walkthrough |
| Board card still said “Awaiting payments” for a fully paid cart | Board summaries had no confirmation count | API summaries include `confirmedCount` (count only, no names) ([PR #5](https://github.com/thedakshjangid/cartpool/pull/5)) | New API test and UI fixture test |
| Registration showed raw validation text like “Too small: expected string to have >=8 characters” | Client displayed Zod's messages directly | Field-specific plain messages that match the server rules ([PR #4](https://github.com/thedakshjangid/cartpool/pull/4)) | 4 new UI tests and a browser check |
| Cancelled carts all looked the same, and the board listed my own carts twice | No reason was recorded; board didn't de-duplicate | `cancelReason` of `host`, `empty` or `unpaid` stored and shown ([3aeab81](https://github.com/thedakshjangid/cartpool/commit/3aeab81), [7af6047](https://github.com/thedakshjangid/cartpool/commit/7af6047)) | API tests for each reason, UI flow tests |

## Repository map

```text
CartPool-Master-Plan.md   Scope, state rules and the shared API contract
package.json              Root scripts: setup, dev, seed, test, lint, build, demo
Start-CartPool.cmd        Windows one-click demo launcher
server/                   Express API (src/app.js, cart.js, pricing.js, db.js, seed.js) and tests
client/                   React app (src/pages, components, hooks, api, lib, mocks) and tests
client/demo.md, demo/     Walkthrough video, screenshots and the scripts that recorded them
docs/fixtures/            Shared example API responses, checked by scripts/check-fixture.cjs
docs/testing.md           Manual verification checklist
docs/code0-log.md         Code0 session log
```
