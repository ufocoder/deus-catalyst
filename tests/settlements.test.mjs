import test from 'node:test';
import assert from 'node:assert/strict';
import { settlementPlan } from '../src/game/settlements.ts';
import { generateWorld, systemAt } from '../src/world.ts';

const world = generateWorld(() => 0.5);
for (const medium of ['water', 'land', 'ice', 'air']) {
  test('Поселения и места обитания — ' + medium, () => {
    const biology = Array(54).fill(0);
    if (medium === 'land') biology[27] = 2;
    const places = new Set();
    for (let terrainSeed = 0; terrainSeed < 500; terrainSeed++) {
      const w = {
        ...world,
        kind: medium === 'ice' ? 'icy' : medium === 'air' ? 'giant' : 'rocky',
        terrainSeed,
        water: 1,
        volcanism: 1,
      };
      const plan = settlementPlan(w, biology);
      assert.equal(plan.medium, medium);
      assert.deepEqual(settlementPlan(systemAt(w, 0), biology), plan);
      places.add(plan.place + ' / ' + plan.architecture);
      const dry = settlementPlan({ ...w, water: 0, volcanism: 0 }, biology);
      assert.doesNotMatch(dry.place, /Речная долина|источники|ключи/);
    }
    assert.equal(places.size, 16);
  });
}
