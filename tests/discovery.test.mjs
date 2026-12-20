import test from 'node:test';
import assert from 'node:assert/strict';
import { chemistryStrategy, discoversLife, inhabitedWorld, playableSystem } from '../src/game/lifeChance.ts';
import { biosphereIds } from '../src/game/biospheres.ts';
import { canLaunch, cellStrategy } from '../src/game/flightCheck.ts';
import { initialPopulation, resolveTurn } from '../src/game/turn.ts';
import { planetRoutes } from '../src/scenarios/chemistry.ts';
import { cellTurns, evolutionRoutes } from '../src/scenarios/evolution.ts';
import { startingConditions, systemAt } from '../src/world.ts';

test('землеподобный мир можно найти с восьмого повторного поиска', () => {
  for (let i = 0; i <= 7; i++) assert.equal(discoversLife(i, () => 0), false);
  assert.equal(discoversLife(8, () => .24), true);
  assert.equal(discoversLife(13, () => .26), false);
  assert.equal(discoversLife(14, () => .99), true);
});

for (const id of biosphereIds) test('Старт с клеток или существ и путь к звёздам — ' + id, () => {
  const home = playableSystem(0, () => inhabitedWorld(id));
  assert.equal(home.biosphere, id);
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
    if (episode === 2) stats = { ...stats, ...initialPopulation(stats, id) };
    for (const [i, key] of [...strategy].entries()) {
      const world = systemAt(home, chemistry.length + biology.length, age);
      const step = route[i];
      const result = resolveTurn({ episode, step, world, stats, chemistry, biology }, step.choices[Number(key) - 1]);
      assert.ok(!result.reason, result.reason);
      age += result.elapsed;
      assert.ok(age < home.lifetime);
      ({ stats, chemistry, biology } = result);
    }
    if (episode === 1) assert.ok(canLaunch(home, { stats, age, chemistry }));
    assert.equal(chemistry.length, planetRoutes.rocky.length);
    assert.equal(biology.length, episode === 1 ? 0 : cellTurns);
  }
});
