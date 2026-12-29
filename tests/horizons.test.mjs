import { stellarAnatomy } from '../src/render/stellarAnatomy.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { projectLink, victoryMessage } from '../src/game/victory.ts';
import { generateWorld, systemAt } from '../src/world.ts';
import { advance, founding, campaign, nextCityDecision, readiness, repair } from '../src/society.ts';
import { chooseCourse, courses, technology } from '../src/game/paths.ts';
import { crisis } from '../src/crises.ts';
import { projects, routes, proposals, direction, outcome, projectStory } from '../src/game/horizons.ts';
import { digitalScene } from '../src/render/digital.ts';
import { examples, formPath } from '../src/testing/formPaths.ts';
import { anatomyPath } from '../src/scenarios/evolution.ts';
import { wandererScene, sails } from '../src/render/wanderers.ts';
import { stellarContour } from '../src/render/stellarBody.ts';
import { renderPixels } from '../src/render/pixelScene.ts';
import { flightMoons } from '../src/render/flightMoons.ts';
import { alternates } from '../src/game/alternateEndings.ts';
import { destinies } from '../src/game/preview.ts';
import { futures } from '../src/game/heritage.ts';
import { futureShots, natureShots, shotsFor } from '../src/render/finaleShots.ts';
import { digitalFamily } from '../src/render/octopods.ts';
import { alternateScenes } from '../src/render/alternate.ts';
import { machineShots } from '../src/render/machineShots.ts';
import { seedShots } from '../src/render/seedShots.ts';
import { flightShots } from '../src/render/flightShots.ts';

test('Место взлёта и подписи полёта соответствуют миру без спутников', () => {
  for (const [kind, name] of [['giant', 'Парящая верфь'], ['icy', 'Старт со льда']]) {
    const [launch, ascent] = shotsFor('flight', { ...world, kind, moons: [] });
    assert.equal(launch.name, name);
    assert.equal(ascent.name, 'Выше облаков');
  }
});

const world = systemAt(
  generateWorld(() => 0.5),
  0,
);

test('Ответ из другой системы продолжает выбранную проверку сигнала', () => {
  const story = projectStory(campaign(world), 'contact');
  const start = {
    ...founding(70, 70, true), course: 'union', horizon: 'contact',
    path: Array(story.length - 2).fill(0),
  };
  const testSignal = nextCityDecision(world, start, story);
  const expected = [/пример/, /мелоди/, /удар/];
  for (const [i, pattern] of expected.entries()) {
    const saved = JSON.parse(JSON.stringify(advance(start, testSignal, i)));
    const reply = nextCityDecision(world, saved, story);
    assert.match(reply.story, pattern);
    assert.deepEqual(reply.options, story.at(-1).options);
  }
});

test('У звёздных странников форма паруса зависит от итогового вида', () => {
  const home = { ...world, kind: 'rocky', gravity: 8, water: 1 };
  for (const path of [[1, 1, 1, 0], [0, 1, 1, 0]]) assert.equal(wandererScene(home, path), 'octopus');
  assert.equal(wandererScene(home, [0, 0, 0, 0]), 'wanderers');
  for (const path of [[0, 0, 0, 2], [0, 0, 1, 3]]) assert.equal(wandererScene(home, path), 'thread');
  const spider = [0, 0, 0, 1];
  assert.equal(wandererScene(home, spider), 'rosette');
  spider[27] = 3;
  spider[28] = 3;
  assert.equal(wandererScene(home, spider), 'wanderers');
});

test('Все 48 видов летят своей семьёй под одним типом паруса в обеих сценах', () => {
  const system = generateWorld(() => .5);
  const variants = new Set();
  for (const [id, [slot, code]] of Object.entries(examples)) {
    const home = systemAt(system, slot);
    const body = anatomyPath([...formPath(code)].map(n => Number(n) - 1));
    const sail = wandererScene(home, body);

    if (id === 'spiral') assert.equal(sail, 'coil');
    // Exercise the full pixel pipeline once for each distinct membrane.
    if (variants.has(sail)) continue;
    variants.add(sail);
    const actors = [];
    const cast = () => (t, x, y, size, pose) => actors.push({ x, y, size, pose });
    const shots = shotsFor('wanderers', home, true, body, cast);
    assert.equal(shots[0].caption, shotsFor('wanderers', home, false, body, cast)[1].caption);
    for (const shot of shots) {
      const draw = renderPixels({
        createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
        putImageData() {},
      }, shot.paint);
      for (const time of [0, shot.stillTime, shot.duration]) {
        actors.length = 0;
        draw(time);
        assert.equal(actors.length, 3, id);
        assert.ok(actors.every(({ x, y, size, pose }) =>
          pose.floating && x > 0 && x < 400 && y > 0 && y < 180 && size > 0), id);
        assert.ok(actors[2].size < actors[0].size && actors[2].size < actors[1].size, id);
      }
    }
  }
  assert.equal(variants.size, 10);
});

