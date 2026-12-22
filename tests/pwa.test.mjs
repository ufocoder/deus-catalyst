import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const scope = 'https://example.test/deus-catalyst/';
const files = ['index.html', 'ru/index.html', 'assets/startup-new.js', 'assets/chapter.js', 'ru.webmanifest'];
const prefix = 'deus:' + scope + ':';
const offline = async () => { throw new Error('offline'); };
function worker(fetch = offline, { windows = [], previous = ['old'], installed = [], fail = false } = {}) {
  const events = {};
  const cached = new Set(), deleted = [];
  const lifecycle = [];
  const cache = {
    addAll: async requests => {
      if (fail) throw new Error('incomplete');
      requests.forEach(req => cached.add(req.url));
      lifecycle.push('cached');
    },
    match: async url => cached.has(url) ? url : undefined,
  };
  const caches = {
    open: async () => cache,
    keys: async () => ['other', ...previous.map(key => prefix + key), prefix + 'live:current', 'deus:https://example.test/game/:old']
      .filter(key => !deleted.includes(key)),
    match: async (request, { cacheName }) => {
      const url = request.url ?? request;
      if (cacheName === prefix + previous[0] && installed.includes(url)) return url;
    },
    delete: async key => deleted.push(key),
  };
  const self = {
    registration: { scope, active: previous.length > 0 },
    clients: { matchAll: async () => windows, claim: async () => lifecycle.push('claim'), get: async id => windows.find(tab => tab.id === id) },
    skipWaiting: async () => lifecycle.push('skipWaiting'),
    addEventListener(type, fn) { events[type] = fn; },
  };
  const source = readFileSync('scripts/worker.js', 'utf8')
    .replace('__VERSION__', 'current').replace('__FILES__', JSON.stringify(files));
  runInNewContext(source, { URL, Request, Response, self, caches, fetch, MessageChannel, setTimeout, clearTimeout });
  function fire(type, request) {
    let result;
    const take = value => { result = value; };
    events[type]({ request, waitUntil: take, respondWith: take });
    return result;
  }
  return { fire, cached, deleted, lifecycle };
}

test('offline play includes locale navigation and lazy episodes under a repository path', async () => {
  const { fire, cached } = worker();
  await fire('install');
  assert.deepEqual([...cached], files.map(f => scope + f));
  const get = (url, mode = 'navigate') => fire('fetch', { url, mode, method: 'GET' });
  assert.equal(await get(scope), scope + 'index.html');
  assert.equal(await get(scope + 'ru/?from=home'), scope + 'ru/index.html');
  assert.equal(await get(scope + 'assets/chapter.js', 'cors'), scope + 'assets/chapter.js');
  assert.equal(get(scope + 'unknown'), undefined);
  assert.equal(get('https://mc.yandex.ru/metrika/tag.js', 'cors'), undefined);
  assert.equal(get('https://example.test/ru/'), undefined);
  assert.equal(fire('fetch', { url: scope, method: 'POST' }), undefined);
});

test('reload revalidates the page even with a cached release and leaves its offline assets intact', async () => {
  const requests = [];
  const { fire } = worker(async (request, options) => {
    requests.push([request.url, options.cache]);
    return new Response('new release');
  });
  await fire('install');
  const url = scope + 'ru/?from=home';
  const page = await fire('fetch', { url, mode: 'navigate', method: 'GET' });
  assert.equal(await page.text(), 'new release');
  const chapter = scope + 'assets/chapter.js';
  assert.equal(await fire('fetch', { url: chapter, mode: 'cors', method: 'GET' }), chapter);
  assert.deepEqual(requests, [[url, 'no-cache']]);
});

test('a failed deployment falls back to the installed page without replacing it', async () => {
  const { fire } = worker(async () => new Response('unavailable', { status: 503 }));
  const request = { url: scope + 'ru/', mode: 'navigate', method: 'GET' };
  assert.equal((await fire('fetch', request)).status, 503);
  await fire('install');
  assert.equal(await fire('fetch', request), scope + 'ru/index.html');
});

test('activation only deletes obsolete releases of the same installation', async () => {
  const { fire, deleted } = worker();
  await fire('activate');
  assert.deepEqual(deleted, ['deus:' + scope + ':old']);
});

function tab(id, focused = true) {
  const navigations = [], notices = [];
  return {
    id, focused, url: scope + 'ru/?from=home#play', visibilityState: 'visible', frameType: 'top-level',
    navigations, navigate: async url => navigations.push(url),
    notices, postMessage: message => notices.push(message),
  };
}

test('one refresh migrates the focused legacy page and preserves another game’s lazy chunks', async () => {
  const active = tab(1), other = tab(2, false);
  const chapter = scope + 'assets/chapter-old.js';
  const { fire, lifecycle, deleted } = worker(offline, {
    windows: [other, active], previous: ['old', 'waiting'], installed: [chapter],
  });
  await fire('install');
  await fire('activate');
  assert.deepEqual(lifecycle, ['cached', 'skipWaiting', 'claim']);
  assert.deepEqual(active.navigations, [scope + 'ru/?from=home&game-updated=1#play']);
  assert.equal(other.notices[0].entry, scope + 'assets/startup-new.js');
  assert.deepEqual(other.navigations, []);
  assert.deepEqual(deleted, [prefix + 'waiting']);
  assert.equal(await fire('fetch', { url: chapter, mode: 'cors', method: 'GET' }), chapter);
});

test('a page that displays update notices handles its own reload', async () => {
  const active = tab(1);
  active.postMessage = (message, [port]) => {
    assert.equal(message.type, 'deus:update');
    port.postMessage('received');
  };
  const { fire } = worker(offline, { windows: [active] });
  await fire('install');
  await fire('activate');
  assert.deepEqual(active.navigations, []);
});

test('switching tabs during installation does not restart either game', async () => {
  const a = tab(1), b = tab(2, false);
  const { fire } = worker(offline, { windows: [a, b] });
  await fire('install');
  a.focused = false;
  b.focused = true;
  await fire('activate');
  assert.deepEqual([...a.navigations, ...b.navigations], []);
});

test('initial install, unchanged entry and subsequent releases do not navigate again', async () => {
  for (const options of [{ previous: [] }, { installed: [scope + 'assets/startup-new.js'] }, { previous: ['old', 'live:recent'] }]) {
    const active = tab(1);
    const { fire } = worker(offline, { windows: [active], ...options });
    await fire('install');
    await fire('activate');
    assert.deepEqual(active.navigations, []);
  }
});

test('an incomplete download cannot take over an open game', async () => {
  const { fire, lifecycle } = worker(offline, { fail: true, windows: [tab(1)] });
  await assert.rejects(fire('install'), /incomplete/);
  assert.deepEqual(lifecycle, []);
});
