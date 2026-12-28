import assert from 'node:assert/strict';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const locale of ['ru', 'en', 'zh']) {
    const page = await browser.newPage({
      userAgent: 'Mozilla/5.0 (Android 13) Chrome/130 Mobile',
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      reducedMotion: 'reduce',
    });
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== 'https://tauri.localhost' || url.pathname.endsWith('sw.js')) {
        errors.push(url.href);
        return route.abort();
      }
      const file = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
      return route.fulfill({ path: join(process.cwd(), 'dist', file) });
    });
    // Simulate only the Android listener bridge. The game handles the actual navigation.
    await page.addInitScript(() => {
      window.isTauri = true;
      window.__TAURI_INTERNALS__ = {
        transformCallback: () => 1,
        invoke: async (cmd, { event, handler }) => {
          if (cmd !== 'plugin:app|register_listener' || event !== 'back-button') throw Error(cmd);
          window.androidBack = () => handler.onmessage({ canGoBack: true });
        },
      };
    });
    await page.goto('https://tauri.localhost/');
    await page.click(`nav a[href="./${locale}/"]`);
    await page.click('.press-key');
    await page.waitForSelector('.game-intro');
    await page.evaluate(() => window.androidBack());
    await page.waitForSelector('.press-key');
    await page.evaluate(() => window.androidBack());
    await page.waitForSelector('nav a');
    assert.deepEqual(errors, []);
    console.log(locale, 'offline startup and back navigation passed');
    await page.close();
  }
} finally {
  await browser.close();
}