test('Четыре ракурса полёта учитывают спутники родной планеты', () => {
  for (let count = 0; count <= 5; count++) {
    const moons = Array.from({ length: count }, (_, i) => ({ mass: 1, ice: i % 2 === 0 }));
    const home = { ...world, moons, sunlight: 0 };
    const shots = flightShots(home);
    assert.deepEqual(shots.map(s => s.name), [
      'Взлёт над заливом', ['Старт над горами', 'На фоне луны', 'На фоне лун'][Math.min(count, 2)],
      'Разделение ступеней', 'Первый виток',
    ]);
    if (!count) assert.doesNotMatch(shots.map(s => s.caption).join(' '), /лун|спутник/i);
    for (const view of ['bay', 'transit', 'orbit']) {
      const visible = flightMoons(home, view);
      assert.deepEqual(visible.map(m => m.icy), moons.map(m => m.ice));
      for (const [i, moon] of visible.entries()) {
        for (const other of visible.slice(0, i))
          assert.ok(Math.hypot(moon.x - other.x, moon.y - other.y) > moon.radius + other.radius);
      }
    }
  }
});

test('Машинная жизнь заменяет ковчег и завершается запуском самовоспроизводящегося зонда', () => {
  assert.deepEqual(routes[0], ['flight', 'machines']);
  assert.match(projects.machines.action, /фон Неймана/);
  assert.deepEqual(machineShots.map(s => s.name), ['Проводы', 'Первая копия', 'Новое поколение']);
  assert.equal(new Set(machineShots.map(s => s.paint)).size, 3);
});

test('Семена жизни начинаются с запуска капсул и дают выбор трёх видов нового мира', () => {
  assert.deepEqual(seedShots.map(s => s.name), ['Запуск капсул', 'Светящийся прилив', 'Воздушный сад', 'Зелёная планета']);
  assert.equal(seedShots[0].caption, projects.seeds.caption);
  for (const shot of seedShots.slice(1)) assert.equal(typeof shot.paint, 'function');
});

test('Сюжетные сцены сохраняют порядок, полную длительность и ручной выбор кадра', () => {
  const ordinary = shotsFor('flight', world);
  const union = shotsFor('flight', world, true);
  assert.equal(ordinary.length, 4);
  assert.equal(union.length, 5);
  assert.equal(union.at(-1).name, 'Город на орбите');
  assert.equal(shotsFor('cycle', world)[1].name, 'Первое деление');
  assert.equal(shotsFor('heirs', world)[0].paint, alternateScenes.heirs);
  assert.equal(ordinary[0].stillTime, 0);
});

test('Наследие сохраняет общие сцены проекта и завершает их собственным эпилогом', () => {
  const expected = {
    machines: 'Чертёж издалека', wanderers: 'Самостоятельный полёт', seeds: 'Цветение лагуны',
    digital: 'Рассвет предков', contact: 'Новая нота',
  };
  const paintings = new Set();
  for (const [route, name] of Object.entries(expected)) {
    const regular = shotsFor(route, world);
    const legacy = shotsFor(route, world, true);
    const common = route === 'digital' ? regular.slice(0, 1) : route === 'wanderers' ? regular.slice(1) : regular;
    assert.equal(legacy.length, common.length + 1);
    assert.deepEqual(legacy.slice(0, -1), common);
    const last = legacy.at(-1);
    assert.equal(last.name, name);
    assert.equal(typeof last.paint, 'function');
    assert.equal(regular.some(shot => shot.paint === last.paint), false);
    assert.deepEqual(shotsFor(route, world), regular);
    paintings.add(last.paint);
  }
  assert.equal(paintings.size, 5);
  for (const alternate of ['garden', 'planetMind', 'engineers', 'heirs', 'cycle', 'network']) {
    assert.deepEqual(shotsFor(alternate, world, true), shotsFor(alternate, world));
  }
});

