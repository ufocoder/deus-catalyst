import test from 'node:test';
import assert from 'node:assert/strict';
import { chemistryStrategy, discoversLife, inhabitedWorld, playableSystem } from '../src/game/lifeChance.ts';
import { cellStrategy } from '../src/game/flightCheck.ts';
import { initialPopulation, resolveTurn } from '../src/game/turn.ts';
import { planetRoutes } from '../src/scenarios/chemistry.ts';
import { cellTurns, evolutionRoutes } from '../src/scenarios/evolution.ts';
import { startingConditions, systemAt } from '../src/world.ts';

test('землеподобный мир можно найти с одиннадцатого повторного поиска', () => {
  for (let i = 0; i <= 10; i++) assert.equal(discoversLife(i, () => 0), false);
  assert.equal(discoversLife(11, () => .24), true);
  assert.equal(discoversLife(13, () => .26), false);
  assert.equal(discoversLife(14, () => .99), true);
});

test('на обитаемой планете можно начать с клеток или с существ', () => {
  const home = playableSystem(0, inhabitedWorld);
  assert.ok(home.inhabited);
  assert.equal(home.kind, 'rocky');
  assert.equal(home.star.type, 'G');
  assert.deepEqual(home.forecast.selectable.filter(body => body.inhabited).map(body => body.slot), [home.slot]);
  let age = home.initialAge;
  let stats = startingConditions(systemAt(home, 0));
  let chemistry = [], biology = [];
  for (const [episode, route, strategy] of [
    [1, planetRoutes.rocky, chemistryStrategy],
    [2, evolutionRoutes.rocky, cellStrategy],
  ]) {
    if (episode === 2) stats = { ...stats, ...initialPopulation(stats) };
    for (const [i, key] of [...strategy].entries()) {
      const world = systemAt(home, chemistry.length + biology.length, age);
      const step = route[i];
      const result = resolveTurn({ episode, step, world, stats, chemistry, biology }, step.choices[Number(key) - 1]);
      assert.ok(!result.reason, result.reason);
      age += result.elapsed;
      assert.ok(age < home.lifetime);
      ({ stats, chemistry, biology } = result);
    }
    assert.equal(chemistry.length, planetRoutes.rocky.length);
    assert.equal(biology.length, episode === 1 ? 0 : cellTurns);
  }
});
