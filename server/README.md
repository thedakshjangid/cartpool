# CartPool API

Use Node 24 and a dedicated local MongoDB development database. From server/ run npm ci, copy .env.example to .env, and set JWT_SECRET to a private random value. Generate one locally with the following command.

    node -p "require('node:crypto').randomBytes(32).toString('hex')"

Start MongoDB, run npm run seed and npm run dev. Open http://localhost:5000/api/health. Use the Vite proxy described in section 5 of the [contract](../CartPool-Master-Plan.md). The seed upserts the demo catalogue and creates missing demo accounts. Keep this local and use fictional data.

Demo password for all three accounts is CartPoolDemo1! (public demo only).

| Account | Hostel |
| --- | --- |
| asha@example.test | A |
| ravi@example.test | A |
| sana@example.test | B |

Use grocery-pack and noodles for the two-person demo. Get actual IDs and tokens from the API. The example IDs in docs are placeholders. Client edits send an absolute quantity. The API retries concurrent updates internally with a version guard. Refresh after 409. Never assume confirmation from the request alone.

Run npm run lint and npm test from server/. Jest runs pricing checks. Node's test runner runs Supertest against temporary MongoDB to avoid a Jest VM and MongoDB driver handshake incompatibility. The first test run downloads a MongoDB binary. No local .env is needed for tests. The database is discarded when the tests finish.

The hostel codes are self-selected. Payments, fulfilment and products are simulated. Server state advances on access. This build targets a small local demonstration.

## Cancellation reasons

Cancelled cart views, list summaries and invite previews may include `cancelReason`. The server records it when the cart closes. Leave the field absent for other states or older records without a known cause.

| Value | Suggested display |
| --- | --- |
| `host` | The host cancelled this cart. |
| `empty` | The timer ended with no items in the cart. |
| `unpaid` | The payment window closed before everyone confirmed. |

For an unknown cause, show “This cart was cancelled.” Cancellation voids all mock confirmations. No money moves.

## Concurrent mock confirmations

POST /api/carts/:id/confirm requires quoteId. Existing clients can still send version, but the server checks the frozen quote and deadline instead of rejecting a payment when another shopper confirms. The atomic write adds the authenticated shopper once and increments the version once. A duplicate returns the latest state. Leave, lock, order, ready and cancel still require the current version.

## Instamart preview (off by default, simulated)

QuickMart, the seeded catalogue, stays the default provider. An Instamart provider is included as a read-only preview. It runs only against an **offline stub**, because CartPool has no approved Swiggy Builders Club access. Every product, price and stock level in the stub is made up, and every response carries `simulated: true` and `source: "instamart-stub"`. No Swiggy logos or branding are used.

Try it without a database:

    npm run instamart:demo

Enable the routes in the API by adding `INSTAMART_ENABLED=true` to `server/.env` and restarting. `INSTAMART_TRANSPORT` accepts only `stub`. Any other value stops the server from starting until a real transport exists.

| Route (login required) | Purpose |
| --- | --- |
| `GET /api/providers` | Default provider and whether Instamart is enabled |
| `GET /api/instamart/addresses` | Stub addresses for the shopper's own hostel |
| `GET /api/instamart/search?addressId=&q=` | Address-scoped search with packs, prices in paise, stock and per-pack `maxQty` |
| `POST /api/instamart/quotes` | Freeze a quote for `{ addressId, lines: [{ productId, name, packId, qty }] }`. Prices are re-read from the provider. `issues` lists `STOCK_LIMIT` or `OUT_OF_STOCK`. |
| `POST /api/instamart/quotes/:quoteId/check` | Re-quote and compare. `200` when unchanged. `409 QUOTE_CHANGED` with the new quote and `details` when any line, fee or stock limit changed, and the old quote is discarded so the shopper must confirm again. `410 QUOTE_EXPIRED` after 15 minutes. |

Fees are CartPool's own estimate (`feesSource: "cartpool-estimate"`), because Instamart's real fees are only known from a live cart.

Out of scope: cart writes, checkout, orders and payments. The stub refuses those tool names, and the adapter never calls them. CartPool also makes no assumption that Instamart supports split payment.

### Moving to the real service

Swiggy offers Instamart through the Builders Club as an MCP server (`mcp.swiggy.com/im`, staging at `mcp-staging.swiggy.com/im`). Access is invite-based: apply at https://mcp.swiggy.com/builders/access with a demo video. Sign-in is OAuth 2.1 with PKCE, done by each end user with their own Swiggy phone number and OTP. There is no shared API key. A live transport would keep those user tokens on the server only, implement the same `callTool` interface as the stub, and handle 401 and 429 with `Retry-After`. Scraping and bulk catalogue export are not allowed. The adapter calls `search_products` only for what a shopper searches.
