import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld, systemAt, orbitalEvent } from '../src/world.ts';
import { climateWithTides, satellites, tideLabel } from '../src/game/satellites.ts';
import { coldStress } from '../src/game/orbitalClimate.ts';
import { campaign } from '../src/society.ts';

test('Кольца и спутники сохраняются при выборе планеты и смене эпохи', () => {
  const ringStates = new Set();
  const counts = new Set();
  for (let i = 0; i < 128; i++) {
    const world = generateWorld(() => i / 128);
    for (const body of world.candidates) {
      const current = systemAt({ ...world, ...body }, 30);
      assert.equal(current.rings, body.rings);
      assert.deepEqual(current.moons, body.moons);
      if (body.kind === 'giant') {
        ringStates.add(body.rings);
        assert.equal(body.moons.length === 0, body.rings);
      } else assert.equal(body.rings, false);
      counts.add(body.moons.length);
    }
  }
  assert.deepEqual(ringStates, new Set([false, true]));
  assert.deepEqual(counts, new Set([0, 1, 2, 3, 4, 5]));
});

test('Отливы концентрируют органику, чрезмерные приливы рассеивают её', () => {
  const home = generateWorld(() => 0.5);
  const event = tide => orbitalEvent(systemAt({ ...home, ...satellites({ ...home, terrainSeed: 1 }, 1, 1), tide }, 5), 5);
  assert.ok(event(0.7).apply(2).concentration > 0);
  assert.ok(event(1.3).apply(2).concentration < 0);
  assert.deepEqual(event(1.3).apply(1), {});
});

test('Нагрев смягчает холод, проекты на спутнике доступны только при его наличии', () => {
  const home = generateWorld(() => 0.5);
  const ice = home.candidates.find(b => b.kind === 'icy');
  const cold = systemAt({ ...home, ...ice, ...satellites({ ...ice, terrainSeed: 0 }, 2, 0.25), volcanism: 0 }, 0);
  const hot = { ...cold, ...satellites({ ...ice, terrainSeed: 1 }, 2, 0.25), tidalHeat: true };
  assert.ok(coldStress(hot) < coldStress(cold));
  for (const i of [9, 11]) assert.equal(campaign(hot)[i].options.length, campaign(cold)[i].options.length + 1);
});

test('Масса и близость к звезде ограничивают число крупных спутников', () => {
  for (const [mass, distance, limit] of [[0.3, 1, 1], [1, 1, 2], [1.6, 1.3, 3], [1.6, 0.68, 1]]) {
    const counts = new Set();
    for (let terrainSeed = 0; terrainSeed < 100; terrainSeed++) {
      const host = { kind: 'rocky', mass: mass * 5.972e24, terrainSeed };
      const { moons } = satellites(host, distance, 1 / distance ** 2);
      assert.ok(moons.every(m => !m.ice));
      counts.add(moons.length);
      for (let i = 1; i < moons.length; i++) {
        const inner = moons[i - 1], outer = moons[i];
        assert.ok(inner.distance * (1 + inner.eccentricity) < outer.distance * (1 - outer.eccentricity));
      }
    }
    assert.equal(Math.max(...counts), limit);
    assert.ok(counts.has(0));
  }
});

test('Ледяные спутники встречаются у холодных миров и отсутствуют при сильном нагреве', () => {
  for (const kind of ['icy', 'giant']) {
    let frozen = 0, total = 0;
    for (let terrainSeed = 0; terrainSeed < 100; terrainSeed++) {
      const host = { kind, mass: 6e24, terrainSeed };
      const cold = satellites(host, 2, 0.25);
      const warm = satellites(host, 1, 1);
      assert.ok(warm.moons.every(m => !m.ice));
      frozen += cold.moons.filter(m => m.ice).length;
      total += cold.moons.length;
    }
    assert.ok(frozen > 0 && frozen < total);
    if (kind === 'icy') assert.ok(frozen > total / 2);
  }
});

test('Сила приливов в характеристиках соответствует игровым порогам', () => {
  assert.deepEqual(
    [0, 0.34, 0.35, 1.1, 1.11].map(tideLabel),
    ['Нет', 'Слабые', 'Умеренные', 'Умеренные', 'Сильные'],
  );
});

test('Описание климата не повторяет событие о приливах', () => {
  const world = { ...systemAt(generateWorld(() => 0.5), 5), kind: 'rocky', moons: [{}], tide: 1.3 };
  const climate = { summary: 'Вода остаётся жидкой.' };
  const event = orbitalEvent(world, 5);
  assert.match(climateWithTides(world, climate), /жидкой воды, но сильные приливы/);
  assert.equal(climateWithTides(world, climate, event.tidal), climate.summary);
  assert.equal(climateWithTides({ ...world, moons: [] }, climate), climate.summary);
  assert.match(climateWithTides(world, { risk: 'heat', summary: 'Вода испаряется.' }), /^Вода испаряется\./);
});
