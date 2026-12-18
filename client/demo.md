# CartPool demo

A 100-second walkthrough with two people in the same hostel, plus screenshots for desktop and phone. Everything was recorded against the real Express + MongoDB API with **mocks off**.

| | |
|---|---|
| Client | `feature/ui` @ `a519d77` (this branch only adds files under `client/demo/` and this page) |
| API | `feature/api` @ `7e871c2` |
| Database | MongoDB 8, fresh `npm run seed` (demo accounts and catalogue only) |
| Recorded | 18 Dec 2026, headless Chromium through Playwright, Vite proxy to `localhost:5000` |

Nothing in the app was changed for the recording. The dark caption boxes and the orange outline on buttons are added by the recording script at runtime; the app does not render them.

## Video

[![CartPool two-user walkthrough](demo/cartpool-demo-poster.jpg)](demo/cartpool-demo.mp4)

**[Watch cartpool-demo.mp4](demo/cartpool-demo.mp4)** (1 min 40 s, 1690×864, H.264, 1.9 MB). Asha is on a laptop on the left, Ravi on a phone on the right. Both screens were recorded at the same time.

| Time | What happens | What it proves |
|---|---|---|
| 0:00 | Asha logs in and starts "Evening snacks", 15 minutes, pickup at Hostel A reception | Cart creation, invite link, countdown from server time |
| 0:21 | She adds a ₹169 grocery pack. The bar shows ₹30 to free delivery; alone she would pay ₹208 | Server-calculated fees and remaining amount |
| 0:28 | Ravi logs in on his phone. The hostel board shows Asha's cart is ₹30 short | Board summary without other people's items |
| 0:40 | Ravi joins from the board and adds ₹30 noodles. Subtotal hits exactly ₹199 | Joining without a link; delivery fee drops to zero |
| 0:45 | Ravi's bill: ₹30 + ₹4.50 fee share = ₹34.50, against ₹94 alone, saving ₹59.50 | Equal fee split and solo comparison |
| 0:54 | Asha's screen updates on its own to ₹173.50 (saving ₹34.50) | 4-second polling, no refresh |
| 1:00 | Asha locks the cart. "Place order (0/2 paid)" is disabled | Frozen quote; placement blocked while unpaid |
| 1:10 | Both press "Simulate payment" at the same moment; both succeed first time | Quote-bound confirmation from API 7e871c2 |
| 1:14 | "All payments confirmed (2/2)". Asha places the order, then marks it ready | Host-only actions in order |
| 1:32 | Ravi's phone shows "Ready for pickup at Hostel A reception" | Final state reaches every member |

The numbers match the two-browser table in section 4 of the master plan: ₹199 items, ₹9 fees, ₹208 total, Ravi ₹34.50 and Asha ₹173.50.

## Screenshots

Desktop shots are 1440×900 at 2× scale. Phone shots use Playwright's iPhone 13 profile (390×844 at 3×). Same run as above but a separate fresh cart.

| Desktop | |
|---|---|
| ![Login](demo/screenshots/desktop-01-login.png) Login | ![Start a cart](demo/screenshots/desktop-02-start-cart.png) Start a cart |
| ![Host cart ₹30 short](demo/screenshots/desktop-03-host-cart-30-short.png) Asha's cart, ₹30 short of free delivery | ![Locked, order blocked](demo/screenshots/desktop-04-locked-order-blocked.png) Quote locked, placement blocked at 0/2 |
| ![All confirmed](demo/screenshots/desktop-05-all-confirmed.png) Both confirmed, host can place the order | ![Board with finished cart](demo/screenshots/desktop-06-board-finished.png) Board after pickup |

| Phone | | |
|---|---|---|
| ![Hostel board](demo/screenshots/mobile-01-hostel-board.png) Hostel board | ![Adding noodles](demo/screenshots/mobile-02-adding-noodles.png) Adding noodles | ![Bill ₹34.50](demo/screenshots/mobile-03-bill-34-50.png) Ravi's bill |
| ![Ready for pickup](demo/screenshots/mobile-04-ready-for-pickup.png) Ready for pickup | ![Other hostel blocked](demo/screenshots/mobile-05-other-hostel-blocked.png) Sana (Hostel B) opens the invite link: blocked | |

## Reproduce

1. Start MongoDB, then in `server/`: `npm ci`, set `.env` from `.env.example`, `npm run seed`, `npm run dev`.
2. In `client/`: `npm ci`, `npm run dev` (mocks stay off).
3. Clear old carts if you want a clean board, for example `db.carts.deleteMany({})` in `mongosh cartpool`.
4. Run the scripts with Playwright available (`npm i -D playwright` in a scratch folder, or a global install):
   - `node client/demo/scripts/record-walkthrough.cjs` writes one `.webm` per person under `$OUT` (default `/tmp/cartpool-demo/video`).
   - `node client/demo/scripts/capture-screenshots.cjs` writes the PNGs under `$OUT` (default `/tmp/cartpool-demo/shots`).
   - Both scripts clear the `carts` collection first through `docker exec mongo mongosh`, so they expect MongoDB in a container named `mongo`. Remove that line if your MongoDB runs differently.
5. The side-by-side video was joined with ffmpeg:

   ```bash
   ffmpeg -i asha.webm -i ravi.webm -filter_complex "[0:v]pad=1300:800:0:0:color=0x0f172a[a];[a][1:v]hstack=inputs=2,pad=1690:864:0:64:color=0x0f172a,format=yuv420p" -c:v libx264 -crf 26 -movflags +faststart -shortest cartpool-demo.mp4
   ```

   The committed video also draws the "Asha · host · laptop" and "Ravi · phone" labels with `drawtext`.

## Demo accounts

Public demo values from `server/README.md`: asha@example.test and ravi@example.test (Hostel A), sana@example.test (Hostel B), password `CartPoolDemo1!`. Catalogue, prices, payments and the QuickMart shop are fictional. No money moves.
