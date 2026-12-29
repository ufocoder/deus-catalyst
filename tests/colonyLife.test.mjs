import test from 'node:test';
import assert from 'node:assert/strict';
import { adaptedStep } from '../src/game/adaptations.ts';
import { evolutionRoutes } from '../src/scenarios/evolution.ts';
import { motionCaption } from '../src/game/colonyMotion.ts';
import { motionFrame, paintMotion } from '../src/render/colonyMotion.ts';
import { feedingDistance } from '../src/render/colonyFeeding.ts';

test('Размер колонии меняет объяснение диффузии на всех планетах и сохраняет варианты ответа', () => {
  for (const route of Object.values(evolutionRoutes)) {
    const path = Array(16).fill(0);
    const step = route[16];
    const variants = new Set();
    for (const size of [0, 1, 2, -1]) {
      path[13] = size;
      const result = adaptedStep(step, path);
      variants.add(result.text);
      assert.equal(result.choices, step.choices);
    }
    assert.equal(variants.size, 4);
  }
});

test('Клетка, которая перестала делиться пищей, удерживает её на краю', () => {
  assert.ok(feedingDistance(1, -1, 0, 1) > feedingDistance(1, -1, 1, 1));
  assert.ok(feedingDistance(1, 0, 0, 1) < feedingDistance(1, 2, 0, 1));
  assert.notEqual(feedingDistance(1, 1, 0, 1), feedingDistance(1, 1, 0, 4));
});

test('Волна переходит к соседям, поворот асимметричен, дрейф не вызывает сокращений', () => {
  assert.equal(motionFrame(0, .6).ring[0].pulse, 1);
  assert.equal(motionFrame(0, 1.08).ring[2].pulse, 1);
  assert.ok(motionFrame(1, 4).turn < 0);
  assert.equal(motionFrame(1, 1.65).ring.filter(c => c.pulse > .5).length, 3);
  assert.ok(motionFrame(2, 3).ring.every(c => c.pulse === 0));
  const ctx = { save() {}, restore() {}, createRadialGradient: () => ({ addColorStop() {} }),
    fillRect(...rect) { assert.ok(rect.every(Number.isFinite)); } };
  for (const choice of [0,1,2]) {
    assert.equal(motionCaption(choice).length, 3);
    for (const t of [0,1.65,3,5.9]) paintMotion(ctx, Array(25).fill(0), choice, t);
  }
});
