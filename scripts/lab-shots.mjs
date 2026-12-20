// Drives the lab like a child would and saves screenshots: node scripts/lab-shots.mjs [baseUrl]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:4173/';
const out = 'screenshots';
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`${base}#/lab`);
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForLoadState('networkidle');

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
  await page.waitForTimeout(80);
  await page.mouse.up();
};
const atoms = page.locator('.lab-screen .atom');

await page.getByRole('button', { name: '酸素をおく' }).click();
await page.getByRole('button', { name: '水素をおく' }).click();
await page.getByRole('button', { name: '水素をおく' }).click();
await page.screenshot({ path: `${out}/lab-1-placed.png` });

await dragOnto(atoms.nth(1), atoms.nth(0));
await page.screenshot({ path: `${out}/lab-2-one-bond.png` });
await dragOnto(atoms.nth(2), atoms.nth(0));
await page.waitForTimeout(200);
await page.screenshot({ path: `${out}/lab-3-water.png` });

await page.getByRole('button', { name: '水素をおく' }).click();
await dragOnto(atoms.nth(3), atoms.nth(0));
await page.getByRole('button', { name: /なぜ/ }).click();
await page.screenshot({ path: `${out}/lab-4-refused.png` });

// remove the extra hydrogen and look at the water in 3D
await atoms.nth(3).click();
await page.getByRole('button', { name: /えらんだ/ }).click();
await page.getByRole('button', { name: /3D/ }).click();
await page.waitForTimeout(800);
await page.screenshot({ path: `${out}/lab-5-3d.png` });

// carbon dioxide: O-C-O first, then the glowing bonds should lead to double bonds
await page.getByRole('button', { name: 'とじる' }).click();
await page.getByRole('button', { name: 'ぜんぶけす' }).click();
await page.screenshot({ path: `${out}/lab-6-empty.png` });
await page.getByRole('button', { name: '炭素をおく' }).click();
await page.getByRole('button', { name: '酸素をおく' }).click();
await page.getByRole('button', { name: '酸素をおく' }).click();
await dragOnto(atoms.nth(1), atoms.nth(0));
await dragOnto(atoms.nth(2), atoms.nth(0));
await page.waitForTimeout(200);
console.log('glowing bonds:', await page.locator('.bond-glow').count());
await page.getByRole('button', { name: /なぜ/ }).click();
await page.screenshot({ path: `${out}/lab-7-co2-hint.png` });
const bonds = page.locator('.lab-screen .bond');
// measure both bonds first: a changed bond moves to the end of the list
const mids = [];
for (let i = 0; i < 2; i++) mids.push(await centre(bonds.nth(i).locator('.bond-line').first()));
for (const c of mids) {
  await page.mouse.click(c.x, c.y);
  await page.waitForTimeout(150);
}
await page.waitForTimeout(200);
await page.screenshot({ path: `${out}/lab-8-co2-done.png` });

await page.goto(`${base}#/dex`);
await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/dex-1-grid.png` });
await page.goto(`${base}#/dex/water`);
await page.waitForTimeout(800);
await page.screenshot({ path: `${out}/dex-2-water.png` });
await page.goto(`${base}#/dex/methane`);
await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/dex-3-unfound.png` });

console.log('saved:', await page.evaluate(() => localStorage.getItem('kagaku-no-daibouken')));
console.log('errors:', errors);
await browser.close();
