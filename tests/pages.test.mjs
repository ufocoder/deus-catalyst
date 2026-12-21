import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { build } from 'vite';
import ru from '../src/locales/ru.json' with { type: 'json' };

test('GitHub Pages build serves a static Russian cover and a separate game dictionary', async () => {
  const { output } = await build({ base: './', logLevel: 'error', build: { write: false } });
  const files = new Map(output.map(asset => [asset.fileName, asset]));
  assert.equal(files.get('LICENSE.txt').source, readFileSync('LICENSE.txt', 'utf8'));
  assert.equal(files.get('solid-license.txt').source, readFileSync('node_modules/solid-js/LICENSE', 'utf8'));
  const page = files.get('ru/index.html').source;
  assert.match(page, /<html lang="ru">/);
  assert.ok(page.includes(ru.startup.slogan));
  assert.ok(ru.meta.description.startsWith(ru.startup.slogan));
  assert.match(page, /href="\.\.\/favicon.png"/);
  assert.doesNotMatch(page, /\{\{/);
  const scripts = [...page.matchAll(/(?:src|href)="\.\.\/(assets\/[^"]+)"/g)];
  assert.ok(scripts.length > 0);
  for (const [, path] of scripts) assert.ok(files.has(path), path);
  const dictionary = output.find(asset => asset.type === 'chunk' && asset.code.includes(ru.prologue.role));
  assert.ok(dictionary?.isDynamicEntry);
  assert.ok(!page.includes(dictionary.fileName));

  const root = files.get('index.html').source;
  assert.doesNotMatch(root, /localStorage/);
  assert.match(page, /href="\.\.\/privacy\/ru.html"/);
  for (const language of ['ru', 'zh', 'en']) {
    const policy = files.get('privacy/' + language + '.html').source;
    assert.match(policy, /Sergey Ivanov/);
    assert.ok(policy.includes(ru.topBar.bugReport.email));
    assert.doesNotMatch(policy, /<script|<img|<iframe|mc\.yandex\.|\{\{/i);
    assert.match(policy, /href="\.\/zh.html"/);
  }
  assert.ok(!files.has('zh/index.html') && !files.has('en/index.html'));
  for (const html of [root, page]) assert.doesNotMatch(html, /mc\.yandex\.|metrika\/tag|webvisor/i);
  const game = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(game['@type'], 'VideoGame');
  assert.equal(game.inLanguage, 'ru');
  assert.equal(game.description, ru.meta.description);
  assert.doesNotMatch(page, /game-guide|Как играть|Эпизоды игры|<ol>/);
  assert.ok(!page.includes(ru.missions.origins.title));
  assert.ok(page.includes(ru.startup.requiresJavaScript));
  assert.ok(new URL(game.url).pathname.endsWith('/ru/'));
  assert.ok(files.get('sitemap.xml').source.includes(`<loc>${game.url}</loc>`));
  assert.ok(files.has(new URL(game.image).pathname.split('/').pop()));
  for (const html of [root, page]) {
    assert.ok(Buffer.from(html).subarray(0, 1024).includes('<meta charset="UTF-8"'));
    assert.ok(html.includes(`<title>${ru.meta.title}</title>`));
    assert.ok(html.includes(`name="description" content="${ru.meta.description}"`));
    assert.ok(html.includes(`property="og:description" content="${ru.meta.description}"`));
    assert.ok(html.includes(`name="twitter:description" content="${ru.meta.description}"`));
    assert.ok(html.includes(`rel="canonical" href="${game.url}"`));
    assert.ok(html.includes(`property="og:image" content="${game.image}"`));
  }

  const redirect = root.match(/<script>([\s\S]*?)<\/script>/)[1];
  for (const getItem of [() => 'ru', () => 'unsupported', () => { throw new Error('Storage disabled'); }]) {
    let target;
    runInNewContext(redirect, {
      document: { documentElement: { lang: 'ru' } },
      localStorage: { getItem },
      navigator: { languages: ['en-US'] },
      location: { search: '?episode=3', hash: '#journal', replace(url) { target = url; } },
    });
    assert.equal(target, './ru/?episode=3#journal');
  }
});
