// Run after npm run build, with Chrome and playwright-core installed.
import { standalone } from './standalone.mjs';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright-core');
const dir = mkdtempSync(join(tmpdir(), 'deus-remote-'));
const audit = join(dir, 'audit.html');
await standalone('scripts/remote-audit.tsx', audit, 'TV');
const browser = await chromium.launch({
  channel: 'chrome',
  args: process.env.SPATIAL ? ['--enable-spatial-navigation'] : [],
});
const trials = ['membrane', 'colony', 'senses', 'rescue', 'lesson', 'call', 'meeting', 'answer', 'reserve'];
const errors = [];
async function check(width, height, touch = false) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, reducedMotion: 'reduce' });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('http://localhost/**', (r) => {
    const url = new URL(r.request().url()).pathname;
    return r.fulfill({
      path: url === '/test' ? audit : join(process.cwd(), 'dist', url.endsWith('/') ? url + 'index.html' : url),
    });
  });
  const key = (k) => page.keyboard.press(k);
  const settle = () =>
    page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  const assertFocus = async (selector, label) => {
    await settle();
    const details = await page.evaluate((selector) => {
      const el = document.activeElement,
        r = el.getBoundingClientRect();
      if (
        el.matches(selector) &&
        !el.closest('[inert]') &&
        r.width &&
        r.height &&
        r.top >= -1 &&
        r.bottom <= innerHeight + 1 &&
        r.left >= -1 &&
        r.right <= innerWidth + 1 &&
        getComputedStyle(el).outlineStyle !== 'none'
      )
        return '';
      return el.outerHTML.slice(0, 125);
    }, selector);
    assert.equal(details, '', width + ' ' + label + ' ' + selector + ' ' + details);
  };
  const goto = async (episode, id = 'step') => {
    await page.evaluate(([ep, id]) => window.start(ep, id), [episode, id]);
    await settle();
  };
  const click = (selector) => (touch ? page.locator(selector).first().tap() : page.locator(selector).first().click());
  const noRemote = async () => assert.equal(await page.locator('[data-remote]').count(), 0);
  try {
    if (!touch) {
      await page.goto('http://localhost/');
      await key('ArrowDown');
      await assertFocus('nav a.recommended', 'language');
    }
    await page.goto('http://localhost/ru/');
    await page.waitForSelector('.press-key');
    if (touch) {
      await click('.press-key');
      await click('.difficulty-options button');
      await page.waitForSelector('.cosmos-actions');
      await noRemote();
    } else {
      await key('Escape');
      await key('ArrowLeft');
      await assertFocus('.press-key', 'cover');
      await key('Enter');
      await assertFocus('.difficulty-options button:first-child', 'difficulty');
      await key('ArrowRight');
      await assertFocus('.difficulty-options button:last-child', 'hard');
      await key('Escape');
      await assertFocus('.press-key', 'return');
      await key('Enter');
      await settle();
      await key('Enter');
      await page.waitForSelector('.cosmos-actions');
      await assertFocus('.cosmos-actions .primary-action:not(.secondary)', 'system');
      await key('Enter');
      await assertFocus('.planet-start button', 'planet');
      await key('Escape');
      await assertFocus('.cosmos-actions .primary-action:not(.secondary)', 'back');
    }
    await page.goto('http://localhost/test');
    if (process.env.SPATIAL && !touch) {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
    }
    for (let i = 1; i <= 7; i++) {
      await goto(i);
      if (touch) {
        await click('.decision-bar .primary-action');
        await click('button.choice');
        await noRemote();
        continue;
      }
      if (i === 1) await key('ArrowDown');
      await assertFocus('.choice[aria-keyshortcuts="1"]', 'ep' + i);
      await key('ArrowDown');
      await assertFocus('.choice[aria-keyshortcuts="2"]', 'ep' + i);
      await key('Enter');
      await settle();
      await page.waitForSelector('main.game-shell:not([inert])');
      if (await page.locator('.cinema').count()) {
        await key('ArrowDown');
        await settle();
        assert.equal(await page.locator('.cinema').count(), 1);
        await key('Enter');
      }
      await assertFocus(
        '.choice[aria-keyshortcuts="2"], .discovery-option, .primary-action, .journey-map button, .signal-parts button',
        'after ' + i,
      );
      await key('Escape');
      await assertFocus('dialog header button', 'menu');
      await key('Escape');
      await settle();
      await assertFocus('button', 'return');
      await page.mouse.move(50 + i, 50);
      await noRemote();
      await click('.topbar-actions .tool[aria-haspopup]');
      await page.waitForSelector('dialog.game-menu[open]');
      await click('dialog.game-menu header button');
      await noRemote();
      if (!process.env.SPATIAL) {
        await goto(i);
        await click('button.choice');
        await noRemote();
      }
      await key('ArrowDown');
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const [i, id] of trials.entries()) {
      await goto([1, 2, 3, 3, 3, 4, 5, 6, 7][i], id);
      if (id === 'senses') {
        const cards = page.locator('.trial-answers button');
        const modes = page.locator('.trial-modes button');
        const before = await cards.first().boundingBox();
        for (let round = 0; round < 3; round++) {
          if (touch) await modes.nth(round).tap();
          else {
            await assertFocus('.trial-answers button:first-child', id);
            await key('ArrowUp');
            for (let j = 0; j < round; j++) await key('ArrowRight');
            await assertFocus('.trial-modes button:nth-child(' + (round + 1) + ')', id);
            await key('Enter');
            await key('ArrowDown');
            for (let j = 0; j < round; j++) await key('ArrowLeft');
          }
          assert.equal(await modes.nth(round).getAttribute('aria-pressed'), 'true');
          assert.equal(await page.locator('.trial-modes [aria-pressed=true]').count(), 1);
          if (process.env.CAPTURE && round === 0)
            await page.screenshot({ path: '/private/tmp/sense' + width + '.png' });
          for (let j = 0; j < 3; j++) {
            if (touch) await cards.nth(j).tap();
            else {
              if (j) await key('ArrowRight');
              await assertFocus('.trial-answers button:nth-child(' + (j + 1) + ')', id);
              await key('Enter');
            }
            await settle();
            const after = await cards.first().boundingBox();
            assert.ok(Math.abs(before.y - after.y) < 2, 'card moved ' + width + ' ' + before.y + ' ' + after.y);
            assert.ok(
              await page.evaluate(
                () =>
                  document.documentElement.scrollHeight <= innerHeight + 1 &&
                  document.documentElement.scrollWidth <= innerWidth + 1,
              ),
              'overflow ' + width,
            );
            if (await page.locator('.trial-answers .correct').count()) break;
          }
          assert.equal(await page.locator('.trial-answers .correct').count(), 1);
          if (touch) {
            await click('.cell-summary .primary-action');
            await noRemote();
          } else {
            await assertFocus('.cell-summary .primary-action', id);
            await key('Enter');
          }
          await settle();
        }
        continue;
      }
      if (touch) {
        await click(
          '.journey-map button:enabled,.meeting-map button,.signal-parts button,.dispatch-row button:enabled,.trial-row button:enabled,.cell-summary .primary-action:enabled',
        );
        await noRemote();
        continue;
      }
      const expected = [
        '.primary-action',
        '.colony-map button',
        '.trial-answers button',
        '.passage',
        '.primary-action',
        '.signal-parts button',
        '.meeting-map button',
        '.signal-parts button',
        '.dispatch-row button',
      ][i];
      await assertFocus(expected, id);
      if (id === 'colony') {
        const path = await page.evaluate(() => {
          const board = document.querySelector('.colony-map');
          const end = [...board.querySelectorAll('button')].findIndex((x) => x.ariaLabel.includes('·'));
          function solve(path) {
            const i = path.at(-1);
            if (i === end) return path.length === 9 ? path : null;
            for (let j = 0; j < 9; j++) {
              if (
                path.includes(j) ||
                Math.abs((i % 3) - (j % 3)) + Math.abs(Math.floor(i / 3) - Math.floor(j / 3)) !== 1
              )
                continue;
              const answer = solve([...path, j]);
              if (answer) return answer;
            }
          }
          return solve([Number(board.dataset.origin)]);
        });
        for (let i = 1; i < path.length; i++) {
          await key({ '-1': 'ArrowLeft', 1: 'ArrowRight', '-3': 'ArrowUp', 3: 'ArrowDown' }[path[i] - path[i - 1]]);
          await assertFocus('.colony-map button:nth-of-type(' + (path[i] + 1) + ')', id);
          await key('Enter');
          await settle();
        }
        await assertFocus('.cell-summary .primary-action', id + ' complete');
        continue;
      }
      if (id === 'lesson') {
        for (let j = 0; j < 6; j++) {
          await key('Enter');
          await settle();
        }
        await assertFocus('.landmark', 'follow');
        continue;
      }
      if (['call', 'answer'].includes(id)) {
        await key('ArrowRight');
        await assertFocus('.signal-parts button:nth-child(2)', id);
      }
      await key('Enter');
      await assertFocus('.cell-summary button,.journey-map button,.meeting-map button', id + ' action');
    }
    if (!touch && !process.env.SPATIAL) {
      for (const [i, id] of trials.entries()) {
        await goto([1, 2, 3, 3, 3, 4, 5, 6, 7][i], id);
        await click(
          '.journey-map button:enabled,.meeting-map button,.signal-parts button,.dispatch-row button:enabled,.trial-row button:enabled,.cell-summary .primary-action:enabled',
        );
        await noRemote();
      }
    }
    console.log(width, height, 'passed 7 episodes and 9 trials');
  } finally {
    await page.close();
  }
}
try {
  const tv = [
    [1280, 720],
    [1920, 1080],
    [3840, 2160],
  ];
  // Avoid timing out short cinematics while another page renders in 4K.
  if (process.env.SPATIAL) {
    for (const [w, h] of tv) await check(w, h);
  } else {
    const results = await Promise.allSettled(
      [...tv, [390, 844, true], [320, 568, true], [489, 696, true]].map((args) => check(...args)),
    );
    for (const r of results)
      if (r.status === 'rejected') {
        console.error(r.reason);
        process.exitCode = 1;
      }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  rmSync(dir, { recursive: true, force: true });
}
