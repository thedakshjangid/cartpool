// Records the two-user walkthrough against the real API (mocks off).
const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:5174';
const OUT = process.env.OUT || '/tmp/cartpool-demo/video';
const SLOW = 1.42;
const wait = (ms) => new Promise((r) => setTimeout(r, ms * SLOW));
const t0 = Date.now();
const log = (m) => console.log(`${((Date.now() - t0) / 1000).toFixed(1)}s ${m}`);

async function caption(page, text) {
  await page.evaluate((t) => {
    let el = document.getElementById('demo-cap');
    if (!el) {
      el = document.createElement('div');
      el.id = 'demo-cap';
      Object.assign(el.style, { position: 'fixed', left: '50%', transform: 'translateX(-50%)', top: '72px', zIndex: 9999,
        background: 'rgba(15,23,42,.92)', color: '#fff', padding: '10px 16px', borderRadius: '12px',
        font: '600 15px system-ui, sans-serif', maxWidth: '92%', textAlign: 'center', pointerEvents: 'none', boxShadow: '0 6px 20px rgba(0,0,0,.25)' });
      document.body.appendChild(el);
    }
    el.textContent = t;
  }, text);
}
async function press(locator, pause = 700) {
  await locator.scrollIntoViewIfNeeded();
  await locator.evaluate((el) => { el.style.outline = '3px solid #f59e0b'; el.style.outlineOffset = '2px'; });
  await wait(pause);
  await locator.click();
  await locator.evaluate((el) => { el.style.outline = ''; }, undefined, { timeout: 150 }).catch(() => {});
}
async function login(page, email, who) {
  await page.goto(BASE + '/login');
  await caption(page, who);
  await page.getByLabel('Email').pressSequentially(email, { delay: 35 });
  await page.getByLabel('Password').pressSequentially('CartPoolDemo1!', { delay: 35 });
  await press(page.getByRole('button', { name: 'Log in' }), 400);
  await page.getByText('Open in your hostel').waitFor();
}

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined});
  const [aCtx, rCtx] = await Promise.all([
    browser.newContext({ viewport: { width: 1280, height: 800 }, recordVideo: { dir: OUT + '/asha', size: { width: 1280, height: 800 } } }),
    browser.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, recordVideo: { dir: OUT + '/ravi', size: { width: 390, height: 800 } } }),
  ]);
  const [asha, ravi] = await Promise.all([aCtx.newPage(), rCtx.newPage()]);
  asha.on('dialog', (d) => d.accept());
  await Promise.all([asha.goto(BASE + '/login'), ravi.goto(BASE + '/login')]);
  await caption(asha, 'CartPool · two residents of Hostel A · real API, mocks off');
  await caption(ravi, 'Ravi on his phone');
  await wait(2500);

  log('asha login');
  await login(asha, 'asha@example.test', 'Asha (host, laptop) logs in');
  await caption(asha, 'Asha wants ₹169 of groceries but delivery fees would add ₹39');
  await wait(2500);
  await press(asha.getByRole('link', { name: 'Start a cart' }));
  await caption(asha, 'She starts a 15-minute cart with a shared pickup point');
  await asha.getByLabel('Title').pressSequentially('Evening snacks', { delay: 40 });
  await asha.getByLabel('Pickup point').pressSequentially('Hostel A reception', { delay: 40 });
  await press(asha.getByRole('button', { name: /Create cart/ }));
  await asha.getByRole('heading', { name: 'Evening snacks' }).waitFor();
  await caption(asha, 'The cart is open with an invite link and a server-timed countdown');
  await wait(2500);
  await press(asha.getByRole('button', { name: 'Add one Grocery pack' }));
  await asha.getByText(/more for free delivery/).waitFor();
  await caption(asha, '₹169 in the cart: ₹30 short of free delivery. Alone she would pay ₹208');
  await wait(3500);

  log('ravi login');
  await login(ravi, 'ravi@example.test', 'Ravi logs in on his phone');
  await caption(ravi, 'The hostel board shows Asha’s cart is ₹30 from free delivery');
  await wait(3500);
  await press(ravi.getByRole('button', { name: 'Join Evening snacks' }));
  await ravi.getByRole('heading', { name: 'Add your items' }).waitFor();
  await caption(ravi, 'He joins from the board, no link needed');
  await wait(2000);
  const noodles = ravi.getByRole('button', { name: 'Add one Noodles' });
  await caption(ravi, 'Ravi adds ₹30 noodles');
  await press(noodles, 1000);
  await ravi.getByText(/Free delivery unlocked/).waitFor();
  await caption(ravi, 'Exactly ₹199: delivery is free. Ravi pays ₹34.50 instead of ₹94');
  await ravi.locator('text=Your bill').scrollIntoViewIfNeeded();
  await wait(4500);

  log('asha sees update');
  await asha.getByText(/Free delivery unlocked/).waitFor({ timeout: 8000 });
  await caption(asha, 'Asha’s screen updates on its own: her share drops to ₹173.50');
  await asha.getByText('Host tools').scrollIntoViewIfNeeded();
  await wait(4000);
  await asha.evaluate(() => window.scrollTo(0, 0));
  await caption(asha, 'Asha locks the cart. Everyone’s amount is now a frozen quote');
  await press(asha.getByRole('button', { name: 'Lock cart and collect payments' }), 1200);
  await asha.getByText('The quote is locked').waitFor();
  await caption(asha, 'Placing the order is blocked until every shopper confirms (0/2)');
  await wait(4000);

  log('payments');
  await ravi.getByRole('button', { name: 'Simulate payment of ₹34.50' }).waitFor({ timeout: 8000 });
  await caption(ravi, 'Ravi confirms his exact share (simulated, no money moves)');
  await caption(asha, 'Both confirm at the same moment: neither click is lost');
  await Promise.all([
    press(ravi.getByRole('button', { name: 'Simulate payment of ₹34.50' }), 1200),
    press(asha.getByRole('button', { name: 'Simulate payment of ₹173.50' }), 1200),
  ]);
  await asha.getByText('Everyone has confirmed').waitFor({ timeout: 8000 });
  await caption(asha, 'All payments confirmed (2/2). Now the host can place the order');
  await caption(ravi, 'Ravi sees 2/2 confirmed and waits for Asha');
  await wait(3500);
  await press(asha.getByRole('button', { name: 'Place order', exact: true }), 1000);
  await asha.getByRole('button', { name: 'Mark ready for pickup' }).waitFor();
  await caption(asha, 'Order placed with the fictional QuickMart');
  await wait(3000);
  await press(asha.getByRole('button', { name: 'Mark ready for pickup' }), 1000);
  await asha.getByText('Collect your items at Hostel A reception.').waitFor();
  await caption(asha, 'Ready for pickup at Hostel A reception');
  await ravi.getByText('Collect your items at Hostel A reception.').waitFor({ timeout: 8000 });
  await ravi.evaluate(() => window.scrollTo(0, 0));
  await caption(ravi, 'Ravi is told where to collect. Saved ₹59.50');
  log('done');
  await wait(2500);
  await ravi.goto(BASE + '/savings');
  await ravi.getByText('Ravi, you have saved').waitFor();
  await caption(asha, 'Ravi can revisit his savings and order history');
  await wait(4200);
  await Promise.all([aCtx.close(), rCtx.close()]);
  await browser.close();
  console.log('asha video', await asha.video().path());
  console.log('ravi video', await ravi.video().path());
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
