import test from 'node:test';
import assert from 'node:assert/strict';
import { statStatus } from '../src/game/indicators.ts';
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

test('Цвет шкалы зависит от цели конкретного показателя', () => {
  assert.equal(statStatus(19, 28), 'below');
  assert.equal(statStatus(36, 30), 'reached');
  assert.equal(statStatus(38, 55), 'below');
  assert.equal(statStatus(52, 32), 'reached');
  assert.equal(statStatus(12, 12), 'reached');
  assert.equal(statStatus(70, 75), 'below');
});

test('Перегрев важнее достижения цели, шкалы без отметки нейтральны', () => {
  assert.equal(statStatus(81, 28, true), 'hot');
  assert.equal(statStatus(81, 28, false), 'reached');
  assert.equal(statStatus(10), 'neutral');
  assert.equal(statStatus(90), 'neutral');
});

test('Отказ от оболочки сразу завершает этап, до вопроса о содержимом пузырьков', () => {
  const result = choice => chemistryOutcome([...Array(15).fill(0), choice], stats, world);
  for (const choice of [0, 1]) assert.equal(result(choice), undefined);
  for (const choice of [2, -1]) assert.equal(result(choice).art, 'dilute');
});
