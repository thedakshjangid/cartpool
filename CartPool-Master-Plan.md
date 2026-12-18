# CartPool | Frigga MERN assessment

**Single project plan · v1 · 18–21 December 2026 · All times IST**  
Target submission **Monday 3 PM** · Deadline **Monday 5 PM**  
Save this file at the repository root. It replaces both earlier drafts. All implementation and tests below are planned work.

## 1. What we are building

A hostel resident who wants ₹30 noodles can find a cart in their building, see what joining saves them, and confirm their own share before the host places the order. The demo succeeds when another resident can do this without asking for a link or opening a calculator.

**Demo boundary.** QuickMart is fictional. Catalogue, prices, placement, payments and cancellation are simulated. Show a persistent “Demo · No money moves” label. The pickup point is shared. Hostel membership is a demo assignment, with no physical verification. Real retailer checkout, transfers, escrow, stock reconciliation and refunds are outside this build.

### The screens, in order

1. **Login and registration.** Seed demo accounts for two hostels. Support email/password registration using a demo hostel code. Preserve invite destinations through login.
2. **Hostel board.** Show open carts in the user's hostel with host first name, pickup, active shopper count, time left and amount needed for free delivery. Keep hosted and joined carts in “My carts” after closure. Do not expose individual purchases on the board.
3. **Create or join.** Host picks title, pickup and 5–60 minutes, default 15. Generate a copyable /join/:code link. The board and link use the same authenticated join operation. Require matching hostel on both paths.
4. **Cart room.** Show catalogue, quantity controls, personal items and a sticky bill with item cost, shared fee, total, solo comparison and countdown. Label estimates until locked. Members edit only their own lines. Show the host a consolidated shopping list and payment progress.
5. **Checkout and pickup.** Lock the quote, collect individual mock confirmations, then enable host placement. Mark the order ready for collection at the stated pickup point. Do not display a real payment QR code.

## 2. How to divide the work

| Owner | Branch and files | Deliverable |
|---|---|---|
| Daksh | main through reviewed merges · root scripts, README, this plan, docs/code0-log.md and docs/testing.md | Own decisions, run Code0, verify the two-browser demo, approve merges and submit |
| ChatGPT / Codex | feature/api · server/ including its package files, tests, seed data and server/.env.example | Auth, permissions, database, endpoints, fees, deadlines, concurrent edits and integration tests |
| Claude Code | feature/ui · client/ including its package files, mocks and tests | React screens, responsive layout, client API adapter, polling, offline recovery and UI tests |

**Parallel start.** Commit this plan and root scaffold first. Use separate package locks in client/ and server/ with no root npm workspaces. Root scripts delegate to those directories. Claude can use the example in section 5 immediately. Codex implements and tests the same values. Use one new branch per follow-up fix. If a tool assigns its own branch name, keep the same directory ownership.

**Shared progress.** Pin one GitHub issue called “CartPool integration”. Each agent reads the latest plan, issue and other pull request before a session. Post a handoff in the PR or give it to Daksh to post if write access is unavailable. Include branch, commit, completed behaviour, exact tests run and results, remaining blocker and next owner. Never include secrets. A change to the contract needs an example and agreement in the issue before editing either implementation. Daksh updates this file once. Neither agent should silently change routes or rewrite the other branch.

**Merge order.** Review API first, then update the UI branch from main, disable mocks and run the full flow before merging UI. Run the same checks from a clean clone. A green mocked UI alone does not complete the project.

### Prompts to start each workstream

**For Codex**

> Read CartPool-Master-Plan.md and the latest integration issue. Own server/ only. Implement the v1 API, seed data, pricing and cart state tests first. Return sample responses and exact test results. Flag any contract change before implementing it. Leave client/ and root files alone. End with a handoff for Claude and Daksh.

**For Claude Code**

> Read CartPool-Master-Plan.md and the latest integration issue. Own client/ only. Build the responsive hostel board and shared checkout using the v1 fixture first. Keep mocks behind one explicit development flag, default off. Use server totals and timestamps. Test stale responses, lock, unpaid and pickup states. Run against the API when available. Leave server/ and root files alone. End with a handoff for Codex and Daksh.

## 3. Build schedule

