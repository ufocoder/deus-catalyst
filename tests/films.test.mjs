import test from 'node:test';
import assert from 'node:assert/strict';
import { creatureFilm, filmSeconds, isFilm, societyFilm } from '../src/game/films.ts';
import { anatomyPath, cellTurns, evolutionRoutes } from '../src/scenarios/evolution.ts';
import { foundationStory, settle } from '../src/game/foundation.ts';
import { socialStory } from '../src/game/community.ts';
import { feedingLesson } from '../src/game/feedingLesson.ts';
import { movementStep } from '../src/scenarios/movement.ts';
import { generateWorld } from '../src/world.ts';
import { msg } from '../src/locales/index.ts';

test('Сцены эволюции совпадают с первым кормлением, выбором нервных связей и обучением', () => {
  for (const route of Object.values(evolutionRoutes)) {
    const steps = route.slice(cellTurns);
    const scenes = steps.flatMap((step, i) => {
      const film = creatureFilm(i, anatomyPath(Array(cellTurns + i).fill(0))[11]);
      return film ? [[film, film === 'nerve-pulse' ? steps[i - 1].title : step.title]] : [];
    });
    assert.deepEqual(scenes, [
      ['first-meal', msg.cells.digestion.title],
      ['nerve-pulse', msg.biology.neurons.title],
      ['imitation', msg.biology.observation.title],
    ]);
  }
  assert.equal(creatureFilm(7, -1), undefined);
});

test('Приём добычи пищи и текст наблюдения соответствуют одному виду и не меняют варианты ответа', () => {
  const cases = [
    ['giant', 0, 0, 1, 2, 'gust'],
    ['rocky', 0, 1, 0, 0, 'shell'],
    ['rocky', 0, 0, 2, 3, 'stone'],
    ['rocky', 0, 0, 2, 0, 'bite'],
    ['rocky', 0, 0, 3, 3, 'peck'],
    ['giant', 0, 0, 0, 3, 'filter'],
    ['rocky', 1, 1, 0, 1, 'tendrils'],
    ['rocky', 1, 0, 0, 0, 'rays'],
    ['rocky', 2, 1, 0, 0, 'absorb'],
    ['rocky', 2, 0, 0, 0, 'net'],
    ['rocky', 0, 0, 3, 0, 'nudge'],
    ['icy', 0, 0, 0, 0, 'current'],
  ];
  const methods = msg.biology.observation.methods;
  assert.deepEqual(new Set(cases.map(row => row.at(-1))), new Set(Object.keys(methods)));
  for (const [kind, symmetry, roles, niche, movement, method] of cases) {
    const home = { ...generateWorld(() => .54), kind, gravity: 8, water: 1 };
    const step = evolutionRoutes[kind][cellTurns + 25];
    const path = anatomyPath(Array(cellTurns + 25).fill(0));
    path[1] = roles;
    path[3] = symmetry;
    path[27] = niche;
    path[28] = movement;
    if (method === 'shell' || method === 'net') path[0] = path[2] = 1;
    const prompt = movementStep(step, home, path);
    assert.equal(feedingLesson(home, path), method);
    assert.equal(prompt.text, methods[method] + ' ' + msg.biology.observation.question);
    assert.equal(prompt.choices, step.choices);
  }
});

test('Общество показывает последствия четырёх решений и пропускает их при ожидании', () => {
  const story = socialStory({ choices: [], crisis: 0 }, { path: 'water', singers: 0, weavers: 0 });
  for (const choice of [0, 1, 2, 3]) {
    const scenes = story.flatMap((step, i) => {
      const film = societyFilm(Array(i + 1).fill(choice));
      return film ? [[film, step.title]] : [];
    });
    assert.deepEqual(
      scenes,
      choice === 3
        ? []
        : [
            ['gathering', msg.community.kinMeeting.title],
            ['sharing', msg.community.huntingRights.title],
            ['succession', msg.community.succession.title],
            ['settling', msg.community.meetingPlace.title],
          ],
    );
  }
});

