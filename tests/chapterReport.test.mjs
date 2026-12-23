import test from 'node:test';
import assert from 'node:assert/strict';
import { chapterReport, mindReport } from '../src/game/chapterReport.ts';
import { msg } from '../src/locales/index.ts';
import { traits } from '../src/game/community.ts';
import { resources } from '../src/game/foundation.ts';

const mind = {
  peoples: [{ id: 'singers', discovery: 2, camp: 26, city: 42, future: 58, orbit: false }],
};
const state = { scores: [40, 50, 60, 70], choices: [] };
const step = { title: 'Event' };
const turn = {
  label: 'Decision',
  note: 'Outcome.',
  duration: 0.02,
  next: { scores: [45, 49, 60, 68], choices: [1] },
};

test('the journal and the last turn show the same news at the end of each decision', () => {
  const notes = new Set();
  for (const episode of [5, 6, 7]) {
    const { entry, record } = chapterReport(mind, { episode, state, step, turn, length: 11 });
    assert.ok(entry.note.startsWith(turn.note + ' '));
    notes.add(entry.note);
    assert.equal(record.text, 'Event · Decision — ' + entry.note);
    assert.equal(record.milestone, 'decision');
    assert.equal(record.loss, undefined);
    assert.deepEqual(entry.deltas, [5, -1, 0, -2]);
    assert.equal(entry.changes[0], (episode === 5 ? traits : resources)[0] + ' 40 → 45');
  }
  assert.equal(notes.size, 3);
});

test('a failed decision reports the loss without later news or offsetting gains', () => {
  const { entry, record } = chapterReport(mind, {
    episode: 6, state, step: { ...step, danger: 'Storm' },
    turn: { ...turn, failure: 'Defeat', early: true, advice: 'Advice' },
  });
  assert.equal(entry.note, turn.note);
  assert.equal(entry.early, true);
  assert.equal(entry.advice, 'Advice');
  assert.equal(record.disaster, 'Storm');
  assert.equal(record.loss, 3);
});

test('regrouping is logged separately and only the opening and final decisions mark the last chapter', () => {
  for (const index of [0, 1, 2]) {
    const { record } = chapterReport(mind, {
      episode: 7, length: 3, state: { ...state, choices: Array(index).fill(0) },
      step: { ...step, danger: 'Storm' },
      turn: { ...turn, warning: 'Fallback', next: { ...turn.next, choices: Array(index + 1).fill(0) } },
    });
    assert.equal(record.disaster, msg.regroup.title);
    assert.equal(record.legacy, 'Fallback');
    assert.equal(record.loss, 3);
    assert.equal(record.milestone, index === 1 ? undefined : 'decision');
  }
});

test('Урок разума сохраняет подсказку предков, последствия и выбранный режим наблюдения', () => {
  const step = { title: 'Первые знаки', legacy: { response: 1, note: 'Память стаи' } };
  const lesson = { ...turn, risks: [], outcome: 'Знак понятен.', support: 'Соседи помогли.' };
  const { entry, record } = mindReport({ state, step, turn: lesson, length: 1 });
  assert.equal(entry.note, lesson.support);
  assert.equal(entry.mode, msg.tabs.creature);
  assert.deepEqual(entry.deltas, [5, -1, 0, -2]);
  assert.equal(record.legacy, step.legacy.note);
  assert.equal(record.milestone, 'decision');
  assert.ok(record.text.endsWith(lesson.outcome + '. ' + lesson.support));
});
