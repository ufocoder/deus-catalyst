import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld, startingConditions, systemAt } from '../src/world.ts';
import { applyMindEvents } from '../src/game/mindEvents.ts';
import { turnScene } from '../src/game/turnScene.ts';
import { planetRoutes } from '../src/scenarios/chemistry.ts';
import { evolutionRoutes } from '../src/scenarios/evolution.ts';
import { draw } from '../src/render/planet.ts';
import { weatherTransition } from '../src/render/orbitalHazards.ts';
import { drawRings } from '../src/render/satellites.ts';

const origin = generateWorld(() => .54);
function coldWorld(kind) {
  const body = origin.candidates.find(c => c.kind === kind);
  return { ...systemAt({ ...origin, ...body }, 2), flux: .05, tidalHeat: false, volcanism: 0, rings: false };
}

test('В трёх эпизодах похолодание соответствует среде планеты', () => {
  for (const [kind, title] of Object.entries({
    giant: 'Охлаждение атмосферы', icy: 'Утолщение ледяной коры', rocky: 'Оледенение',
  })) {
    const world = coldWorld(kind);
    const water = turnScene(planetRoutes[kind][2], world, 1, 2, [1, 0]);
    const route = evolutionRoutes[kind], index = route.findIndex(step => step.hazard === 'freeze');
    const climate = turnScene(route[index], world, 2, index, []);
    const lessons = [];
    applyMindEvents(lessons, kind, { disaster: 2, visitors: false });
    for (const scene of [water, climate, lessons[7]]) {
      assert.equal(scene.title, title);
      if (kind === 'giant') assert.match(scene.story, /облак|облач/);
    }
    assert.equal(water.step.title, title);
    assert.equal(climate.effect, 'freeze');
    assert.equal(lessons[7].event, 'freeze');
  }
});

test('При похолодании гигант сохраняет облачные пояса, ледяной мир закрывает трещины, каменистый остывает', () => {
  function frame(kind, time) {
    const world = coldWorld(kind);
    const pixels = [];
    const ctx = {
      save() {}, restore() {}, scale() {},
      fillRect(x, y) { pixels[y * 160 + x] = this.fillStyle; },
    };
    draw(ctx, 160, 160, [0, 0], startingConditions(world), 'origins', world,
      false, [], .41, 1, true, true, undefined, time);
    return pixels;
  }
  const ice = ['#fffaff', '#e1e6ff', '#b5c8ff', '#788bb7', '#435578'];
  const water = ['#258acf', '#1a65ad', '#204991', '#1e3268', '#191f43'];
  const lava = ['#ffdd72', '#ff9835', '#ff531c', '#db3120', '#8c1831'];
  const giant = frame('giant', Infinity);
  assert.notDeepEqual(giant, frame('giant', 0));
  assert.equal(giant.some(c => ice.includes(c)), false);
  assert.ok(frame('icy', 0).some(c => water.includes(c)));
  assert.equal(frame('icy', 4).some(c => water.includes(c)), false);
  const rocky = frame('rocky', 4);
  assert.ok(rocky.some(c => ice.includes(c)));
  assert.equal(rocky.some(c => lava.includes(c)), false);
});

test('Вихрь сужается у края гиганта, скрывается за ним и не закрашивает кольца', () => {
  const world = { ...coldWorld('giant'), rings: true };
  function frame(seconds) {
    const pixels = [];
    const ctx = {
      save() {}, restore() {}, scale() {},
      fillRect(x, y) { pixels[y * 160 + x] = this.fillStyle; },
    };
    draw(ctx, 160, 160, [0, 0], startingConditions(world), 'eruption', world,
      false, [], .41, 1, true, true, undefined, undefined, undefined, undefined, undefined, seconds);
    return pixels;
  }
  const calm = frame(undefined), front = frame(0);
  const area = pixels => pixels.filter((color, i) => color !== calm[i]).length;
  assert.ok(area(front) > 200 && area(front) < Math.PI * 42 ** 2 / 4);
  assert.ok(area(frame(42)) < area(front) / 2);
  assert.deepEqual(frame(75), calm);
  drawRings({ fillRect(x, y) { assert.equal(front[y * 160 + x], this.fillStyle); } }, 80, 80, 42, true);
});

test('Тень сохраняет полосы кольца и переходит на другую сторону при смене направления света', () => {
  function ring(light) {
    const pixels = new Map();
    const ctx = { fillRect(x, y) { pixels.set(x + ',' + y, this.fillStyle); } };
    for (const front of [true, false]) drawRings(ctx, 0, 0, 42, front, light);
    return pixels;
  }
  const left = ring([-1, 0, 0]), right = ring([1, 0, 0]);
  const shadow = new Set();
  for (const [point, color] of left) {
    const [x, y] = point.split(',').map(Number);
    assert.equal(color, right.get([-x, -y].join(',')));
    if (x > 42 && color !== right.get(point)) shadow.add(color);
  }
  assert.ok(shadow.size > 1);
});

