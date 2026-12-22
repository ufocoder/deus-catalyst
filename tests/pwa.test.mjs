import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const scope = 'https://example.test/deus-catalyst/';
const files = ['index.html', 'ru/index.html', 'assets/chapter.js', 'ru.webmanifest'];
function worker() {
  const events = {};
  const cached = new Set(), deleted = [];
  const cache = {
    addAll: async requests => requests.forEach(req => cached.add(req.url)),
    match: async url => cached.has(url) ? url : undefined,
  };
  const caches = {
    open: async () => cache,
    keys: async () => ['other', 'deus:' + scope + ':old', 'deus:' + scope + ':current', 'deus:https://example.test/game/:old'],
    delete: async key => deleted.push(key),
  };
  const self = { registration: { scope }, addEventListener(type, fn) { events[type] = fn; } };
  const source = readFileSync('scripts/worker.js', 'utf8')
    .replace('__VERSION__', 'current').replace('__FILES__', JSON.stringify(files));
  runInNewContext(source, { URL, Request, self, caches, fetch: async () => 'network' });
  function fire(type, request) {
    let result;
    const take = value => { result = value; };
    events[type]({ request, waitUntil: take, respondWith: take });
    return result;
  }
  return { fire, cached, deleted };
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

test('activation only deletes obsolete releases of the same installation', async () => {
  const { fire, deleted } = worker();
  await fire('activate');
  assert.deepEqual(deleted, ['deus:' + scope + ':old']);
});
