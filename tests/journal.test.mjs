import test from 'node:test';
import assert from 'node:assert/strict';
import { cityDisaster, evolutionDisaster, journalAge, journalEntry, mindDisaster } from '../src/game/journal.ts';

test('journal separates decisions from their consequences', () => {
  assert.deepEqual(journalEntry('Пояс облаков · В отдельных вихрях — Органика +5 · Устойчивость -12'),
    { event: 'Пояс облаков', action: 'В отдельных вихрях' });
  assert.deepEqual(journalEntry('Событие: комета · Пройти вдали от планеты — Комета пролетела мимо.'),
    { event: 'комета', action: 'Пройти вдали от планеты' });
});

test('journal keeps automatic events separate from player actions', () => {
  assert.deepEqual(journalEntry('Звёздная система · Звезда стала ярче.'),
    { event: 'Звёздная система · Звезда стала ярче.' });
  assert.deepEqual(journalEntry('Смешать пыль со льдом · Лёд растаял.'),
    { event: 'Углеродная пыль', action: 'Смешать пыль со льдом' });
});

test('Время в журнале различает решения даже с интервалом в десять тысяч лет', () => {
  assert.equal(journalAge(12), '12 млн лет');
  assert.equal(journalAge(1732.552000001).replace(/\s/g, ' '), '1 732,552 млн лет');
  assert.notEqual(journalAge(1732.55), journalAge(1732.56));
});

test('Отметка катастрофы зависит от события и фактического столкновения', () => {
  assert.equal(evolutionDisaster({ era: 'comet' }), undefined);
  assert.equal(evolutionDisaster({ era: 'comet' }, 'comet'), 'Удар кометы');
  assert.equal(evolutionDisaster({ era: 'eruption' }), 'Катастрофа');
  assert.equal(evolutionDisaster({ stage: 8, phase: 3 }), 'Эпидемия');
  assert.equal(mindDisaster({ event: 'visitors' }), undefined);
  assert.equal(mindDisaster({ event: 'flood' }), 'Катастрофа');
  assert.equal(mindDisaster({ scarcity: true }), 'Голод');
  assert.equal(cityDisaster('council'), undefined);
  assert.equal(cityDisaster('storm'), 'Катастрофа');
  assert.equal(cityDisaster('disaster'), 'Катастрофа');
});