test('Первые озёра заполняют остывшие низины до оледенения и не исчезают при выборе бассейнов', () => {
  const world = { ...coldWorld('rocky'), water: 1, volcanism: 2, pressure: .5 };
  function frame(path, progress, seconds) {
    let lava = 0, water = 0, ice = 0;
    const ctx = {
      save() {}, restore() {}, scale() {},
      fillRect() {
        if (['#ffdd72', '#ff9835', '#ff531c', '#db3120', '#8c1831'].includes(this.fillStyle)) lava++;
        if (['#258acf', '#1a65ad', '#204991', '#1e3268', '#191f43', '#76efff', '#25addc', '#2677d4', '#2a4d9d', '#292747'].includes(this.fillStyle)) water++;
        if (['#fffaff', '#e1e6ff', '#b5c8ff', '#788bb7', '#435578'].includes(this.fillStyle)) ice++;
      },
    };
    draw(ctx, 160, 160, path, startingConditions(world), 'origins', world,
      false, [], .41, progress, true, true, undefined, seconds);
    return { lava, water, ice };
  }
  assert.ok(frame([2], 0).lava > frame([2], 1).lava);
  const pools = frame([2, 0], 1, 0);
  assert.equal(pools.lava + pools.ice, 0);
  assert.ok(pools.water > 0);
  const lakes = frame([2, 0], 1, 1.5);
  assert.ok(lakes.water > pools.water);
  assert.equal(lakes.ice, 0);
  const frozen = frame([2, 0], 1, 4);
  assert.ok(frozen.ice > frame([2, 0], 1, 3).ice);
  assert.deepEqual(frame([2, 0], 1, Infinity), frozen);
  const next = frame([2, 0, 1], 0);
  assert.ok(next.ice && next.water);
});

function surfaceFrame(world, path, era, phase, progress = 1) {
  const pixels = [];
  const ctx = {
    save() {}, restore() {}, scale() {},
    fillRect(x, y) { pixels[y * 160 + x] = this.fillStyle; },
  };
  draw(ctx, 160, 160, path, startingConditions(world), era, world,
    false, [], .41, progress, true, true, undefined, phase?.frost,
    { life: false, scarred: false }, phase?.flood || undefined, undefined, undefined, phase?.ash);
  return pixels;
}

test('Смена главы сама по себе не растапливает полюса, ледяную кору и кристаллы в облаках', () => {
  const path = Array(25).fill(1);
  path[1] = 0;
  for (const kind of ['rocky', 'icy', 'giant']) {
    const world = coldWorld(kind);
    const before = surfaceFrame(world, path, 'origins');
    for (const era of ['biosphere', 'city']) {
      assert.deepEqual(surfaceFrame(world, path, era), before, kind);
    }
    const warm = surfaceFrame({ ...world, flux: 1 }, path, 'biosphere');
    assert.notDeepEqual(before, warm, kind);
  }
});

test('Выбор подлёдного океана сохраняет кору и замёрзшие трещины', () => {
  const world = coldWorld('icy');
  const frozen = surfaceFrame(world, [1, 0], 'origins', { frost: 4 });
  for (const choice of [0, 1, 2]) {
    assert.deepEqual(surfaceFrame(world, [1, 0, choice], 'origins'), frozen);
  }
  const warm = { ...world, tidalHeat: true };
  const exposed = surfaceFrame(warm, [2, 1, 1], 'biosphere');
  const sand = ['#ffe0a0', '#dfa566', '#b76d45', '#824542', '#48283c'];
  assert.equal(exposed.some(c => sand.includes(c)), false);
  assert.notDeepEqual(exposed, frozen);
});

test('После временного похолодания все три мира плавно возвращаются к своему климату', () => {
  const path = Array(25).fill(1);
  path[1] = 0;
  const freeze = weatherTransition('freeze', 10);
  const thaw = weatherTransition('clear', 16, freeze);
  for (const kind of ['rocky', 'icy', 'giant']) {
    const world = coldWorld(kind);
    const normal = surfaceFrame(world, path, 'biosphere');
    const peak = surfaceFrame(world, path, 'ice', freeze.at(16));
    assert.deepEqual(surfaceFrame(world, path, 'ice', freeze.at(10)), normal);
    assert.deepEqual(surfaceFrame(world, path, 'biosphere', thaw.at(16)), peak);
    const mid = surfaceFrame(world, path, 'biosphere', thaw.at(18));
    assert.notDeepEqual(mid, peak, kind);
    assert.notDeepEqual(mid, normal, kind);
    assert.deepEqual(surfaceFrame(world, path, 'biosphere', thaw.at(Infinity)), normal);
  }
});

test('Быстрый ответ разворачивает волну с текущего положения, повторное наблюдение не сбрасывает часы', () => {
  const flood = weatherTransition('flood', 0);
  assert.equal(weatherTransition('flood', 1, flood), flood);
  const drain = weatherTransition('clear', 1.5, flood);
  assert.deepEqual(drain.at(1.5), flood.at(1.5));
  assert.equal(drain.at(2).flood, 1);
  assert.equal(drain.at(3).flood, 0);
  const freeze = weatherTransition('freeze', 0);
  const ice = weatherTransition('ice', 2, freeze);
  assert.equal(ice.at(2).frost, 2);
  assert.equal(ice.at(4).frost, 4);
  const eruption = weatherTransition('eruption', 8, ice);
  assert.deepEqual(eruption.at(8), ice.at(8));
  assert.deepEqual(eruption.at(Infinity), { frost: 0, flood: 0, ash: 1 });
  const calm = weatherTransition('clear', 10, eruption);
  assert.deepEqual(calm.at(10), eruption.at(10));
  assert.deepEqual(calm.at(Infinity), { frost: 0, flood: 0, ash: 0 });
});

test('После усиления света звезды кристаллы исчезают за несколько ходов', () => {
  const home = { ...origin, ...origin.candidates.find(c => c.kind === 'giant'), stellarLight: 0, brightening: 17 };
  const path = Array(16).fill(0);
  const frame = (turn, progress = 1) => surfaceFrame(systemAt(home, turn), path, 'origins', undefined, progress);
  const before = frame(16);
  assert.deepEqual(frame(17, 0), before);
  assert.notDeepEqual(frame(17), before);
  assert.notDeepEqual(frame(18), frame(19));
  assert.deepEqual(frame(19), frame(20));
});
