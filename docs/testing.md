# Integration checklist

Record browser, commit and actual results for each run.

- [ ] Asha creates a Hostel A cart with ₹169 of items. Ravi joins and adds ₹30 noodles.
- [ ] The ₹199 subtotal unlocks free delivery. The total is ₹208 and Ravi owes ₹34.50.
- [ ] A Hostel B account cannot access the cart by invite or ID.
- [ ] Late edits and stale updates fail without losing a saved change.
- [ ] Unpaid placement fails. Confirmation retries have no extra effect.
- [ ] All confirmed → host places order → ready for pickup.
- [ ] Expiry with an unpaid shopper cancels the mock order after restart.
- [ ] Fresh clone works with mocks off.

## Bug log

| Commit | Reproduction | Expected | Observed | Fix and retest |
|---|---|---|---|---|
