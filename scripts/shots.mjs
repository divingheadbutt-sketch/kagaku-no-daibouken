// Screenshots for visual review: node scripts/shots.mjs [baseUrl]
// Run `npx vite preview --port 4173` (after a build) or `npx vite --port 4173` first.
import { chromium, devices } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:4173/';
const out = 'screenshots';
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const views = [
  { name: 'ipad-landscape', ctx: { ...devices['iPad (gen 7) landscape'] } },
  { name: 'ipad-air-landscape', ctx: { viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } },
  { name: 'pc', ctx: { viewport: { width: 1440, height: 900 } } },
];

for (const v of views) {
  const page = await (await browser.newContext(v.ctx)).newPage();
  await page.goto(base);
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: `${out}/${v.name}-table.png` });

  await page.getByRole('radio', { name: /金属/ }).click();
  await page.screenshot({ path: `${out}/${v.name}-metal.png` });
  await page.getByRole('radio', { name: /なかま/ }).click();

  await page.getByRole('button', { name: '11 ナトリウム' }).click();
  await page.getByRole('button', { name: /なぜ/ }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}/${v.name}-sodium.png` });

  for (const z of [8, 11, 20, 10]) {
    await page.goto(`${base}#/atom/${z}`);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${out}/${v.name}-atom-${z}.png` });
  }
}
await browser.close();
console.log('done');
