# CartPool storefront walkthrough

[![Asha and Ravi sharing an order](demo/cartpool-demo-poster.jpg)](demo/cartpool-demo.mp4)

**[Watch the 97-second demo](demo/cartpool-demo.mp4)** · H.264 · 1690 × 864 · silent with captions. Download the raw video if GitHub shows a file preview.

Asha uses the desktop view on the left. Ravi uses a phone-sized browser on the right. Both sessions use the Express API and MongoDB 7.0.24 with frontend mocks off. QuickMart, payments and delivery are simulated. Captions and click outlines are recording aids. Playback is slowed for readability.

| Approximate time | What to watch |
|---|---|
| 0:00 | Asha signs in and starts a hostel cart. |
| 0:18 | A ₹169 grocery pack leaves ₹30 to unlock free delivery. |
| 0:29 | Ravi signs in, joins from the hostel board and adds noodles. |
| 0:44 | Ravi's ₹34.50 bill shows a ₹59.50 saving. Asha's bill updates to ₹173.50. |
| 0:59 | Asha locks the cart. Both shares must be confirmed before placement. |
| 1:09 | Both shoppers confirm their simulated payments. |
| 1:18 | Asha places the order and marks pickup ready. |
| 1:29 | Ravi checks his personal savings after pickup. |

## Screenshots

Captured in a separate demo session with a 1440 × 900 desktop viewport and a 390 × 844 mobile viewport.

| Desktop | |
|---|---|
| ![Login](demo/screenshots/desktop-01-login.png) Login | ![Start a cart](demo/screenshots/desktop-02-start-cart.png) Start a cart |
| ![Host cart ₹30 short](demo/screenshots/desktop-03-host-cart-30-short.png) Asha's cart, ₹30 short of free delivery | ![Locked, order blocked](demo/screenshots/desktop-04-locked-order-blocked.png) Quote locked, placement blocked at 0/2 |
| ![All confirmed](demo/screenshots/desktop-05-all-confirmed.png) Both confirmed, host can place the order | ![Board with finished cart](demo/screenshots/desktop-06-board-finished.png) Board after pickup |

| Phone | | |
|---|---|---|
| ![Hostel board](demo/screenshots/mobile-01-hostel-board.png) Hostel board | ![Adding noodles](demo/screenshots/mobile-02-adding-noodles.png) Adding noodles | ![Bill ₹34.50](demo/screenshots/mobile-03-bill-34-50.png) Ravi's bill |
| ![Ready for pickup](demo/screenshots/mobile-04-ready-for-pickup.png) Ready for pickup | ![Other hostel blocked](demo/screenshots/mobile-05-other-hostel-blocked.png) Sana (Hostel B) opens the invite link: blocked | ![Ravi’s savings](demo/screenshots/mobile-06-savings.png) Savings |

## Reproduce

Run `npm run setup` and `npm run demo` from the repository root in a disposable demo environment. The scripts target http://127.0.0.1:5174 and create sample carts. Use a fresh demo database for each run. No existing data is cleared.

With Playwright and Chromium installed and available to Node, run `node client/demo/scripts/record-walkthrough.cjs` or `node client/demo/scripts/capture-screenshots.cjs`. Set OUT to a new output directory and optionally CHROME to a Chromium executable. The video script records two WebM streams. The published version combines them side by side with FFmpeg, adds role labels and uses 1.2× presentation timestamps at 15 fps.

## Demo accounts

Public demo values from `server/README.md`: asha@example.test and ravi@example.test (Hostel A), sana@example.test (Hostel B), password `CartPoolDemo1!`. Catalogue, prices, payments and the QuickMart shop are fictional. No money moves.
