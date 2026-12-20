# Code0 development log

Record genuine sessions only. Do not attribute Claude or Codex changes to Code0.

## 18 December 2026 — Payment status diagnosis and proposed fix

**Environment:** Daksh's Windows VS Code, CodeZero extension, GitHub Copilot CLI signed in. The issue was observed in the two-browser integrated demo.

**Prompt:**

> I found a UI bug in my CartPool application during manual testing. When all participants have confirmed their payments, the top banner correctly displays "Everyone has confirmed", but the payment card still displays "Waiting for others" and the status badge says "Awaiting payments". Please inspect the frontend source code, identify the root cause, suggest a fix and recommend regression tests. Do not modify any files yet.

**Actual suggestion:** Code0 reported that the banner, payment card and status badge use different conditions in CartPage.jsx, ui.jsx and cartStatus.js. It proposed deriving readiness from locked status and all active users confirmed, preserving the backend lifecycle, and testing partial, complete and non-host views.

**Decision:** Retain locked status. Use counts for display because canOrder is host-only. Keep the global locked label for summaries without confirmation counts. Daksh approved a Code0 implementation plan in the extension on a separate local Code0 branch.

**Verification:** Code0 showed task completion but a truncated test result was visible; the exact diff and test outcome were not established. That local branch has not been verified or pushed to GitHub. Codex then took over independently: reproduced the bug with two failing regression tests, implemented the fix and passed 34/34 UI tests plus a real-browser walkthrough with mocks off. Codex commit: [de8baec](https://github.com/thedakshjangid/cartpool/commit/de8baecf81d8bd410f470ff227643f308f9c6b86). Do not treat that commit as Code0-authored.

**Evidence:** Daksh shared VS Code screenshots of Code0's chat, approved plan and task outcome. Original local transcript/screenshot export still needs to be attached to the assessment evidence.

## 18 December 2026 — Fee splitting and rounding review

**Prompt summary** — Inspect server/src/pricing.js and its tests for ₹9 split seven ways, exactly ₹199, empty baskets and leftover paise. Recommend regression tests without editing files.

**Code0 findings** — Code0 read the committed files on GitHub because the local branch lacked the server. Four shoppers owe ₹1.29 in fees and three owe ₹1.28. The first four sorted active IDs get the extra paise. Empty baskets pay no fees. At ₹199 only the ₹9 handling fee remains. The existing loop checks 200 deterministic inputs.

**Decision** — Keep the pricing algorithm. Accept the suggestions to check full bills, empty carts, shuffled input and different remainders.

**Verification** — Codex matched the pricing source and tests to PR #7 at f4754cc, reran all six Jest pricing tests and independently checked seven additional cases with Node assertions. All passed. These covered the complete empty-host bill, two empty members, the full ₹169 + ₹30 quote including zero remaining, and reordered groups of 6, 7, 8 and 11 shoppers with ₹40 each. The extra checks were run separately and do not increase the committed test count.

**Evidence** — The project owner supplied a VS Code screenshot of the Code0 review privately. No production code changed.

## 18 December 2026 — Concurrent confirmations and the payment deadline

**Prompt summary** — Review simultaneous confirmations, duplicate clicks, and expiry during confirmation on GitHub main. Inspect the implementation and coverage, and suggest tests without editing files.

**Code0 review** — The atomic update matches the locked cart, quote, member, payment window and absence of an earlier confirmation. Adding the shopper to a set prevents duplicates. The optional version allows independent shoppers to confirm the same quote concurrently. Code0 identified a gap between checking the application clock and completing the database write. It recommended controlling the order of expiry, confirmation and host placement in tests.

**Decision** — Document the existing cutoff for the simulated checkout. A new confirmation must pass the application clock check before the deadline. A write can finish later if expiry has not already cancelled the cart. A strict commit-time cutoff would require further work before real checkout.

**Independent verification** — Codex ran the PR's 15 API tests and three additional local checks using a controlled clock and a pause before executing the final MongoDB confirmation query. All 18 passed with MongoDB 7.0.24 and the workspace test runner (mongodb-memory-server-core 10.4.3). A second run used a clean server npm ci with the PR lockfile and mongodb-memory-server-core 12.1.0. The default MongoDB 8.3.16 binary aborted in tcmalloc CPU detection in this Linux workspace before tests could run. With MONGOMS_VERSION=7.0.24, all 18 checks passed again. The override was local to the test process.

- Expiry won first. The late write failed with PAYMENT_EXPIRED and the saved cart was cancelled with no confirmations.
- The final confirmation passed the time check one millisecond before the deadline. The query ran one millisecond after the deadline before any expiry write. Both confirmations persisted and the host could order.
- Placement before the final confirmation failed with UNSETTLED_PARTICIPANTS. After confirmation and refresh, placement succeeded.

**Outcome and evidence** — Code0 reviewed the code. Codex performed the additional checks outside the committed suite. No production code changed. The project owner supplied the VS Code review screenshot privately.