| Checkpoint | Codex | Claude Code | Daksh verifies |
|---|---|---|---|
| Fri 18 · evening | Health, auth, seed, pricing tests | App shell, login, board and cart fixture | Root scripts, shared plan, Code0 review and arithmetic |
| Sat 19 · 1 PM | Create, list, join, quantities and totals | Connect board, join and quantities to API | Two users see the same ₹199 crossing after refresh |
| Sat 19 · 8 PM | Lock, confirm, cancel, order, pickup and permission tests | Countdown, personal bill, host controls and errors | End-to-end order in two browser profiles with mocks off |
| Sun 20 · 1 PM | Race, restart, expiry and authorization tests | Responsive polish, network recovery and UI tests | Reproduce edge cases, record bugs and fixes |
| Sun 20 · 6 PM | Fix defects and document API examples | Finish screenshots and demo layout | Freeze features, test clean setup and record demo |
| Mon 21 · 10 AM–1 PM | Critical fixes only | Critical fixes only | Run tests, lint and build. Finish README and Code0 evidence |
| Mon 21 · 1–3 PM | Support final review | Support final review | Fresh clone, public links, secret check and submission |

**If behind.** Keep the board, shared cart, two-user checkout, server deadlines, permissions and pricing tests. Reduce catalogue to 10 products, skip search and use seeded demo users if registration must slip. Defer Socket.IO, QR invites, charts, deployment and automatic re-quoting until the full demo passes. Four-second polling is the baseline.

## 4. Pricing and checkout rules

Use integer paise everywhere. Seed one platform with the following rules. Freeze the rules at creation and product prices when added. Reuse one fee function for a pooled order and each person's solo comparison.

| Item subtotal | Delivery | Small-cart fee | Handling | Total fees |
|---|---:|---:|---:|---:|
| Empty | ₹0 | ₹0 | ₹0 | ₹0 |
| Above ₹0 and below ₹99 | ₹30 | ₹25 | ₹9 | ₹64 |
| ₹99 to below ₹199 | ₹30 | ₹0 | ₹9 | ₹39 |
| ₹199 or more | ₹0 | ₹0 | ₹9 | ₹9 |

Only shoppers with items count. Divide fees equally, round down and distribute one extra paisa to each of the first remaining shoppers by stable user ID. A host with no items owes zero. Savings equal solo total minus pooled total. Progress tracks ₹199 and should still show the ₹9 handling charge after free delivery.

### The two-browser demo

Asha starts with ₹169 in groceries. Ravi joins from the board and adds ₹30 noodles. At exactly ₹199 the delivery fee disappears.

| Shopper | Items | Alone | Shared fee | Pooled bill | Saved |
|---|---:|---:|---:|---:|---:|
| Asha | ₹169 | ₹208 | ₹4.50 | ₹173.50 | ₹34.50 |
| Ravi | ₹30 | ₹94 | ₹4.50 | ₹34.50 | ₹59.50 |
| Total | ₹199 | ₹302 | ₹9 | ₹208 | ₹94 |

**State rules**

- **Open.** Host can lock early. The server checks timestamps before every read and write. At the deadline, freeze the bill or cancel an empty cart. Late edits fail even if no browser is connected.
- **Locked.** Allow 15 minutes from the effective lock time. Each shopper confirms only their own exact frozen amount using “Simulate payment”. Derive readiness from all required confirmations, including the host if buying. Repeat confirmation must never double count.
- **Unpaid at expiry.** Cancel the entire simulated order and void mock confirmations. Show why. Never silently increase anyone's bill. If all confirmed in time, preserve readiness even if the host returns later. A future drop-and-requote flow would require a new quote and fresh consent from everyone.
- **Ordered → Ready for pickup.** Only the host can place a fully confirmed order or mark pickup ready. Host cancellation is allowed before placement. Host cannot leave. A guest can leave while open, removing their items.
- **Cancelled and pickup ready** are final. Store timestamps in MongoDB. On delayed access evaluate all elapsed deadlines in order. Do not start a new payment window just because the server restarted.

## 5. Shared technical contract · v1

**Stack.** React, Vite, Tailwind, React Router and Axios with an Express API, MongoDB and Mongoose. Validate inputs with Zod, hash passwords with bcrypt, authenticate using JWT, and rate-limit login. Keep pricing and lifecycle functions independent of HTTP and MongoDB. Use Jest and Supertest for the API and Vitest with React Testing Library for UI.

**Storage.** User holds unique email, password hash and hostel ID. Platform holds fee rules. Product holds name, unit, category and pricePaise. Cart embeds up to 20 participants, each with item lines and confirmation, plus host, hostel, pickup, unique invite code, rules snapshot, deadlines, frozen bills, status and version. Index hostel/status/deadline and participant IDs. Seed Asha and Ravi in Hostel A, one outsider in Hostel B, and products priced at ₹169 and ₹30.

**API.** Prefix all paths with /api. Use Bearer tokens except for health, registration and login. For success return JSON with a data field. Return arrays for lists. Use ISO UTC timestamps. Use the same cart view after cart reads and mutations for participants. Leave returns only the cart ID. Never trust client prices, owner IDs or supplied totals.

