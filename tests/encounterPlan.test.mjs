import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld } from '../src/world.ts';
import { encounterAt, nextRewardWindow, offersReserves } from '../src/game/encounterPlan.ts';
import { nextDiscovery, nextQuest } from '../src/game/rareEvents.ts';
import { reserveOutcomeCount, reserveOutcomes } from '../src/game/tradition.ts';

const world = generateWorld(() => 0.5);
const worlds = Array.from({ length: 80 }, (_, terrainSeed) => ({ ...world, terrainSeed }));
const scores = Object.freeze([20, 30, 40, 50]);

test('a memory cannot be awarded twice, including after a change of route', () => {
  for (const [episode, memory] of [[5, 'stoneArt'], [6, 'fossil']]) {
    const plan = { episode, world, memory };
    assert.equal(encounterAt(plan, 7, [], []), memory);
    const journal = [{ text: '', encounter: { episode, turn: 7, id: memory, choice: 1 } }];
    assert.equal(encounterAt(plan, 7, [], journal), undefined);
    assert.equal(encounterAt({ ...plan, memory: 'refound' }, 7, [], journal), undefined);
  }
});

test('a deferred discovery changes the forecast only for that branch', () => {
  const home = worlds.find(w => nextDiscovery(w, 4, 5) === 18);
  const plan = { world: home, episode: 4, airborne: true };
  const journal = Object.freeze([]);
  const first = nextRewardWindow(plan, 0, journal);
  assert.equal(first.at, 5);
  assert.equal(first.bonus, 10);
  assert.equal(encounterAt(plan, first.at, [], journal), 'aurora');
  assert.deepEqual(first.alternatives(scores, []), [[25, 30, 40, 50], [20, 30, 40, 55], scores]);
  const deferred = first.follow([], 2);
  assert.equal(deferred.at, 18);
  assert.equal(deferred.bonus, 6);
  assert.deepEqual(deferred.alternatives(scores, []), [[20, 36, 40, 50], [20, 30, 46, 50]]);
  assert.notDeepEqual(first.follow([], 0).alternatives(scores, []), deferred.alternatives(scores, []));
  assert.equal(deferred.follow([], 1), Infinity);
});

test('the proposed space project determines the reward before allocating reserves', () => {
  const plan = { world, episode: 7, living: false };
  const window = nextRewardWindow(plan, 19, []);
  assert.equal(window.at, 20);
  assert.equal(encounterAt(plan, 20, [], []), 'orbitalView');
  assert.equal(encounterAt(plan, 20, [], [], 'contact'), 'deepSignal');
  assert.equal(reserveOutcomeCount, 11);
  const choices = window.alternatives(scores, [], 'contact');
  assert.deepEqual(choices, [
    ...reserveOutcomes([20, 30, 40, 53], false),
    ...reserveOutcomes([23, 30, 40, 50], false),
  ]);
  assert.notDeepEqual(choices, window.alternatives(scores, []));
});

test('living paths keep two-part quests across the reserve turn and skip ordinary discoveries', () => {
  const home = worlds.find(w => nextQuest(w, 7, 0) === 3);
  const plan = { world: home, episode: 7, living: true };
  assert.equal(encounterAt(plan, 6, [], []), undefined);
  assert.equal(encounterAt(plan, 7, [], []), 'oldSun');
  const opening = nextRewardWindow(plan, 0, []);
  assert.equal(opening.at, 3);
  const results = [0, 1].map(choice => {
    const memory = opening.follow([], choice);
    assert.equal(memory.at, 7);
    assert.ok(offersReserves(plan, memory.at));
    const sequel = memory.follow([], reserveOutcomeCount - 1);
    assert.equal(sequel.at, 9);
    return sequel.alternatives(scores, []);
  });
  assert.deepEqual(results[0], [[20, 30, 43, 50], [20, 33, 40, 50]]);
  assert.deepEqual(results[1], [[20, 30, 40, 53], [20, 30, 43, 50]]);
});
