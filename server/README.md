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
