import test from 'node:test';
import assert from 'node:assert/strict';
import { chemistryOutcome, biologyFailure } from '../src/survival.ts';
import { generateWorld, systemAt } from '../src/world.ts';

const world = systemAt(generateWorld(() => 0.5), 12);
const stats = { energy: 70, stability: 45, concentration: 50, complexity: 60 };

test('Нагрев подсвечивает только нарушенные границы', () => {
  const path = [...Array(12).fill(0), 2];
  const heat = changes => chemistryOutcome(path, { ...stats, ...changes }, world);
  assert.equal(heat({}), undefined);
  assert.deepEqual(heat({ energy: 71 }).critical, ['energy']);
  assert.deepEqual(heat({ stability: 44 }).critical, ['stability']);
  assert.deepEqual(heat({ energy: 71, stability: 44 }).critical, ['energy', 'stability']);
});

test('Ошибки прежних решений не помечают нормальные шкалы', () => {
  const path = [...Array(13).fill(0), 1, 1];
  assert.deepEqual(chemistryOutcome(path, stats, world).critical, []);
});

test('Для восстановления вида проверяются сразу несколько шкал', () => {
  const population = { vitality: 27, mutability: 30, ecosystem: 29, intellect: 50 };
  assert.deepEqual(biologyFailure([0], population, 5, 4).critical, ['ecosystem', 'vitality']);
});

test('Голод на газовом гиганте не подменяется бурей', async () => {
  const { cloudScene } = await import('../src/game/aftermath.ts');
  const failure = biologyFailure([0], { ecosystem: 13, vitality: 60 }, 8, 0, undefined, 'giant');
  assert.equal(cloudScene(failure.art), 'cloudFamine');
  assert.match(failure.reason, /голода/);
  assert.equal(cloudScene('climate'), 'storm');
});
