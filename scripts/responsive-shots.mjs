// Every screen at several sizes, to catch layout breaks:  node scripts/responsive-shots.mjs [baseUrl]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:4173/';
const out = 'screenshots/responsive';
mkdirSync(out, { recursive: true });

const SIZES = {
  'ipad-land': [1180, 820],
  'ipad-old-land': [1024, 768],
  'ipad-port': [820, 1180],
  pc: [1440, 900],
  phone: [390, 844],
};
const SCREENS = ['table', 'table-sheet', 'atom', 'lab', 'dex', 'quest', 'about'];

const browser = await chromium.launch();
const problems = [];
for (const [name, [w, h]] of Object.entries(SIZES)) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1300 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => problems.push(`${name}: ${e.message}`));
  await page.goto(base);
  await page.evaluate(() =>
    localStorage.setItem(
      'kagaku-no-daibouken',
      JSON.stringify({
        version: 1,
        discovered: { water: 't', methane: 't', 'carbon-dioxide': 't' },
        customs: [],
        seen: { elements: [], atoms: [], refusals: [], actions: [] },
        quests: { 'make-water': 't', 'make-methane': 't' },
        hints: { 'make-ammonia': 2 },
        settings: { sound: true },
      }),
    ),
  );
  for (const s of SCREENS) {
    const hash = s === 'table-sheet' ? '#/table' : s === 'quest' ? '#/quest/make-ammonia' : `#/${s}`;
    await page.goto(base + hash);
    await page.reload();
    await page.waitForLoadState('networkidle');
    if (s === 'table-sheet') await page.locator('.tile').nth(25).click();
    if (s === 'lab') {
      for (const n of ['酸素', '水素', '水素']) await page.getByRole('button', { name: `${n}をおく` }).click();
    }
    await page.waitForTimeout(250);
    // anything wider than the window means sideways scrolling
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (over > 1) problems.push(`${name}/${s}: page is ${over}px wider than the window`);
    await page.screenshot({ path: `${out}/${name}-${s}.png` });
  }
  await ctx.close();
}
await browser.close();
console.log(problems.length ? problems.join('\n') : 'no overflow, no errors');
