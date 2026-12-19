import assert from 'node:assert/strict';
import test from 'node:test';
import { eventName, formatText, msg } from '../src/locales/index.ts';

test('named slots can repeat and change order without interpreting inserted text', () => {
  assert.equal(
    formatText('{count} · {title} ({count})', { title: '{count}', count: 0 }),
    '0 · {count} (0)',
  );
});

test('journal and observation use the same event prefix', () => {
  const title = msg.journal.eventPrefix + ' шторм';
  assert.equal(eventName(title), 'шторм');
  assert.equal(eventName(title, true), 'Шторм');
  assert.equal(eventName('Первый шторм'), 'Первый шторм');
});

test('labels used to identify forms, traits and tabs remain distinct within each group', () => {
  for (const group of [msg.forms, msg.traits, msg.tabs]) {
    const labels = Object.values(group);
    assert.equal(new Set(labels).size, labels.length);
  }
});
