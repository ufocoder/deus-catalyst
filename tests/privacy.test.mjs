import test from 'node:test';
import assert from 'node:assert/strict';
import { visitCounter, clearGameData, gameKeys } from '../src/privacy.ts';

function browser(t) {
  const values = new Map();
  const calls = [];
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  } });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  });
  t.mock.method(globalThis, 'fetch', async (...args) => { calls.push(args); });
  return { values, calls };
}

test('no tracking by default, on refusal, or after withdrawal', t => {
  const { values, calls } = browser(t);
  const page = () => visitCounter('123', 'ru');
  const visits = page();
  visits.count();
  assert.equal(values.size, 0);
  assert.equal(visits.choose(false), true);
  page().count();
  assert.equal(calls.length, 0);
  visits.choose(true);
  visits.count();
  visits.choose(true);
  assert.equal(calls.length, 1);
  const [url, options] = calls[0];
  assert.equal(url, 'https://mc.yandex.ru/watch/123');
  assert.equal(options.credentials, 'omit');
  assert.equal(options.mode, 'cors');
  assert.equal(options.referrerPolicy, 'origin');
  assert.equal(options.redirect, 'error');
  page().count();
  assert.equal(calls.length, 2);
  visits.choose(false);
  assert.ok(options.signal.aborted);
  page().count();
  assert.equal(calls.length, 2);
});

test('local preview resets on reload, never counts and leaves saved consent untouched', t => {
  const { values, calls } = browser(t);
  const saved = JSON.stringify({ allowed: true, time: Date.now() });
  values.set('deus.visits.v1', saved);
  for (const id of [undefined, '123']) {
    const preview = visitCounter(id, 'ru', true);
    assert.equal(preview.available, true);
    assert.equal(preview.choice(), undefined);
    preview.count();
    for (const allowed of [true, false]) {
      assert.equal(preview.choose(allowed), true);
      assert.equal(preview.choice(), allowed);
      preview.count();
    }
    assert.equal(visitCounter(id, 'ru', true).choice(), undefined);
    assert.equal(visitCounter(id, 'en', true).available, false);
  }
  assert.equal(calls.length, 0);
  assert.deepEqual([...values], [['deus.visits.v1', saved]]);
});

test('invalid, future or expired consent never allows a request', t => {
  const { values, calls } = browser(t);
  const visits = visitCounter('123', 'ru');
  const now = Date.now();
  t.mock.method(Date, 'now', () => now);
  for (const raw of ['invalid', 'null', '{}', '{"allowed":1}', ...[now + 1, now - 180 * 86400000].map(time =>
    JSON.stringify({ allowed: true, time }))]) {
    values.set(visits.preference, raw);
    visits.count();
  }
  assert.equal(calls.length, 0);
});

test('analytics is off in other locales, unconfigured builds and blocked storage', t => {
  const { values, calls } = browser(t);
  const visits = visitCounter('123', 'ru');
  values.set(visits.preference, JSON.stringify({ allowed: true, time: Date.now() }));
  for (const counter of [visitCounter('123','zh'), visitCounter('123','en'), visitCounter(undefined,'ru')]) {
    assert.equal(counter.available, false);
    counter.count();
    assert.equal(counter.choose(true), false);
  }
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw Error('blocked'); } });
  assert.equal(visits.choose(true), false);
  visits.count();
  assert.equal(clearGameData(), false);
  assert.equal(calls.length, 0);
});

test('erasing game data removes consent, old language and audio settings but preserves unrelated keys', t => {
  const { values, calls } = browser(t);
  for (const key of gameKeys) values.set(key, 'true');
  values.set('deus.other', 'keep');
  const visits = visitCounter('123', 'ru');
  values.set(visits.preference, JSON.stringify({ allowed: true, time: Date.now() }));
  assert.ok(clearGameData());
  assert.deepEqual([...values], [['deus.other', 'keep']]);
  visits.count();
  assert.equal(calls.length, 0);
});
