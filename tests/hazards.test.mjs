import test from 'node:test';
import assert from 'node:assert/strict';
import { observationHazard } from '../src/game/observation.ts';
import { turnScene } from '../src/game/turnScene.ts';
import { splitPrompt } from '../src/presentation.ts';
import { planetRoutes } from '../src/scenarios/chemistry.ts';
import { evolutionRoutes } from '../src/scenarios/evolution.ts';
import { generateWorld, orbitalEvent, systemAt } from '../src/world.ts';
import { debrisPoint, drawDebris, drawEscape, floodLevel, iceFront } from '../src/render/orbitalHazards.ts';
import { drawImpurities, pullCell } from '../src/render/cellHazards.ts';

test('описание события совпадает с условием задачи на всех планетах и сохраняет эффекты вариантов', () => {
  const origin = generateWorld(() => .5);
  for (const body of origin.candidates) {
    for (const [episode, route] of [[1, planetRoutes[body.kind]], [2, evolutionRoutes[body.kind]]]) {
      for (const [i, step] of route.entries()) {
        const world = systemAt({ ...origin, ...body }, episode === 1 ? i : 25 + i);
        const scene = turnScene(step, world, episode, i, [0, 0]);
        if (step.hazard || step.era) assert.ok(scene);
        if (!scene) continue;
        const prompt = splitPrompt(scene.step.text);
        assert.ok(scene.title && scene.story);
        assert.equal(prompt.story, scene.story);
        assert.ok(prompt.question.endsWith('?'));
        assert.deepEqual(scene.step.choices.map(c => c.effect), step.choices.map(c => c.effect));
      }
    }
  }
});

test('приливы меняют решения на планете, даже если на том же ходу есть новости системы', () => {
  const origin = generateWorld(() => .5);
  for (const kind of ['rocky', 'icy', 'giant']) {
    const step = planetRoutes[kind][5];
    const planet = { ...systemAt(origin, 5), kind, events: ['Новая планета'] };
    const scene = tide => turnScene(step, { ...planet, tide }, 1, 5, []);
    assert.equal(scene(.6).danger, false);
    const strong = scene(1.5);
    assert.equal(strong.tab, 'planet');
    assert.equal(strong.danger, true);
    assert.match(strong.story, /приливы/);
    assert.doesNotMatch(strong.story, /Новая планета/);
    assert.notEqual(strong.step.choices[2].note, scene(.6).step.choices[2].note);
    assert.equal(turnScene(step, { ...planet, moons: [] }, 1, 5, []), undefined);
  }
});

test('эффекты привязаны к событиям на всех маршрутах эволюции', () => {
  for (const route of Object.values(evolutionRoutes)) {
    const scenes = route.flatMap((step) => {
      const scene = observationHazard(step);
      return scene ? [[step.title, scene.effect, scene.tab]] : [];
    });
    assert.deepEqual(scenes, [
      ['Граница клетки', 'impurities', 'cell'],
      ['Соседняя линия', 'competition', 'cell'],
      ['Общая граница', 'predator', 'cell'],
      ['Восстановление', 'tear', 'cell'],
      ['Смена климата', 'freeze', 'planet'],
      ['Болезни', 'epidemic', 'creature'],
    ]);
    const climate = route.find((step) => step.hazard === 'freeze');
    assert.equal(observationHazard(climate, { danger: true }).tab, 'planet');
  }
});

test('при появлении конкурентов или хищника предупреждение остаётся на клетке', () => {
  for (const [effect, title] of [['competition', 'Конкуренция за пищу'], ['predator', 'Нападение хищника']]) {
    const step = evolutionRoutes.rocky.find(s => s.hazard === effect);
    const event = observationHazard(step, { danger: true, debris: true });
    assert.deepEqual(event, { effect, title, tab: 'cell' });
  }
});

test('газовый гигант отводит обломки или направляет их к планете', () => {
  const origin = generateWorld(() => 0.5);
  for (const scattering of [-1, 1]) {
    const world = systemAt({ ...origin, scattering }, 0);
    const scene = observationHazard({}, orbitalEvent(world, 0));
    if (scattering < 0) assert.equal(scene, undefined);
    else assert.deepEqual([scene.effect, scene.tab], ['debris', 'star']);
  }
});

test('угроза перегрева не вызывает утечку газов или оледенение', () => {
  const scene = (warning) => observationHazard({}, undefined, warning);
  assert.equal(scene({ title: 'Перегрев', freeze: false }), undefined);
  assert.equal(scene({ escape: true }).effect, 'escape');
  assert.equal(scene({ freeze: true }).effect, 'freeze');
});

test('обломки огибают звезду и достигают фактической орбиты игрока', () => {
  const giant = [132, 0];
  for (const home of [
    [0, 76],
    [-52, 0],
    [99, 0],
    [0, -180],
  ]) {
    for (const spread of [-0.5, 0, 0.5]) {
      const point = (v) => debrisPoint(0, 0, giant, home, v, spread);
      const distance = v => Math.hypot(point(v)[0] - giant[0], point(v)[1] - giant[1]);
      assert.ok(distance(0) > distance(.3));
      assert.ok(distance(.3) > 14);
      assert.ok(distance(.5) > distance(.3));
      const [x, y] = point(1);
      assert.ok(Math.hypot(x - home[0], y - home[1]) < 1e-6);
      for (let k = 0; k < 100; k++) assert.ok(Math.hypot(...point(k / 100)) > 45);
    }
  }
});

test('эффекты сохраняют контекст рисования на протяжении цикла', () => {
  const stack = [];
  let drawn = 0;
  const c = {
    canvas: { width: 260, height: 180 },
    globalAlpha: 1,
    save() {
      stack.push(this.globalAlpha);
    },
    restore() {
      this.globalAlpha = stack.pop();
    },
    createRadialGradient: () => ({ addColorStop() {} }),
    fillRect(...args) {
      assert.ok(args.every(Number.isFinite));
      assert.ok(this.globalAlpha >= 0 && this.globalAlpha <= 1);
      if (this.globalAlpha > 0) drawn++;
    },
  };
  for (const t of [0, 0.5, 2, 4.5, 7, 1800]) {
    for (const draw of [
      () => drawEscape(c, 56, t),
      () => drawDebris(c, [232, 15], [72, 91], t),
      () => drawImpurities(c, 90, 90, (a) => 52 + Math.sin(a * 3), t),
      () => pullCell(c, 133, 90, 16, t),
    ]) {
      drawn = 0;
      draw();
      assert.ok(drawn > 0);
      assert.equal(c.globalAlpha, 1);
      assert.equal(stack.length, 0);
    }
  }
});

test('лёд нарастает от полюсов один раз и сохраняется до конца события', () => {
  assert.ok(iceFront(0) > iceFront(2));
  assert.ok(iceFront(2) > iceFront(4));
  for (const t of [5, 10, 30, Infinity]) assert.equal(iceFront(t), iceFront(4));
});

test('Вода постепенно затапливает низины и остаётся на пиковом уровне', () => {
  for (const water of [.2, .5, .65]) {
    assert.equal(floodLevel(water, 0), water);
    assert.ok(floodLevel(water, 2) > water);
    assert.ok(floodLevel(water, 2) < floodLevel(water, 4.5));
    assert.equal(floodLevel(water, 4.5), floodLevel(water, Infinity));
  }
});
