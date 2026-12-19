import test from 'node:test';
import assert from 'node:assert/strict';
import { foundationStrategy } from '../src/game/preview.ts';
import { firstSettlement, foundationStory, settle, foundationBonuses, foundationGoal } from '../src/game/foundation.ts';
import { founding } from '../src/society.ts';
import { readProgress, saveProgress } from '../src/game/progress.ts';

const mind = { scores: [50, 50, 50, 50], singers: 0, weavers: 0 };
const story = foundationStory('water', mind);

test('Навыки предков определяют старт, союзники делятся ремеслом', () => {
  const ally = { ...mind, scores: [60, 65, 70, 75], singers: 8 };
  assert.deepEqual(firstSettlement(ally).scores, [40, 37, 38, 39]);
  const state = { scores: [50, 50, 50, 50], choices: Array(6).fill(0) };
  const workshop = m => settle(state, foundationStory('land', m), 0).next.scores[1];
  assert.equal(workshop(ally), workshop(mind) + 5);
  assert.equal(workshop({ ...ally, isolated: true }), workshop(mind));
});

test('Все среды позволяют основать цивилизацию с каждым договором', () => {
  for (const medium of ['ice', 'water', 'land', 'air']) {
    const route = foundationStory(medium, { ...mind, isolated: true });
    assert.equal(route.length, foundationStrategy.length);
    assert.equal(new Set(route.map(s => s.question)).size, route.length);
    assert.doesNotMatch(JSON.stringify(route), /Свистуны|Сетепряды/);
    let state = firstSettlement(mind);
    for (const key of foundationStrategy.slice(0, -1)) {
      const turn = settle(state, route, +key - 1);
      assert.equal(turn.failure, undefined);
      assert.equal(turn.duration, .01);
      state = turn.next;
    }
    const before = founding(75, 50, false, mind);
    const outcomes = [0, 1, 2].map(choice => {
      const { next, failure } = settle(state, route, choice);
      assert.equal(failure, undefined);
      assert.ok(next.scores.every(n => n >= foundationGoal));
      const levels = founding(75, 50, false, mind, next).levels;
      assert.deepEqual(levels.map((v, i) => v - before.levels[i]), foundationBonuses(next));
      return levels.join(',');
    });
    assert.equal(new Set(outcomes).size, 3);
    assert.match(settle(state, route, 3).failure, /договор/);
  }
});

test('Запасные пути, малые склады и записи защищают от разных кризисов', () => {
  for (const [index, resource] of [[3, 0], [7, 2], [11, 3]]) {
    const state = { scores: [50,50,50,50], choices: Array(index).fill(0) };
    const previous = structuredClone(state);
    const missed = settle(state, story, 0);
    assert.deepEqual(state, previous);
    const protectedTurn = settle({ ...state, choices: Array(index).fill(1) }, story, 0);
    assert.equal(protectedTurn.next.scores[resource] - missed.next.scores[resource], 8);
    assert.notEqual(protectedTurn.note, missed.note);
  }
});

test('Ожидание расходует время, истощение и нехватка показателей приводят к поражению', () => {
  const wait = settle({ scores: [3,20,20,20], choices: [] }, story, 3);
  assert.equal(wait.duration, .013);
  assert.match(wait.failure, /Склады/);
  const end = settle({ scores: [60,40,60,60], choices: Array(story.length-1).fill(0) }, story, 0);
  assert.deepEqual(end.risks, [1]);
  assert.match(end.failure, /Ремёсла/);
});

test('Старые поселения и космические проекты получают номера 6 и 7 без потери решений', () => {
  let saved;
  globalThis.localStorage = { setItem: (_, data) => saved = data, getItem: () => saved };
  try {
    const foundation = settle(firstSettlement(mind), story, 1).next;
    const data = { screen:'foundation', episode:2, splitBiology:true, checkpoint:{number:5,stats:{}},
      stats:{}, history:[], lineage:[], age:12, decisions:[], biology:[], foundation, heritage:mind,
      origin:{star:{}, forecast:{planets:new Map()}} };
    saveProgress(data);
    assert.deepEqual(readProgress(), { ...data, checkpoint: { number: 6, stats: {} } });
    for (const screen of ['civilization','stranded']) {
      saveProgress({ ...data, screen, goal:5, foundation:undefined });
      const migrated = readProgress();
      assert.equal(migrated.checkpoint.number,7);
      assert.equal(migrated.goal,7);
      assert.equal(migrated.foundation, undefined);
      saveProgress(migrated);
      assert.deepEqual(readProgress(),migrated);
    }
  } finally { delete globalThis.localStorage; }
});
