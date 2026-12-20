import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, campaign, founding } from '../src/society.ts';
import { cityName, cityPlan, isHighTechCity, settlementPlan } from '../src/game/settlements.ts';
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

test('Окраска звезды меняется при выходе на сушу, родовые отметины сохраняются', async () => {
  const { appearance } = await import('../src/render/appearance.ts');
  const home = { ...world, kind: 'rocky', water: 1, gravity: 8, terrainSeed: 15 };
  const state = { home, biology: [0, 0, 0, 1], chemistry: [], stage: 5 };
  const sea = appearance(state);
  assert.deepEqual(appearance({ ...state, stage: 6 }), sea);
  const biology = [...state.biology];
  biology[27] = 3;
  const land = appearance({ ...state, biology, stage: 6 });
  assert.equal(sea.env, 'water');
  assert.equal(land.env, 'land');
  assert.notDeepEqual(sea.colors, land.colors);
  assert.equal(sea.pigment, land.pigment);
  assert.deepEqual(land, appearance({ ...state, biology, stage: 10 }));
});

test('Город сохраняет местность первого поселения и учитывает среду вида', () => {
  const home = { ...world, kind: 'rocky', water: 1, gravity: 8, volcanism: 1 };
  const aquatic = [1, 1, 1, 0];
  const walker = Array(29).fill(0);
  walker[27] = 2;
  const glider = [...walker];
  glider[27] = 1;
  const seen = new Set();
  for (let terrainSeed = 0; terrainSeed < 50; terrainSeed++) {
    const w = { ...home, terrainSeed };
    assert.equal(cityPlan(w, aquatic).site, 'water');
    assert.equal(cityPlan(w, glider).site, 'air');
    assert.equal(cityPlan({ ...w, kind: 'giant' }, walker).site, 'air');
    assert.equal(cityPlan({ ...w, kind: 'icy' }, walker).site, 'water');
    const { site, ...plan } = cityPlan(systemAt(w, 70), walker);
    assert.deepEqual(plan, settlementPlan(w, walker));
    assert.equal(site, ['Красные скалы', 'Каменные шпили'].includes(plan.place) ? 'mountain' : 'land');
    seen.add(site);
  }
  assert.equal(seen.size, 2);
});

test('Подводная плавка требует больше энергии, остальные эффекты не зависят от места', () => {
  const w = systemAt({ ...world, kind: 'rocky' }, 50);
  const effects = (story) => story.map((step) => step.options.map((option) => option[1]));
  for (const [site, expected] of [
    ['water', 'на дне моря'],
    ['air', 'в тихом поясе облаков'],
    ['mountain', 'на уступах над ущельем'],
    ['land', 'у опушки леса'],
  ]) {
    const story = campaign(w, undefined, 'union', site);
    assert.ok(story[3].story.includes(expected));
    const expectedEffects = effects(campaign(w));
    if (site === 'water') {
      assert.ok(story[3].legacy.includes('печи'));
      expectedEffects[3][1][4] -= 3;
    }
    assert.deepEqual(effects(story), expectedEffects);
  }
});

test('Хай-тек выбирается при основании города и сохраняется после следующих решений', () => {
  const w = systemAt(world, 50);
  for (const site of ['land', 'air', 'water', 'mountain']) {
    for (const course of ['union', 'partners', 'alone']) {
      const story = campaign(w, undefined, course, site);
      const start = { ...founding(80, 65, true), course, path: [0, 0, 0] };
      assert.equal(isHighTechCity(start.path), false);
      assert.match(story[3].options[3][0], /хай-тек/);
      for (const index of [0, 1, 2, 3]) {
        const first = advance(start, story[3], index);
        const next = advance(first, story[4], 0);
        assert.equal(isHighTechCity(first.path), index === 3);
        assert.equal(isHighTechCity(next.path), index === 3);
        assert.equal(next.failure, undefined);
      }
    }
  }
});

test('Подпись города учитывает среду и выбранную застройку', () => {
  for (const [site, expected] of Object.entries({ water: 'Подводные', land: 'Наземные', air: 'Воздушные', mountain: 'Горные' })) {
    assert.equal(cityName(site, []), expected + ' города');
    assert.equal(cityName(site, [0, 0, 0, 1]), expected + ' промышленные города');
    assert.equal(cityName(site, [0, 0, 0, 3]), 'Города в стиле хай-тек');
  }
});