test('Каждый победный сценарий имеет как минимум две подписанные сцены', () => {
  const galleries = [
    ...futures.map(id => futureShots(id)),
    ...destinies.map(id => natureShots(id)),
    ...alternates.map(id => shotsFor(id, world)),
    ...routes.flat().flatMap(id => [shotsFor(id, world), shotsFor(id, world, true)]),
  ];
  for (const shots of galleries) {
    assert.ok(shots.length >= 2);
    assert.equal(new Set(shots.map(s => s.name)).size, shots.length);
    for (const shot of shots) {
      assert.ok(shot.name && shot.caption);
      assert.ok(shot.stillTime >= 0 && shot.stillTime < shot.duration, shot.name);
    }
  }
  assert.equal(new Set(destinies.map(id => natureShots(id).find(s => s.paint).paint)).size, destinies.length);
  assert.equal(natureShots('living')[0].name, 'После бури');
  assert.equal(shotsFor('garden', world)[0].name, 'Лес на орбите');
});

const digitalHome = { ...world, kind: 'rocky', gravity: 8, water: 1 };
const births = [[1, 1, 1, 0], [0, 0, 0, 1], [0, 0, 0, 0]].map(path => shotsFor('digital', digitalHome, false, path)[1]);

test('Три версии цифрового бессмертия получают свои заключительные сцены', () => {
  assert.deepEqual(births.map(s => s.name), ['Свой жест', 'Новая личность', 'Новый голос']);
  assert.equal(new Set(births.map(s => s.paint)).size, 3);
});

test('Семья кочевников сохраняет форму парусов при переходе к самостоятельному полёту', () => {
  const home = { ...world, kind: 'rocky', gravity: 8, water: 1 };
  const frames = new Set();
  const captions = new Set();
  for (const path of [[0, 0, 0, 0], [1, 1, 1, 0], [0, 0, 0, 1], [0, 0, 0, 2]]) {
    const [opening, closing] = shotsFor('wanderers', home, true, path);
    captions.add(opening.caption);
    renderPixels({
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: ({ data }) => frames.add(Buffer.from(data).toString('base64')),
    }, closing.paint)(closing.stillTime);
  }
  assert.equal(captions.size, 4);
  assert.equal(frames.size, 4);
});

test('Сцены совета, наследников и контакта следуют истории финала', () => {
  assert.deepEqual(futureShots('dawn').map(s => s.name), [
    'Последняя запись', 'Последние поселения', 'Другой вид у пластин', 'Знак на камне',
  ]);
  assert.equal(futureShots('observers')[1].name, 'Смена у телескопа');
  assert.equal(futureShots('observers')[2].heritage, 'birthplace');
  assert.equal(futureShots('wardens').at(-1).name, 'Язык заповедника');
  assert.equal(futureShots('rewild').at(-1).name, 'Соседи под аркой');
  assert.equal(futureShots('peers').at(-1).name, 'Два календаря');
  assert.equal(shotsFor('heirs', world).at(-1).name, 'Знакомый стук');
  assert.equal(typeof shotsFor('contact', world)[1].perform, 'function');
});

test('Хранитель и другой вид оставляют на камне одинаковый семейный ритм', () => {
  const roles = [];
  const cast = (_, role = 'player') => {
    roles.push(role);
    return () => {};
  };
  function inscription(shot, rhythm) {
    let frame;
    renderPixels({
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: ({ data }) => { frame = data.slice(); },
    }, shot.perform(cast, rhythm))(8.5);
    return frame;
  }
  const dawn = futureShots('dawn');
  for (const [shot, role] of [[dawn[0], 'player'], [dawn.at(-1), 'visitor']]) {
    assert.notDeepEqual(inscription(shot, '000'), inscription(shot, '111'));
    assert.deepEqual(inscription(shot), inscription(shot, '010'));
    assert.deepEqual(roles.splice(0), Array(4).fill(role));
  }
});