| Method and path | Input or result |
|---|---|
| GET /health | Health state |
| POST /auth/register, POST /auth/login, GET /auth/me | Register with name, email, password, hostelCode. Login with email and password. Auth writes return token and user. Me returns user |
| GET /products | Array of id, name, category, unit, pricePaise |
| GET /carts?scope=hostel or scope=mine | Summary array with id, title, pickup, hostName, status, deadline, activeCount, remainingPaise, inviteCode and serverNow |
| POST /carts | title, pickup, durationMinutes. Server derives hostel and host |
| GET /carts/invite/:code, POST /carts/invite/:code/join | Matching hostel only. Preview summary, then idempotent join |
| GET /carts/:id | Participant view below |
| PUT /carts/:id/items/:productId | qty 0–10 and version. Zero removes the line |
| POST /carts/:id/leave, /lock, /confirm, /order, /ready, /cancel | Each suffix follows /carts/:id. Send version. Confirm also sends quoteId |

**Example response for Ravi after locking.** Use the same data in UI fixtures and API assertions. For open carts use null quoteId and paymentDeadline, false canOrder and estimated bill values. Hosts also receive shoppingList with productId, name and qty, plus payments with userId, name, duePaise and confirmed. Other users receive neither host field.

```json
{
  "data": {
    "id": "cart1", "title": "Evening snacks", "pickup": "Hostel A reception",
    "hostName": "Asha", "isHost": false, "inviteCode": "demoA12345",
    "status": "locked", "version": 5, "quoteId": "q1",
    "serverNow": "2026-12-19T12:30:00Z", "deadline": "2026-12-19T12:30:00Z",
    "paymentDeadline": "2026-12-19T12:45:00Z",
    "activeCount": 2, "confirmedCount": 0, "canOrder": false,
    "subtotalPaise": 19900, "feesPaise": 900, "remainingPaise": 0,
    "myItems": [{"productId":"noodles","name":"Noodles","qty":1,"pricePaise":3000}],
    "myBill": {"itemsPaise":3000,"feePaise":450,"duePaise":3450,
               "soloPaise":9400,"savedPaise":5950,"confirmed":false}
  }
}
```

**Consistency.** Use status values open, locked, ordered, ready, cancelled. Ready means pickup. Compare version, allowed status and deadline during atomic writes. Increment version on change. For a stale update return 409 and refresh before retrying. A repeat confirmation of the same quote already recorded is a no-op. Poll every four seconds, discard older versions and resync from serverNow. Back off on failures and show an offline banner.

**Errors.** Use a consistent response such as `{"error":{"code":"CART_LOCKED","message":"This cart is locked.","details":[]}}`. Map validation to 400, expired login to 401, denied access to 403, missing resources to 404 and stale, full or invalid-state conflicts to 409. Show the reason and a recovery action. Never expose error stacks or password hashes.

## 6. Quality and submission checklist

- [ ] Pricing tests cover ₹98.99, ₹99, ₹198.99, ₹199, empty cart, empty host, and ₹9 across seven shoppers (four pay ₹1.29 and three pay ₹1.28). Check every bill reconciles and no one pays more than solo under these fee rules.
- [ ] API tests cover the complete demo, duplicate joins, 21st member, unauthorized hostel invite, forged owner and price, host-only actions, stale quote, double confirmation and unpaid placement.
- [ ] Race two writes with the same version. Verify one conflict, refresh and retry, then check both users' items persist. Race lock against edit. Advance a fake clock across both deadlines and verify cancellation after restart.
- [ ] UI tests cover the fee progress bar, locked controls, failed requests and older polls. Manually test phone width, refresh, guest login via link and two browser profiles with mocks off.
- [ ] Daksh uses Code0 in VS Code for 3–5 real tasks. Suggested tasks include schema review, fee edge cases, a concurrent write test, stale polling and a genuine bug fix. Log prompt, suggestion, accepted or rejected changes, verification, screenshot and commit as each occurs. Credit Claude and Codex separately.
- [ ] Root README covers the problem, demo boundaries, architecture, screenshots, setup, example environment, seed logins, API, tests, limitations, AI use and demo link. Include a short bug log. Verify npm run seed, npm run dev, npm test, npm run lint and npm run build after documented installation.
- [ ] Record a 90-second demo. Show the ₹30 gap, Ravi joining, the ₹59.50 saving, blocked placement while unpaid, then final confirmation and pickup. Verify the public repository, demo permissions and absence of secrets in Git history before sending the link.

**Interview takeaway.** “A cart can cross the free-delivery threshold because of one person's ₹30 item. If that person backs out after everyone confirms, the others would owe more. We freeze the quote and cancel an incomplete order so nobody gets charged a price they never agreed to.”