test('В шестом эпизоде три сцены следуют за решениями о пище, переправе и сигналах', () => {
  for (const medium of ['land', 'water', 'ice', 'air']) {
    const story = foundationStory(medium, {});
    for (const choice of [0, 1, 2, 3]) {
      const scenes = story.flatMap((step, index) => {
        const state = { scores: [80, 80, 80, 80], choices: Array(index).fill(0) };
        const { film } = settle(state, story, choice);
        return film ? [[film, step.title]] : [];
      });
      assert.deepEqual(scenes, choice === 3 ? [] : [
        ['harvest', msg.foundation.food.title],
        ['crossing', msg.foundation.brokenRoute.title],
        ['beacons', msg.foundation.nightSignals.title],
      ]);
    }
    const loss = settle({ scores: [1, 80, 80, 80], choices: Array(7).fill(0) }, story, 0);
    assert.ok(loss.failure);
    assert.equal(loss.film, undefined);
  }
});

test('У широкоформатных сцен есть подписи и ограничение длительности', () => {
  for (const [scene, duration] of Object.entries(filmSeconds)) {
    assert.ok(isFilm(scene));
    assert.ok(msg.habitatFilm[scene].trim());
    assert.ok(duration >= 5 && duration <= 7);
  }
  assert.ok(!isFilm('cell-encounter'));
});

test('У каждой колонии есть клетки и связи для передачи импульса', async () => {
  const { examples } = await import('../src/testing/formPaths.ts');
  const { colonyPlan } = await import('../src/render/colonyPlans.ts');
  for (const id of Object.keys(examples)) {
    if (id === 'glider') continue; // Стрекозмей растёт в собственной сцене.
    const { nodes, edges } = colonyPlan(id);
    assert.ok(nodes.length > 2 && edges.length > 0, id);
    for (const [a, b] of edges) {
      assert.ok(nodes[a] && nodes[b] && a !== b, id);
    }
    assert.equal(new Set(edges.flat()).size, nodes.length, id);
  }
  const halo = colonyPlan('halo');
  assert.ok(halo.nodes.every(([x, y]) => Math.hypot(x, y) > 15));
  assert.equal(halo.edges.length, halo.nodes.length);
});

test('Все 23 ролика дают заголовок и две реплики при каждом варианте выбора', async () => {
  const { filmCaption } = await import('../src/game/filmCaptions.ts');
  for (const scene of Object.keys(filmSeconds)) {
    const outcomes = new Set();
    for (const answer of [0, 1, 2]) {
      const choices = Array(25).fill(answer);
      const mind = { choices, path: 'water', habitat: 'water' };
      const { title, first, second } = filmCaption(scene, choices, choices, mind, 'bio');
      for (const line of [title, first, second]) {
        assert.ok(line?.trim(), scene);
        assert.doesNotMatch(line, /undefined|\{\w+\}/);
      }
      outcomes.add(first + second);
    }
    if (['gathering', 'sharing', 'succession', 'settling', 'harvest', 'crossing', 'beacons',
      'escape', 'alarm-call', 'signs', 'passing-on', 'first-practice', 'pact'].includes(scene)) {
      assert.equal(outcomes.size, 3, scene);
    }
  }
});

test('Тексты ключевых сцен и всех развилок заполнены на трёх языках', async () => {
  const { readFile } = await import('node:fs/promises');
  const check = (actual, expected, path) => {
    if (typeof expected === 'string') {
      assert.ok(actual?.trim(), path);
      return;
    }
    assert.deepEqual(Object.keys(actual).sort(), Object.keys(expected).sort(), path);
    for (const key of Object.keys(expected)) check(actual[key], expected[key], path + '.' + key);
  };
  for (const lang of ['ru', 'en', 'zh']) {
    const locale = JSON.parse(await readFile(new URL('../src/locales/' + lang + '.json', import.meta.url), 'utf8'));
    check(locale.filmText, msg.filmText, lang);
    for (const key of Object.keys(locale.paint)) assert.ok(locale.filmText[key]?.second, key);
    for (const story of Object.values(locale.filmText)) {
      if (story.outcomes) assert.equal(story.outcomes.length, 3);
    }
  }
});
