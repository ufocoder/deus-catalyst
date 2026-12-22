import { readFileSync } from 'node:fs';
import { splitPrompt } from '../src/presentation.ts';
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

function checkTranslation(source, target, path) {
  if (typeof source === 'string') {
    assert.equal(typeof target, 'string', path);
    if (source.trim()) assert.ok(target.trim(), path);
    assert.doesNotMatch(target, /[\p{Script=Cyrillic}▁\uFFFD]/u, path);
    const slots = text => (text.match(/\{\w+\}/g) ?? []).sort();
    assert.deepEqual(slots(target), slots(source), path);
    return;
  }
  if (source === null || typeof source !== 'object') return assert.equal(target, source, path);
  assert.equal(Array.isArray(target), Array.isArray(source), path);
  assert.deepEqual(Object.keys(target).sort(), Object.keys(source).sort(), path);
  for (const key of Object.keys(source)) checkTranslation(source[key], target[key], path + '.' + key);
}

for (const language of ['en', 'zh']) {
  test(language + ' covers all game and discovery text with matching slots', () => {
    const load = path => JSON.parse(readFileSync('src/locales/' + path + '.json', 'utf8'));
    const translated = load(language);
    checkTranslation(msg, translated, language);
    checkTranslation(load('hints/ru'), load('hints/' + language), 'hints');
    assert.equal(translated.prologue.storage.language, language);
    for (const group of [translated.forms, translated.tabs, translated.traits]) {
      assert.equal(new Set(Object.values(group)).size, Object.keys(group).length);
    }
  });
}

test('splitPrompt recognizes Chinese punctuation with no space', () => {
  assert.deepEqual(splitPrompt('星球开始冷却。你会怎么做？'), { story: '星球开始冷却。', question: '你会怎么做？' });
});