test('Каждая сцена движется и воспроизводит исходный кадр при возврате', () => {
  let pixels;
  const canvas = {
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: frame => { pixels = frame.data.slice(); },
  };
  const gallery = [
    ...[...routes.flat(), ...alternates].flatMap(id => shotsFor(id, world, true)),
    ...futures.flatMap(id => futureShots(id)), ...destinies.flatMap(id => natureShots(id)), ...births, shotsFor('wanderers', world)[0],
  ];
  for (const paint of [
    digitalFamily, ...Object.values(sails), ...gallery.map(shot => shot.paint ?? shot.perform?.(() => () => {})).filter(Boolean)]) {
    const draw = renderPixels(canvas, paint);
    draw(0);
    const first = pixels;
    draw(6);
    assert.ok(!pixels.every((v, i) => v === first[i]), paint.name);
    draw(0);
    assert.deepEqual(pixels, first);
  }
});

test('Цифровой финал зависит от итогового вида, включая позднюю специализацию', () => {
  const home = { ...world, kind: 'rocky', gravity: 8, water: 1 };
  assert.equal(digitalScene(home, [0, 0, 0, 0]), 'network');
  for (const path of [[0, 0, 0, 1], [0, 0, 0, 2], [0, 0, 0, 3], [0, 0, 1, 3]])
    assert.equal(digitalScene(home, path), 'tree');

  for (const path of [[1, 1, 1, 0], [0, 1, 1, 0]]) assert.equal(digitalScene(home, path), 'dialogue');

  const spider = [0, 0, 0, 1];
  spider[27] = 3;
  spider[28] = 3;
  assert.equal(digitalScene(home, spider), 'network');
});

for (const [field, pair] of routes.entries())
  for (const [option, route] of pair.entries()) {
    const project = projects[route];
    test(project.title + ' — шесть этапов и достижимый финал при каждом политическом курсе', () => {
      for (const [i, course] of courses.entries()) {
        let s = advance(founding(80, 65, true), chooseCourse(), i);
        const base = campaign(world, undefined, course);
        while (s.path.length < 10) {
          const d =
            s.path.length === 4 && s.technology === undefined
              ? technology
              : crisis(world, s) ?? base[s.path.length];
          s = advance(s, d, 0);
          assert.equal(s.failure, undefined);
        }
        s = advance(s, direction, field);
        s = advance(s, proposals[s.direction], option);
        assert.equal(s.horizon, route);
        const plan = projectStory(base, s.horizon);
        assert.equal(plan.length, 16);
        const stages = plan.slice(10);
        assert.equal(new Set(stages.map((d) => d.question)).size, 6);
        for (const d of stages) assert.equal(new Set(d.options.map((o) => o[0])).size, d.options.length);
        function reachable(state) {
          if (state.failure) return false;
          const event = crisis(world, state);
          if (event) return reachable(advance(state, event, 0));
          const step = plan[state.path.length];
          if (step) return step.options.some((_, j) => reachable(advance(state, step, j)));
          for (let n = 0; n < 2; n++) {
            const [k] = readiness(state.levels, project.goals);
            if (k === undefined) break;
            state = repair(state, k);
          }
          return !readiness(state.levels, project.goals).length && outcome(state).length > 40;
        }
        assert.ok(reachable(s), course);
      }
    });
  }

test('Текст победы содержит время, вид и достижение выбранной концовки', () => {
  const link = 'https://example.org/games/deus/';
  const details = { elapsed: '1,721 млрд лет', species: 'Восьмирукий вид' };
  const expected = {
    flight: 'на орбиту',
    machines: 'зонд фон Неймана',
    seeds: 'зародить жизнь',
    digital: 'цифровой мир',
    contact: 'диалог',
    wanderers: 'без кораблей',
  };
  for (const horizon of routes.flat()) {
    const message = victoryMessage({ ...details, horizon }, link);
    assert.ok(message.endsWith('\n' + link));
    for (const part of [
      details.elapsed,
      details.species,
      'из одной клетки',
      'цивилизацию',
      expected[horizon],
    ])
      assert.ok(message.includes(part), horizon);
    assert.ok(message.length <= 280);
  }
  const short = victoryMessage({ horizon: 'machines', elapsed: '860 млн лет', species: 'Веерокрыл' }, link);
  assert.match(short, /860 млн лет.+\n\nВеерокрыл/);
});

