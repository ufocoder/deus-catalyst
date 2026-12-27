import { standalone } from './standalone.mjs';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright-core');
const dir = mkdtempSync(tmpdir() + '/deus-living-');
const file = dir + '/audit.html';
await standalone('scripts/living-audit.tsx', file, 'Живые миры');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  page.on('pageerror', error => { console.error(error); process.exitCode = 1; });
  await page.goto(pathToFileURL(file).href, { timeout: 240000 });
  const results = await page.evaluate(() => window.results);
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [[320,568],[393,650],[390,844],[1154,706]]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(w => !!document.querySelector('.planet-info dialog') === (w <= 820),width);
    const [w,h] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
    console.log(width, height, w, h);
    if (w > width || h > height) process.exitCode = 1;
  }
  await page.evaluate(() => window.gallery());
  await page.locator('.world-archive > details').nth(1).locator('summary').click();
  const count = await page.locator('.world-gallery canvas').count();
  console.log('gallery', count);
  if (count !== 6) process.exitCode = 1;
  const errors = results.filter(r => r.error);
  console.log(results.length, 'routes,', errors.length, 'failed', errors.slice(0, 10));
  if (errors.length || results.length !== 276) process.exitCode = 1;
} finally {
  await browser.close();
  rmSync(file);
  rmSync(dir, { recursive: true });
}
