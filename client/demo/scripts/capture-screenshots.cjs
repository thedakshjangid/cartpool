const { chromium, devices } = require('playwright');
const BASE = 'http://127.0.0.1:5174', OUT = process.env.OUT || '/tmp/cartpool-demo/shots';
const snap = (p, n) => p.screenshot({ path: `${OUT}/${n}.png` });
async function login(page, email) {
  await page.goto(BASE + '/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('CartPoolDemo1!');
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.getByText('Open in your hostel').waitFor();
}
(async () => {
  const b = await chromium.launch({executablePath: process.env.CHROME || undefined});
  const desk = () => b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const phone = () => b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1.5 });
  const asha = await (await desk()).newPage();
  const ravi = await (await phone()).newPage();
  const sana = await (await phone()).newPage();

  await asha.goto(BASE + '/login');
  await asha.getByLabel('Email').fill('asha@example.test');
  await snap(asha, 'desktop-01-login');
  await login(asha, 'asha@example.test');
  await asha.getByRole('link', { name: 'Start a cart' }).click();
  await asha.getByLabel('Title').fill('Evening snacks');
  await asha.getByLabel('Pickup point').fill('Hostel A reception');
  await snap(asha, 'desktop-02-start-cart');
  await asha.getByRole('button', { name: /Create cart/ }).click();
  await asha.getByRole('button', { name: 'Add one Grocery pack' }).click();
  await asha.getByText(/more for free delivery/).waitFor();
  await asha.waitForTimeout(500);
  await snap(asha, 'desktop-03-host-cart-30-short');

  await login(ravi, 'ravi@example.test');
  await snap(ravi, 'mobile-01-hostel-board');
  await ravi.getByRole('button', { name: 'Join Evening snacks' }).click();
  await ravi.getByRole('button', { name: 'Add one Noodles' }).click();
  await ravi.getByText(/Free delivery unlocked/).waitFor();
  await ravi.waitForTimeout(400);
  await snap(ravi, 'mobile-02-adding-noodles');
  await ravi.getByRole('heading', { name: 'Your bill' }).evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await ravi.evaluate(() => window.scrollBy(0, -80));
  await ravi.waitForTimeout(300);
  await snap(ravi, 'mobile-03-bill-34-50');

  await asha.getByText(/Free delivery unlocked/).waitFor({ timeout: 8000 });
  await asha.getByRole('button', { name: 'Lock cart and collect payments' }).click();
  await asha.getByText('The quote is locked').waitFor();
  await asha.waitForTimeout(400);
  await snap(asha, 'desktop-04-locked-order-blocked');

  await ravi.reload();
  await ravi.getByRole('button', { name: 'Simulate payment of ₹34.50' }).click();
  await ravi.getByText(/You confirmed/).waitFor();
  await asha.getByRole('button', { name: 'Simulate payment of ₹173.50' }).click();
  await asha.getByText('Everyone has confirmed').waitFor({ timeout: 8000 });
  await asha.waitForTimeout(400);
  await snap(asha, 'desktop-05-all-confirmed');
  await asha.getByRole('button', { name: 'Place order', exact: true }).click();
  await asha.getByRole('button', { name: 'Mark ready for pickup' }).click();
  await asha.getByText('Collect your items at Hostel A reception.').waitFor();
  await ravi.getByText('Collect your items at Hostel A reception.').waitFor({ timeout: 8000 });
  await ravi.evaluate(() => window.scrollTo(0, 0));
  await ravi.waitForTimeout(300);
  await snap(ravi, 'mobile-04-ready-for-pickup');
  await asha.goto(BASE + '/');
  await asha.getByText('Finished').waitFor();
  await asha.waitForTimeout(400);
  await snap(asha, 'desktop-06-board-finished');

  const code = await asha.evaluate(async () => {
    const r = await fetch('/api/carts?scope=mine', { headers: { Authorization: 'Bearer ' + localStorage.getItem('cartpool.token') } });
    return (await r.json()).data[0].inviteCode;
  });
  await sana.goto(`${BASE}/join/${code}`);
  await sana.getByLabel('Email').fill('sana@example.test');
  await sana.getByLabel('Password').fill('CartPoolDemo1!');
  await sana.getByRole('button', { name: 'Log in' }).click();
  await sana.getByText('This cart belongs to another hostel.').waitFor();
  await snap(sana, 'mobile-05-other-hostel-blocked');
  await ravi.goto(BASE + '/savings');
  await ravi.getByText('Ravi, you have saved').waitFor();
  await ravi.waitForTimeout(1300);
  await snap(ravi, 'mobile-06-savings');
  await b.close();
  console.log('shots done');
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
