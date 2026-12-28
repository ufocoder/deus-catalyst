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
    await page.goto('https://tauri.localhost/');
    await page.click(`nav a[href="./${locale}/"]`);
    await page.click('.press-key');
    await page.waitForSelector('.game-intro');
    await page.evaluate(() => window.deusBack());
    await page.waitForSelector('.press-key');
    await page.evaluate(() => window.deusBack());
    await page.waitForSelector('nav a');
    await page.click(`nav a[href="./${locale}/"]`);
    await page.click('.press-key');
    await page.locator('.difficulty-options button').first().click();
    await page.click('.cosmos-actions .primary-action:not(.secondary)');
    await page.locator('.planet-start button:visible').first().click();
    await page.click('.episode-goal footer button');
    await page.click('.decision-bar .primary-action');
    const prompt = page.locator('.deciding #decision-prompt');
    const question = await prompt.innerText();
    await page.setViewportSize({ width: 1400, height: 650 });
    await page.waitForSelector('.game-panels:not(.deciding)');
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(await prompt.innerText(), question);
    await page.evaluate(() => window.deusBack());
    await page.waitForSelector('.decision-bar .primary-action');
    await page.evaluate(() => window.deusBack());
    await page.waitForSelector('dialog.game-menu[open]');
    await page.evaluate(() => window.deusBack());
    await page.waitForSelector('dialog.game-menu[open]', { state: 'hidden' });
    await page.click('.decision-bar .primary-action');
    assert.equal(await prompt.innerText(), question);
    assert.deepEqual(errors, []);
    console.log(locale, 'offline startup and back navigation passed');
    await page.close();
  }
} finally {
  await browser.close();
}
