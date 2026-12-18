# Integration checklist

**18 December 2026 — Codex integration verification.** API commit `7e871c2` and UI commit `a519d77` (later merged in PR #3 and #2). Tests ran in a combined workspace with installed locked dependencies. The browser test used Chromium with three separate contexts, a real Express/MongoDB backend, and mocks off.

- [x] Asha creates a Hostel A cart with ₹169 of items. Ravi joins and adds ₹30 noodles.
- [x] The ₹199 subtotal unlocks free delivery. Total ₹208, Ravi owes ₹34.50 and saves ₹59.50.
- [x] A Hostel B account cannot access the cart by invite or ID (browser and API).
- [x] Late edits and stale host updates fail without losing saved changes (API tests).
- [x] Unpaid placement fails. Confirmation retries have no extra effect (API/UI).
- [x] Both confirmations on the same frozen quote with the same original version succeed (both HTTP 200).
- [x] All-confirmed detail badge and notice agree for host and guest; host placement is enabled.
- [x] All confirmed → host places order → ready for pickup (browser).
- [x] Expiry with an unpaid shopper cancels the mock order after restart (API tests).
- [x] Fixtures valid; 6 pricing, 14 API and 34 UI tests passed; both lint commands and production build passed.
- [x] New root demo command built the client, started MongoDB, served the site, passed health/login/product checks, and refused a duplicate launch on port 5174 in the Linux workspace.
- [ ] Verify the updated launcher from a fresh Windows clone on Daksh's laptop.
- [x] Captured the 97-second storefront walkthrough and 12 screenshots. Code0 session notes are in docs/code0-log.md. Supporting screenshots remain private.

## Storefront release

The storefront adds search, categories, a mobile bill bar and a personal savings dashboard. The release suite has 6 pricing tests, 17 API tests and 44 UI tests. MongoDB 7.0.24 was selected for Linux compatibility. The dashboard uses frozen personal bills from ready carts and excludes empty baskets. The video predates a minor spacing change to the start-cart tile.

## Bug log

| Reproduction | Expected | Observed | Fix and retest |
|---|---|---|---|
| Confirm final shopper's payment | All UI messages say fully confirmed; host can place order | Guest confirmation notice said “Waiting for others” and detail badge said “Awaiting payments” | Code0 identified divergent conditions; Codex independently implemented count-derived readiness in `a519d77`. Two regression tests initially failed; after fix 34/34 UI tests and real-browser walkthrough passed. |
| Two shoppers confirm same frozen quote simultaneously | Each can confirm once, without stale-version conflict | Original contract required re-click after simultaneous confirmation | API accepts matching quoteId with optional version; mock aligned in `a519d77`. Verified both HTTP 200 on original version 4. |
