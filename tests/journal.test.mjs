import test from 'node:test';
import assert from 'node:assert/strict';
import { journalEntry } from '../src/game/journal.ts';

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
