// Walks one quest the way a child would (read hints, build in the lab, see the toast and the badge),
// then reloads to check progress survives:  node scripts/quest-shots.mjs [baseUrl]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:4173/';
const out = 'screenshots';
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, hasTouch: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

// start with methane and ammonia found and a 3D view seen, so building water finishes the builder badge
await page.goto(`${base}#/quest`);
await page.evaluate(() =>
  localStorage.setItem(
    'kagaku-no-daibouken',
    JSON.stringify({
      version: 1,
      discovered: { methane: 't', ammonia: 't' },
      customs: [],
      seen: { elements: [], atoms: [], refusals: [], actions: ['view-3d'] },
      quests: { 'make-methane': 't', 'make-ammonia': 't', 'spin-3d': 't' },
      hints: {},
      settings: { sound: true },
    }),
  ),
);
await page.reload();
await page.waitForLoadState('networkidle');
await page.screenshot({ path: `${out}/quest-1-board.png` });

await page.locator('.quest-row[href="#/quest/make-water"]').click();
await page.locator('.quest-actions .why').tap();
await page.locator('.quest-actions .why').tap();
await page.screenshot({ path: `${out}/quest-2-hints.png` });

await page.getByRole('link', { name: 'やってみる' }).tap();
await page.waitForTimeout(200);
const atoms = page.locator('.lab-screen .atom');
const centre = async (loc) => {
  const b = await loc.boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
const dragOnto = async (from, to) => {
  const a = await centre(from);
  const b = await centre(to);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) await page.mouse.move(a.x + ((b.x - a.x) * i) / 12, a.y + ((b.y - a.y) * i) / 12);
  await page.mouse.up();
};
await page.getByRole('button', { name: '酸素をおく' }).tap();
await page.getByRole('button', { name: '水素をおく' }).tap();
await page.getByRole('button', { name: '水素をおく' }).tap();
await dragOnto(atoms.nth(1), atoms.nth(0));
await dragOnto(atoms.nth(2), atoms.nth(0));
await page.waitForTimeout(400);
console.log('toast:', await page.locator('.toast').innerText().catch(() => '(none)'));
await page.screenshot({ path: `${out}/quest-3-toast.png` });

await page.locator('.toast').tap();
await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/quest-4-done.png` });

await page.reload();
await page.waitForLoadState('networkidle');
const saved = JSON.parse(await page.evaluate(() => localStorage.getItem('kagaku-no-daibouken')));
console.log('after reload: quests', Object.keys(saved.quests), 'hints', saved.hints);
console.log('done rows:', await page.locator('.quest-row[data-done="true"]').count(), 'earned badges:', await page.locator('.badge-slot[data-earned="true"]').count());

// a chain can close into a ring (needed for the benzene quest)
await page.goto(`${base}#/lab`);
await page.getByRole('button', { name: 'ぜんぶけす' }).tap().catch(() => {});
for (let i = 0; i < 3; i++) await page.getByRole('button', { name: '炭素をおく' }).tap();
const ring = page.locator('.lab-screen .atom');
await dragOnto(ring.nth(1), ring.nth(0));
await dragOnto(ring.nth(2), ring.nth(1));
await dragOnto(ring.nth(2), ring.nth(0));
console.log('ring bonds (want 3):', await page.locator('.lab-screen .bond').count());
await page.screenshot({ path: `${out}/quest-6-ring.png` });

// PC-sized check of the board
await page.goto(`${base}#/quest`);
await page.setViewportSize({ width: 1440, height: 900 });
await page.screenshot({ path: `${out}/quest-5-pc.png` });
console.log('errors:', errors);
await browser.close();
