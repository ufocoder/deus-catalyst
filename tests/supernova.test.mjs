import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld, systemAt, startingConditions } from '../src/world.ts';
import { novaSteps, novaTurn, novaOutcome } from '../src/game/supernova.ts';
import { stellarProfile, stars } from '../src/game/stars.ts';
import { lifeChance } from '../src/game/lifeChance.ts';

const world = generateWorld(() => 0.5);
const nova = { ...world, ...stellarProfile(stars.find(s => s.type === 'O'), 0, 1) };

function play(route) {
  let age = nova.initialAge;
  let stats = startingConditions(systemAt(nova, 0));
  for (const [i, option] of route.entries()) {
    const turn = novaTurn(systemAt(nova, i, age), stats, novaSteps[i].choices[option], false);
    assert.ok(turn.timely);
    age += turn.duration;
    stats = turn.stats;
  }
  return novaOutcome(stats).bonus;
}

test('Сверхновая оставляет органику только при достаточной защите и сложности', () => {
  assert.equal(play([0, 1, 0]), 15);
  assert.equal(play([0, 0, 0]), 10);
  assert.equal(play([0, 2, 0]), 0);
  assert.equal(play([2, 0, 2]), 0);
});

test('После ожидания вспышка может прервать последнее действие', () => {
  const end = systemAt(nova, 2, nova.lifetime - 0.1);
  const stats = startingConditions(end);
  const result = novaTurn(end, stats, novaSteps[2].choices[0], false);
  assert.equal(result.timely, false);
  assert.deepEqual(result.stats, stats);
});

test('Наследие учитывается на каждой орбите и в прогнозе системы', () => {
  for (const body of world.candidates) {
    const home = { ...world, ...body };
    const start = bonus => startingConditions(systemAt({ ...home, organicBonus: bonus }, 0));
    assert.equal(start(15).concentration, start(0).concentration + 15);
  }
  assert.ok(lifeChance({ ...world, organicBonus: 15 }) > lifeChance(world));
});
