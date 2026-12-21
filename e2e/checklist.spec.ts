// 要件書 §10「完成の判定」をブラウザで1つずつ確かめる。mouse と touch の2通りで同じ手順を通す。
// (「結合判定のテストが全部通る」は npm test が受け持つ。)
import { expect, test, type Locator, type Page } from '@playwright/test';

const isTouch = (page: Page) => test.info().project.name === 'touch';

/** Tap with a finger in the touch project, click with the mouse otherwise. */
async function press(page: Page, loc: Locator) {
  // a person's taps are at least ~a third of a second apart; faster ones become a double-tap gesture
  if (isTouch(page)) await page.waitForTimeout(350), await loc.tap();
  else await loc.click();
}

async function centre(loc: Locator) {
  const b = (await loc.boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

/** Drags from one point to another with real touch events (CDP) or the mouse. */
async function dragPoints(page: Page, a: { x: number; y: number }, b: { x: number; y: number }) {
  const steps = 14;
  if (isTouch(page)) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a.x, y: a.y }] });
    for (let i = 1; i <= steps; i++) {
      const p = { x: a.x + ((b.x - a.x) * i) / steps, y: a.y + ((b.y - a.y) * i) / steps };
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [p] });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.detach();
  } else {
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    for (let i = 1; i <= steps; i++) await page.mouse.move(a.x + ((b.x - a.x) * i) / steps, a.y + ((b.y - a.y) * i) / steps);
    await page.mouse.up();
  }
}

/** Visible text without the furigana readings (rt), so 「手ては2本ほん」 reads 「手は2本」. */
async function expectText(loc: Locator, part: string) {
  await expect
    .poll(() =>
      loc.first().evaluate((el) => {
        const c = el.cloneNode(true) as HTMLElement;
        c.querySelectorAll('rt').forEach((r) => r.remove());
        return c.textContent ?? '';
      }).catch(() => ''),
    )
    .toContain(part);
}

const atom = (page: Page, i: number) => page.locator('.lab-screen .atom').nth(i);
const board = (page: Page) => page.locator('.lab-screen');
const message = (page: Page) => page.locator('.lab-message');

async function openLab(page: Page) {
  await page.goto('#/lab');
  const clear = page.locator('.bench-tools .tool').nth(1);
  if (await clear.isEnabled()) await press(page, clear);
  await expect(page.locator('.lab-screen .atom')).toHaveCount(0);
}

async function put(page: Page, name: string) {
  await press(page, page.getByRole('button', { name: `${name}をおく` }));
}

/** Drag atom `from` onto atom `to` so they join. */
async function join(page: Page, from: number, to: number) {
  await dragPoints(page, await centre(atom(page, from)), await centre(atom(page, to)));
}

/** Builds a centre atom with the given neighbours bonded to it (atom 0 is the centre). */
async function star(page: Page, centreName: string, others: string[]) {
  await put(page, centreName);
  for (const o of others) await put(page, o);
  for (let i = 1; i <= others.length; i++) await join(page, i, 0);
}

async function bondMidpoints(page: Page) {
  return page.locator('.lab-screen .bond-hit').evaluateAll((ls) =>
    ls.map((l) => {
      const r = l.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    }),
  );
}

async function tapAt(page: Page, p: { x: number; y: number }) {
  // no pause here on purpose: bonds must take quick taps (a child tapping twice for a triple bond)
  if (isTouch(page)) await page.touchscreen.tap(p.x, p.y);
  else await page.mouse.click(p.x, p.y);
}

/** Turns the open 3D model with a drag and checks the picture actually changed. */
async function expectRotates(page: Page) {
  const view = page.locator('.viewer3d canvas');
  await expect(view).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(400);
  const before = await view.screenshot();
  const c = await centre(view);
  await dragPoints(page, { x: c.x - 80, y: c.y }, { x: c.x + 90, y: c.y + 30 });
  await page.waitForTimeout(400);
  const after = await view.screenshot();
  expect(Buffer.compare(before, after)).not.toBe(0);
}

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  (page as unknown as { errors: string[] }).errors = errors;
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
});

test.afterEach(async ({ page }) => {
  expect((page as unknown as { errors: string[] }).errors).toEqual([]);
});

test('1. どの元素を開いても基本データと二層説明が読める', async ({ page }) => {
  await page.goto('#/table');
  await press(page, page.locator('.tile').first());
  const sheet = page.locator('.sheet');
  // mouse: walk all 118 with the arrow button; touch: a few by tapping tiles
  const count = isTouch(page) ? 0 : 118;
  for (let z = 1; z <= count; z++) {
    await expect(sheet.locator('.big-z')).toHaveText(String(z));
    await expect(sheet.locator('.facts dd').first()).not.toBeEmpty();
    await expect(sheet.locator('.easy')).not.toBeEmpty();
    await sheet.locator('.why').click();
    await expect(sheet.locator('.deep')).not.toBeEmpty();
    if (z < 118) await sheet.getByRole('button', { name: '次の元素' }).click();
  }
  if (isTouch(page)) {
    for (const z of [26, 79, 113]) {
      await page.goto('#/table');
      if (await sheet.isVisible()) await press(page, sheet.getByRole('button', { name: 'とじる' }));
      await press(page, page.locator('.tile').nth(z - 1));
      await expect(sheet.locator('.big-z')).toHaveText(String(z));
      await expect(sheet.locator('.easy')).not.toBeEmpty();
      await press(page, sheet.locator('.why'));
      await expect(sheet.locator('.deep')).not.toBeEmpty();
    }
  }
});

