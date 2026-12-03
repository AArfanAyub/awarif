// One-off screenshot capture against the production build served by `vite preview`.
// Uses a syntactically valid but non-functional dummy Apps Script URL so the
// owner setup notice is hidden. No real endpoint is contacted: the dummy URL
// fails fast and orders queue locally in the browser only.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const PORT = 4173;
const BASE = `http://localhost:${PORT}`;

mkdirSync('docs/screenshots', { recursive: true });

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
  shell: true,
  env: {
    ...process.env,
    VITE_SHEETS_WEBAPP_URL: 'https://script.google.com/macros/s/DUMMY/exec',
    VITE_BASE_PATH: '/'
  },
  stdio: 'ignore'
});

await new Promise((resolve, reject) => {
  const started = Date.now();
  const tryFetch = async () => {
    while (Date.now() - started < 30000) {
      try {
        const res = await fetch(BASE);
        if (res.ok) { resolve(); return; }
      } catch {
        // not up yet
      }
      await new Promise((r) => setTimeout(r, 500));
    }
    reject(new Error('preview server did not start'));
  };
  void tryFetch();
});

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

// 1. Home
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.screenshot({ path: 'docs/screenshots/home.png', fullPage: true });

// 2. Checkout with a filled form
await page.evaluate(() => {
  // add one oil and one inhaler to the cart directly for a deterministic state
  const key = 'awarif.cart.v1';
  window.localStorage.setItem(
    key,
    JSON.stringify([
      { slug: 'aura-kasturi-raudah', quantity: 2 },
      { slug: 'aromastick-bidara-fresh', quantity: 1 }
    ])
  );
});
await page.goto(`${BASE}/checkout`, { waitUntil: 'networkidle' }).catch(() => {});
// SPA may not route /checkout; go home and use the cart drawer instead
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.click('header button[aria-label^="Open cart"]');
await page.click('aside >> text=Checkout');
await page.waitForSelector('#name');
await page.fill('#name', 'Aisyah Rahman');
await page.fill('#phone', '012-345 6789');
await page.fill('#email', 'aisyah.rahman@gmail.com');
await page.selectOption('#region', 'west');
await page.fill('#address', '14 Jalan Mawar 3, Taman Seroja, 43000 Kajang, Selangor');
await page.check('input[type=checkbox]');
await page.screenshot({ path: 'docs/screenshots/checkout.png', fullPage: true });

// 3. Receipt/success: place the order (dummy endpoint fails -> queued, order still confirmed)
await page.click('text=Confirm order');
await page.waitForSelector('text=Keep this reference.', { timeout: 30000 });
await page.waitForTimeout(500);
await page.screenshot({ path: 'docs/screenshots/receipt.png', fullPage: true });

await browser.close();
server.kill();
console.log('screenshots captured');
process.exit(0);
