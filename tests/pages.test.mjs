import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { build } from 'vite';
import ru from '../src/locales/ru.json' with { type: 'json' };
import en from '../src/locales/en.json' with { type: 'json' };
import zh from '../src/locales/zh.json' with { type: 'json' };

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
  assert.match(root, /<html lang="en">/);
  assert.match(root, /<canvas class="spark-art"/);
  assert.match(root, /assets\/firstSpark-/);
  assert.doesNotMatch(root, /assets\/(startup|GameScreen|locale)-/);
  const structuredData = html => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const game = structuredData(page);
  const home = new URL('../', game.url).href;
  assert.deepEqual(structuredData(root).inLanguage.sort(), ['en', 'ru', 'zh']);
  assert.equal(structuredData(root).url, home);
  assert.ok(files.get('sitemap.xml').source.includes('<loc>' + home + '</loc>'));
  const meta = { en: en.meta, ru: ru.meta, zh: zh.meta };
  const translations = root.match(/id="page-translations">([\s\S]*?)<\/script>/)[1];
  assert.deepEqual(JSON.parse(translations), meta);
  assert.match(page, /href="\.\.\/privacy\/ru.html"/);
  for (const language of ['ru', 'zh', 'en']) {
    const policy = files.get('privacy/' + language + '.html').source;
    assert.match(policy, /Sergey Ivanov/);
    assert.ok(policy.includes('what-is-github-pages#data-collection'));
    assert.ok(root.includes('data-lang="' + language + '"'));
    assert.ok(policy.includes(ru.topBar.bugReport.email));
    assert.doesNotMatch(policy, /<script|<img|<iframe|mc\.yandex\.|\{\{/i);
    assert.match(policy, /href="\.\/zh.html"/);
  }
  for (const language of ['ru', 'en', 'zh']) {
    const localized = files.get(language + '/index.html').source;
    const text = JSON.parse(readFileSync('src/locales/' + language + '.json', 'utf8'));
    assert.ok(localized.includes('<html lang="' + language + '">'));
    assert.ok(localized.includes(text.startup.slogan));
    const startup = output.find(asset => asset.type === 'chunk' && asset.name === 'startup');
    assert.match(startup.fileName, /^assets\/startup-.*\.js$/);
    assert.ok(localized.includes('src="../' + startup.fileName + '"'));
    assert.ok(localized.includes('../privacy/' + language + '.html'));
    assert.ok(text.meta.description.startsWith(text.startup.slogan));
    assert.equal(JSON.parse(files.get(language + '.webmanifest').source).start_url, './' + language + '/');
  }
  for (const file of output) {
    if (!/\.(html|js|css)$/.test(file.fileName)) continue;
    const content = file.type === 'chunk' ? file.code : file.source;
    assert.doesNotMatch(content, /yandex\.|metrika\/tag|webvisor|visit-invite|VITE_METRIKA_ID/i, file.fileName);
  }
  assert.equal(game['@type'], 'VideoGame');
  assert.equal(game.inLanguage, 'ru');
  assert.equal(game.description, ru.meta.description);
  assert.doesNotMatch(page, /game-guide|Как играть|Эпизоды игры|<ol>/);
  assert.ok(!page.includes(ru.missions.origins.title));
  assert.ok(page.includes(ru.startup.requiresJavaScript));
  assert.ok(new URL(game.url).pathname.endsWith('/ru/'));
  assert.ok(files.get('sitemap.xml').source.includes(`<loc>${game.url}</loc>`));
  const preview = 'deus-catalyst-sunset.jpg';
  assert.equal(game.image, home + preview);
  // Vite copies public files directly, outside the in-memory Rollup output.
  assert.equal(readFileSync('public/' + preview).readUInt16BE(0), 0xffd8);
  for (const [code, html] of [['', root], ['ru', page], ['en', files.get('en/index.html').source], ['zh', files.get('zh/index.html').source]]) {
    const text = meta[code || 'en'];
    const url = code ? home + code + '/' : home;
    assert.ok(Buffer.from(html).subarray(0, 1024).includes('<meta charset="UTF-8"'));
    assert.ok(html.includes(`<title>${text.title}</title>`));
    assert.ok(html.includes(`name="description" content="${text.description}"`));
    assert.ok(html.includes(`property="og:description" content="${text.description}"`));
    assert.ok(html.includes(`name="twitter:description" content="${text.description}"`));
    assert.ok(html.includes(`rel="canonical" href="${url}"`));
    assert.ok(html.includes(`property="og:url" content="${url}"`));
    assert.ok(html.includes(`hreflang="x-default" href="${home}"`));
    for (const lang of Object.keys(meta)) {
      assert.ok(html.includes(`hreflang="${lang}" href="${home}${lang}/"`));
    }
    assert.equal(structuredData(html).image, game.image);
    assert.ok(html.includes(`property="og:image" content="${game.image}"`));
    assert.ok(html.includes('property="og:image:type" content="image/jpeg"'));
    assert.ok(html.includes('property="og:image:width" content="1672"'));
    assert.ok(html.includes('property="og:image:height" content="941"'));
    assert.ok(html.includes(`property="og:image:alt" content="${text.imageAlt}"`));
    assert.ok(html.includes(`name="twitter:image" content="${game.image}"`));
    assert.ok(html.includes(`name="twitter:image:alt" content="${text.imageAlt}"`));
  }

  const picker = root.match(/<script>([\s\S]*?)<\/script>/)[1];
  for (const [languages, expected] of [
    [['en-US'], 'en'], [['zh-Hans-CN'], 'zh'], [['fr', 'ru-RU'], 'ru'], [['de-DE'], 'en'],
  ]) {
    const links = [];
    const nav = { append: link => links.push(link), setAttribute(name, value) { this[name] = value; } };
    const description = {};
    const alternates = [{}, {}];
    const document = {
      documentElement: {},
      getElementById(id) {
        if (id === 'flags') return { content: { querySelector: selector => selector } };
        if (id === 'page-translations') return { textContent: translations };
        return {};
      },
      createElement: () => ({ children: [], append(child) { this.children.push(child); } }),
      querySelector: selector => selector === 'nav' ? nav : null,
      querySelectorAll(selector) {
        if (selector.includes('og:locale:alternate')) return alternates;
        return selector.includes('name="description"') ? [description] : [];
      },
    };
    runInNewContext(picker, {
      document,
      navigator: { languages },
      location: { search: '?episode=3', hash: '#journal' },
    });
    assert.equal(document.title, meta[expected].title);
    assert.equal(description.content, meta[expected].description);
    assert.deepEqual(alternates.map(tag => tag.content).sort(), Object.keys(meta)
      .filter(code => code !== expected).map(code => meta[code].numberLocale.replace('-', '_')).sort());
    assert.doesNotMatch(root, /id="prompt"/);
    assert.equal(nav['aria-label'], { ru: 'Выбери язык', en: 'Choose your language', zh: '选择语言' }[expected]);
    assert.equal(links.length, 3);
    assert.deepEqual(links.map(link => link.lang).sort(), ['en', 'ru', 'zh']);
    assert.equal(links[1].lang, expected);
    assert.equal(links[1].className, 'recommended');
    for (const link of links) {
      assert.equal(link.href, './' + link.lang + '/?episode=3#journal');
      assert.equal(link.children[0], '[data-lang="' + link.lang + '"]');
      assert.equal(link.children[1], { ru: 'Русский', en: 'English', zh: '简体中文' }[link.lang]);
    }
  }
});
