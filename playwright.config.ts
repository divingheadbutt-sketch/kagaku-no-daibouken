// Completion checklist (要件書 §10) run in a real browser, once with a mouse and once with touch.
//   npm run e2e          (builds first, then serves dist/ on port 4173)
//   BASE_URL=https://divingheadbutt-sketch.github.io/kagaku-no-daibouken/ npx playwright test   (the published site)
import { defineConfig } from '@playwright/test';

const remote = process.env.BASE_URL;

export default defineConfig({
  testDir: 'e2e',
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  // on GitHub, failures also show up as annotations on the run page
  reporter: process.env.CI ? [['github'], ['list']] : [['list']],
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: remote ?? 'http://localhost:4173/', deviceScaleFactor: 1, screenshot: 'only-on-failure' },
  webServer: remote
    ? undefined
    : { command: 'npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173/', reuseExistingServer: true },
  projects: [
    { name: 'mouse', use: { viewport: { width: 1440, height: 900 }, hasTouch: false } },
    { name: 'touch', use: { viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: false } },
  ],
});