test('2. 水・メタン・二酸化炭素が図鑑に登録され、3Dで回せる', async ({ page }) => {
  await openLab(page);
  await star(page, '酸素', ['水素', '水素']);
  await expectText(message(page), '水');
  await press(page, page.locator('.done-actions .btn').first());
  await expectRotates(page);
  await press(page, page.locator('.viewer-modal').getByRole('button', { name: 'とじる' }));

  await openLab(page);
  await star(page, '炭素', ['水素', '水素', '水素', '水素']);
  await expectText(page.locator('.done-title'), 'メタン');

  await openLab(page);
  await star(page, '炭素', ['酸素', '酸素']);
  // the two single bonds glow; tap each once to make them double
  await expect(page.locator('.bond-glow')).toHaveCount(2);
  const mids = await bondMidpoints(page);
  for (const m of mids) await tapAt(page, m);
  await expectText(page.locator('.done-title'), '二酸化炭素');

  await page.goto('#/dex');
  for (const id of ['water', 'methane', 'carbon-dioxide']) {
    await expect(page.locator(`.dex-card[href="#/dex/${id}"]`)).toHaveAttribute('data-found', 'true');
  }
  await press(page, page.locator('.dex-card[href="#/dex/carbon-dioxide"]'));
  await expectRotates(page);
});

test('線をすばやく2回タップすると三重結合になる（窒素 N₂）', async ({ page }) => {
  await openLab(page);
  await star(page, '窒素', ['窒素']);
  const [mid] = await bondMidpoints(page);
  await tapAt(page, mid);
  await tapAt(page, mid);
  await expectText(page.locator('.done-title'), '窒素');
  await expect(page.locator('.lab-screen .bond-line')).toHaveCount(3);
});

test('3. 酸素に水素を3つつけようとすると理由つきで断られる', async ({ page }) => {
  await openLab(page);
  await star(page, '酸素', ['水素', '水素', '水素']);
  await expectText(page.locator('.msg-refusal'), '手は2本');
  await press(page, page.locator('.msg-refusal .why'));
  await expectText(page.locator('.msg-refusal .deep'), 'L殻');
  await expect(page.locator('.lab-screen .bond-line')).toHaveCount(2);
});

test('4. 貴ガスは理由つきで断られる', async ({ page }) => {
  await openLab(page);
  await star(page, 'ヘリウム', ['水素']);
  await expectText(page.locator('.msg-refusal'), '0本');
  await expect(page.locator('.msg-refusal .why')).toBeVisible();
  await expect(page.locator('.lab-screen .bond-line')).toHaveCount(0);
});

test('5. 図鑑にない分子を保存できる', async ({ page }) => {
  await openLab(page);
  await star(page, '酸素', ['水素', '塩素']); // HOCl: complete, but not in the dex
  await expectText(page.locator('.done-title'), 'まだ図鑑にない分子');
  await press(page, page.locator('.done-actions .btn-ghost'));
  await expect(page.locator('.done-actions .btn-ghost')).toBeDisabled();
  await page.goto('#/dex');
  await expect(page.locator('.customs .dex-card')).toHaveCount(1);
});

test('6. ヒントを使ってクエストを1つ達成できる／7. 開き直しても記録が残る', async ({ page }) => {
  await page.goto('#/quest/make-ammonia');
  const hint = page.locator('.quest-actions .why');
  await press(page, hint);
  await press(page, hint);
  await expect(page.locator('.hint-list li')).toHaveCount(2);
  await press(page, page.locator('.quest-actions a.btn'));
  await expect(page).toHaveURL(/#\/lab/);
  await star(page, '窒素', ['水素', '水素', '水素']);
  await expect(page.locator('.toast')).toBeVisible();
  await expectText(page.locator('.toast'), 'アンモニア');

  // 7: reload and the dex entry, the finished quest and the opened hints are all still there
  await page.reload();
  await page.goto('#/quest/make-ammonia');
  await expect(page.locator('.quest-done')).toBeVisible();
  await expect(page.locator('.hint-list li')).toHaveCount(2);
  await expect(page.locator('.quest-row[href="#/quest/make-ammonia"] .quest-check')).toHaveAttribute('aria-label', 'できた');
  await page.goto('#/dex');
  await expect(page.locator('.dex-card[href="#/dex/ammonia"]')).toHaveAttribute('data-found', 'true');
});

test('10. 出典一覧がある', async ({ page }) => {
  await page.goto('./');
  await press(page, page.locator('.tabtool[href="#/about"]'));
  await expect(page.locator('.source-row')).toHaveCount(6);
  await expect(page.locator('.source-url').first()).toHaveAttribute('href', /pubchem/);
});

test('効果音はオフにでき、その設定も残る', async ({ page }) => {
  await page.goto('#/about');
  const sw = page.locator('.sound-switch');
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  await press(page, sw);
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  await expect(page.locator('.sound-tool')).toHaveAttribute('aria-pressed', 'false');
  await page.reload();
  await expect(page.locator('.sound-switch')).toHaveAttribute('aria-checked', 'false');
});
