import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld, systemAt, atmosphere } from '../src/world.ts';
import { difficulty, modelResults, lifeChance, systemChances, planetChance, playableSystem } from '../src/game/lifeChance.ts';
import { stellarStress } from '../src/game/orbitalClimate.ts';
import { stars, stellarProfile } from '../src/game/stars.ts';

const origin = generateWorld(() => 0.5);
const system = type => ({ ...origin, ...stellarProfile(stars.find(s => s.type === type), 0.9, 1) });

test('Оценка учитывает состав системы и не меняется при просмотре орбит', () => {
  const home = system('A');
  const chance = lifeChance(home);
  assert.equal(chance, lifeChance({ ...home, ...home.candidates[0] }));
  assert.notEqual(chance, lifeChance({ ...home, candidates: [home.candidates[0]] }));
  assert.equal(lifeChance(system('O')), 0);
  assert.ok(lifeChance(system('K')) > lifeChance(system('M')));
});

test('Вспышки уносят больше газа с ближних орбит, глубина защищает органику', () => {
  const near = systemAt({ ...system('M'), slot: 0 }, 4);
  const far = systemAt({ ...system('M'), slot: 2 }, 4);
  const path = [0, 0, 1, 0, 0];
  assert.ok(atmosphere(near, path).pressure < atmosphere(far, path).pressure);
  assert.ok(stellarStress(near, path).stability < stellarStress(near, [0, 0, 0, 0, 0]).stability);
});

test('Прогноз привязан к орбите выбранной планеты, включая пропуски в нумерации', () => {
  const { planets } = systemChances(origin);
  assert.equal(planets.size, origin.candidates.length);
  assert.ok(new Set(planets.values()).size > 1);
  const last = origin.candidates.at(-1);
  assert.equal(planets.get(last.slot), planetChance({ ...origin, ...last }));
  assert.equal(planetChance(system('O')), 0);
});

test('Границы сложности относятся к зарождению жизни', () => {
  assert.equal(difficulty(4.9), 'Только наблюдение');
  assert.equal(difficulty(5), 'Экстремальная сложность');
  assert.equal(difficulty(20), 'Высокая сложность');
  assert.equal(difficulty(40), 'Средняя сложность');
  assert.equal(difficulty(60), 'Средняя сложность');
  assert.equal(difficulty(60.1), 'Благоприятные условия');
});

test('Мир с шансом 5% доступен для полёта, а стартовая планета имеет минимум 20%', () => {
  let seed = 813222774;
  const home = playableSystem(0, () => generateWorld(() => (seed = seed * 16807 % 2147483647) / 2147483647));
  const { planets, selectable, average } = home.forecast;
  assert.equal(planets.get(3), 5);
  assert.ok(selectable.some(body => body.slot === 3));
  assert.ok(planets.get(home.slot) >= 20);
  assert.ok(home.candidates.some(body => body.slot === 0));
  assert.ok(selectable.every(body => planets.get(body.slot) >= 5));
  const total = selectable.reduce((sum, body) => sum + planets.get(body.slot), 0);
  assert.equal(average, Math.round(total * 10 / selectable.length) / 10);
});

test('Пустая система заменяется с сохранением наследия, сверхновая доступна отдельно', () => {
  let attempts = 0;
  const home = playableSystem(15, () => ++attempts === 1 ? { ...system('B'), lifetime: 300 } : origin);
  assert.equal(attempts, 2);
  assert.equal(home.organicBonus, 15);
  assert.ok(home.forecast.average > 0);
  const nova = playableSystem(0, () => system('O'));
  assert.equal(nova.star.type, 'O');
  assert.deepEqual(nova.forecast.selectable, nova.candidates);
});

test('Положительный шанс клетки не открывает мир без времени на полёт', () => {
  const short = systemChances(generateWorld(() => 0.9));
  assert.ok([...short.planets.values()].some(chance => chance > 20));
  assert.equal(short.selectable.length, 0);
});

test('Система только с экстремальными мирами заменяется', () => {
  let seed = 1049007430;
  const world = generateWorld(() => (seed = seed * 16807 % 2147483647) / 2147483647);
  const hard = { ...world, candidates: world.candidates.filter(body => body.slot === 1) };
  let attempts = 0;
  const result = playableSystem(0, () => ++attempts === 1 ? hard : origin);
  assert.equal(attempts, 2);
  assert.ok(result.forecast.planets.get(result.slot) >= 20);
});

test('Оценка планеты показывает число успешных проб, без округления до целого процента', () => {
  for (const [chance, count] of [[5, 50], [38.7, 387], [100, 1000]]) {
    assert.ok(modelResults(chance).includes(count + ' из 1000'));
    assert.doesNotMatch(modelResults(chance), /%|шанс/i);
  }
});
