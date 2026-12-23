import test from 'node:test';
import assert from 'node:assert/strict';
import { membraneFrame, membraneRadius, senseOrder, trialAt, validTrialScore } from '../src/game/evolutionTrials.ts';
import { anatomyPath, evolutionRoutes, sensesTurn } from '../src/scenarios/evolution.ts';
import { msg } from '../src/locales/index.ts';
import { planetRoutes } from '../src/scenarios/chemistry.ts';

test('the membrane trial follows a viable compartment and cannot repeat after completion or skip', () => {
  for (const route of Object.values(planetRoutes)) assert.equal(route[15].title, msg.chemistry.membrane.title);
  for (const choice of [0, 1, 2, -1]) {
    const path = [...Array(15).fill(0), choice];
    assert.equal(trialAt(1, 16, true, path, [], []), [0, 1].includes(choice) ? 'membrane' : undefined);
    assert.equal(trialAt(1, 17, true, path, [], []), undefined);
    assert.equal(trialAt(1, 16, true, path, [], [{ trial: 'membrane' }]), undefined);
  }
});

test('each membrane reward is reachable in step mode and uses the visible particles', () => {
  const values = new Set();
  for (let i = 0; i < 20; i++) {
    const { particles, spikes, food, reward } = membraneFrame(.38 * i);
    const inside = particles.filter(p => Math.hypot(p.x, p.y) < membraneRadius);
    assert.equal(food, inside.filter(p => !p.toxic).length);
    assert.equal(spikes, inside.filter(p => p.toxic).length);
    assert.equal(reward, spikes || food < 3 ? 0 : food);
    values.add(reward);
  }
  assert.deepEqual(values, new Set([0, 3, 4, 5]));
});

test('the sensory trial follows the sensory choice on both routes', () => {
  assert.equal(evolutionRoutes.rocky[sensesTurn].title, msg.biology.senses.title);
  for (let sense = 0; sense < 3; sense++) {
    const body = anatomyPath([...Array(sensesTurn).fill(0), sense]);
    assert.equal(body[12], sense);
    const history = [{ trial: 'membrane' }];
    assert.equal(trialAt(2, sensesTurn + 1, true, [], body, history), 'senses');
    assert.equal(trialAt(2, 13, false, [], body, history), 'senses');
    assert.equal(trialAt(2, sensesTurn + 1, true, [], body, [...history, { trial: 'senses' }]), undefined);
    assert.equal(trialAt(2, sensesTurn, true, [], body, history), undefined);
  }
});

test('each sensory round contains all three objects in varying order', () => {
  const first = senseOrder(() => 0), second = senseOrder(() => .99);
  assert.notDeepEqual(first, second);
  for (const order of [first, second]) assert.deepEqual(order.sort(), ['food', 'kin', 'predator']);
});

test('Пропуск и допустимые награды зависят от мини-игры', () => {
  const points = [-1, 0, 1, 2, 3, 3.5, 4, 5, 6];
  assert.deepEqual(points.filter(n => validTrialScore('membrane', n)), [0, 3, 4, 5]);
  for (const kind of ['senses', 'lesson', 'rescue']) {
    assert.deepEqual(points.filter(n => validTrialScore(kind, n)), [0, 4]);
  }
});
