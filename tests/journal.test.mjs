import test from 'node:test';
import assert from 'node:assert/strict';
import { formatText, msg } from '../src/locales/index.ts';
import { journalChapters, evolutionMilestone, cityDisaster, evolutionDisaster, journalAge, journalEntry, mindDisaster } from '../src/game/journal.ts';

test('journal separates decisions from their consequences', () => {
  assert.deepEqual(journalEntry('Пояс облаков · В отдельных вихрях — Органика +5 · Устойчивость -12'),
    { event: 'Пояс облаков', action: 'В отдельных вихрях' });
  assert.deepEqual(journalEntry('Событие: комета · Пройти вдали от планеты — Комета пролетела мимо.'),
    { event: 'комета', action: 'Пройти вдали от планеты' });
});

test('В старом журнале уход ледяной планеты попадает в катастрофы, появление планеты нет', () => {
  const entries = [msg.world.outerPlanet, msg.world.encounter].map(event =>
    ({ text: formatText(msg.createGame.system, { event }) }));
  const [chapter] = journalChapters(entries, 'disaster');
  assert.deepEqual(chapter.items, [{ ...entries[1], disaster: msg.hazards.catastrophe }]);
  assert.equal(entries[1].disaster, undefined);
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
  assert.equal(cityDisaster(undefined, msg.cities.blackout.blackout), msg.cities.blackout.blackout);
  assert.equal(cityDisaster('disaster'), 'Катастрофа');
});

test('Журнал группирует записи старых и новых партий без повторов и пустых глав', () => {
  const cell = { text: 'Первая клетка', milestone: 'evolution' };
  const choice = { text: 'Общее убежище', disaster: 'Удар кометы', milestone: 'decision' };
  const history = [
    cell, { text: msg.createGame.chapter.cells }, { text: 'Деление' },
    { text: 'Переведённый заголовок', chapter: 'creatures' }, choice,
  ];
  const all = journalChapters(history, 'all');
  assert.equal(all.length, 3);
  assert.equal(all[2].title, msg.missions.creatures.title);
  assert.deepEqual(all.flatMap(group => group.items), [cell, history[2], choice]);
  assert.deepEqual(journalChapters(history, 'disaster'), [all[2]]);
  assert.deepEqual(journalChapters(history, 'decision'), [all[2]]);
  assert.deepEqual(journalChapters(history, 'evolution'), [all[0]]);
  assert.deepEqual(journalChapters([cell], 'disaster'), []);
  assert.equal(journalChapters([choice], 'all', true)[0].title, msg.journalView.nova);
});

test('Журнал отличает развитие тела и встречи с соседями от обычных ходов', () => {
  assert.equal(evolutionMilestone({}, 1, 21), 'evolution');
  assert.equal(evolutionMilestone({ chapter: 2 }, 2, 10), 'evolution');
  assert.equal(evolutionMilestone({ chapter: 3 }, 2, 37), 'evolution');
  assert.equal(evolutionMilestone({ chapter: 3, discovers: 'weavers' }, 2, 34), 'decision');
  assert.equal(evolutionMilestone({}, 1, 0), undefined);
});

test('Угрозы клеткам попадают в раздел катастроф с названием события', () => {
  for (const hazard of ['predator', 'tear', 'impurities', 'competition'])
    assert.equal(evolutionDisaster({ hazard }), msg.hazards[hazard]);
});