test('Ссылка на игру следует за адресом сайта и не содержит параметров партии', () => {
  assert.equal(
    projectLink('https://example.org/games/deus/index.html?episode=5#journal'),
    'https://example.org/games/deus/',
  );
  assert.equal(projectLink('https://new.example.com/?episode=4'), 'https://new.example.com/');
  assert.equal(projectLink('https://example.com/play'), 'https://example.com/play');
  for (const host of ['localhost', '127.0.0.1', '[::1]'])
    assert.equal(
      projectLink('http://' + host + ':5173/?episode=5'),
      'https://ufocoder.github.io/deus-catalyst/',
    );
});

test('У финальных проектов разные ограничения даже при одинаковых показателях', () => {
  const levels = [80, 85, 72, 72, 59];
  assert.deepEqual(readiness(levels, projects.flight.goals), [3, 4]);
  assert.deepEqual(readiness(levels, projects.contact.goals), [3, 4]);
  assert.deepEqual(readiness(levels, projects.seeds.goals), [0, 2, 4]);
  assert.deepEqual(readiness([80, 85, 72, 75, 68], projects.flight.goals), []);
  assert.deepEqual(readiness([80, 85, 72, 75, 68], projects.contact.goals), [3]);
  assert.deepEqual(readiness([82, 85, 74, 72, 65], projects.seeds.goals), []);
});

test('Окружение финала меняется со средой даже без спрайта героя', () => {
  const environments = ['land', 'water', 'ice', 'air'];
  const scenes = [
    medium => futureShots('wardens', medium).at(-1),
    medium => futureShots('observers', medium)[1],
    () => shotsFor('contact', world).find(s => s.perform),
    () => shotsFor('heirs', world).at(-1),
    ...['sleep', 'living', 'watch'].map(id => medium => natureShots(id, medium).find(s => s.paint)),
  ];
  for (const scene of scenes) {
    const frames = environments.map(medium => {
      const shot = scene(medium);
      let pixels;
      const canvas = {
        createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
        putImageData: frame => { pixels = frame.data; },
      };
      const paint = shot.paint ?? shot.perform(() => () => {}, undefined, medium);
      renderPixels(canvas, paint)(shot.stillTime);
      return pixels;
    });
    for (let i = 1; i < frames.length; i++) for (const previous of frames.slice(0, i))
      assert.ok(frames[i].some((v, j) => v !== previous[j]), scene(environments[i]).name);
  }
});

test('Прожилки странников светятся внутри полупрозрачного контура без деталей исходного спрайта', () => {
  function frame(value, t = 0) {
    const pixels = new Uint8ClampedArray(180 * 180 * 4).fill(value);
    for (let y = 0; y < 180; y++) for (let x = 0; x < 180; x++) {
      pixels[4 * (180 * y + x) + 3] = Math.hypot(x - 90, y - 90) < 52 ? 255 : 0;
    }
    const dots = [];
    stellarContour((...dot) => dots.push(dot), pixels, 'spiral', 64, 50, 0, 1, t, [125, 213, 255], 1);
    return dots;
  }
  const contour = frame(0);
  assert.deepEqual(contour, frame(255));
  assert.notDeepEqual(contour, frame(0, 1));
  assert.ok(contour.every(([, , , a]) => a > 0 && a < 1));
  assert.ok(contour.some(([, , , a]) => a > .6));
  assert.ok(contour.some(([, , , a]) => a < .3));
  const inside = contour.filter(([x, y]) => Math.hypot(x - 50, y - 32) < 12);
  assert.ok(inside.some(([, , , a]) => a > .5));
  assert.ok(inside.some(([, , , a]) => a < .25));
});

test('Органы всех 48 странников остаются на ткани и не меняют точки крепления при пульсации', () => {
  const pixels = new Uint8ClampedArray(180 * 180 * 4);
  for (let y = 0; y < 180; y++) for (let x = 0; x < 180; x++) {
    if (Math.hypot(x - 90, y - 90) < 70 && (x + 3 * y) % 17 !== 0)
      pixels[4 * (180 * y + x) + 3] = 255;
  }
  for (const id of Object.keys(examples)) {
    const first = stellarAnatomy(id, pixels, 0, [130, 170, 255]);
    const later = stellarAnatomy(id, pixels, 3.2, [255, 207, 110]);
    assert.ok(first.map.some(Boolean), id);
    for (let i = 0; i < first.map.length; i++) {
      if (first.map[i] || first.glow[i]) assert.ok(pixels[4 * i + 3], id);
      assert.equal(Boolean(first.map[i]), Boolean(later.map[i]), id);
    }
  }
});
