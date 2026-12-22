import test from 'node:test';
import assert from 'node:assert/strict';
import { clearLegacyVisitPreference, clearGameData, gameKeys } from '../src/privacy.ts';

function mockStorage(t, storage) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  });
}

test('retiring the counter removes only its old preference, even after consent', t => {
  const values = new Map(gameKeys.map(key => [key, 'keep']));
  values.set('deus.visits.v1', JSON.stringify({ allowed: true, time: Date.now() }));
  values.set('deus.other', 'keep');
  const expected = new Map(values);
  expected.delete('deus.visits.v1');
  mockStorage(t, { removeItem: key => values.delete(key) });
  clearLegacyVisitPreference();
  clearLegacyVisitPreference();
  assert.deepEqual(values, expected);
});

test('blocked storage does not prevent startup or falsely confirm erasure', t => {
  mockStorage(t, { removeItem() { throw new Error('Storage disabled'); } });
  assert.doesNotThrow(clearLegacyVisitPreference);
  assert.equal(clearGameData(), false);
});

test('erasing game data removes old preferences and preserves unrelated keys', t => {
  const values = new Map(gameKeys.map(key => [key, 'true']));
  values.set('deus.other', 'keep');
  mockStorage(t, { removeItem: key => values.delete(key) });
  assert.ok(clearGameData());
  assert.deepEqual([...values], [['deus.other', 'keep']]);
});
