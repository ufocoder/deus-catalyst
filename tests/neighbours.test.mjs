import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld } from '../src/world.ts';
import { bodyForm, gait } from '../src/morphology.ts';
import { isolated, neighbours, neighbourStage, neighbourHistory } from '../src/game/neighbours.ts';
import { anatomyPath, cellTurns, evolutionRoutes } from '../src/scenarios/evolution.ts';
import { awaken, curriculum, learn, relations } from '../src/game/mind.ts';

test('Виды открываются по одному после встречи даже при невмешательстве', () => {
  for (const route of Object.values(evolutionRoutes)) {
    const records = route.map(() => ({ choice: 'Ожидать' }));
    const through = n => neighbourHistory(route, records.slice(0, cellTurns + n));
    assert.equal(through(9).known.size, 0);
    assert.deepEqual([...through(10).known], ['singers']);
    assert.deepEqual([...through(14).known], ['singers']);
    assert.deepEqual([...through(15).known], ['singers', 'weavers']);
    assert.equal(through(28).singers, 0);
    assert.equal(through(28).weavers, 0);
    assert.equal(route.filter(step => step.choices.some(choice => choice.affinity)).length, 5);
  }
});

test('После перезагрузки доверие каждого вида влияет на помощь в четвёртом эпизоде', () => {
  const route = evolutionRoutes.rocky;
  const answers = new Map([
    ['Незнакомые сигналы', 1], ['Чужие охотничьи угодья', 2], ['Великое вымирание', 0],
    ['Общая угроза', 1], ['Неожиданный симбиоз', 2],
  ]);
  const history = route.map(step => {
    const choice = step.choices[answers.get(step.title) ?? 0];
    return { choice: choice.label, affinity: choice.affinity };
  });
  const saved = JSON.parse(JSON.stringify(history));
  const past = neighbourHistory(route, saved);
  const stats = { intellect: 80, ecosystem: 50, vitality: 50, mutability: 40 };
  const mind = awaken(stats, 'land', past);
  const cooperation = curriculum('land', 'rocky').find(step => step.cooperation);
  const { support } = learn(mind, cooperation, 0, false);
  assert.match(support, /Певцы показали безопасный путь/);
  assert.match(support, /Ткачи отказались/);
  assert.deepEqual(neighbourHistory(route, saved.slice(0, cellTurns)), { known: new Set(), singers: 0, weavers: 0 });
});

test('Соседние виды узнаваемы от появления тела до первого контакта', () => {
  const origin = generateWorld(() => .5);
  const variants = new Set();
  for (let terrainSeed = 0; terrainSeed < 50; terrainSeed++) {
    const home = { ...origin, terrainSeed };
    variants.add(isolated(home));
    const path = [0, 0, 0, terrainSeed % 4];
    const others = neighbours(home, path);
    assert.deepEqual(others, neighbours({ ...home }, [...path, 1, 0, 2]));
    assert.equal(new Set([bodyForm(home, path), ...others.map(o => o.shape)]).size, 3);
  }
  assert.equal(variants.size, 2);
});

test('Соседние виды развивают свои способы движения вместе с игроком', () => {
  const origin = generateWorld(() => .5);
  for (const kind of ['rocky', 'icy', 'giant']) {
    for (let terrainSeed = 0; terrainSeed < 30; terrainSeed++) {
      const home = { ...origin, kind, terrainSeed };
      const choices = Array(53).fill(0);
      choices[cellTurns - 1] = terrainSeed % 3;
      const initial = anatomyPath(choices.slice(0, cellTurns));
      const adult = anatomyPath(choices);
      for (const other of neighbours(home, initial)) {
        const early = neighbourStage(home, other.path, initial);
        const late = neighbourStage(home, other.path, adult);
        assert.equal(gait(home, early.biology), undefined);
        assert.ok(gait(home, late.biology));
        assert.notEqual(early.title, late.title);
        assert.equal(bodyForm(home, late.biology), other.shape);
        assert.deepEqual(Object.keys(late.biology), Object.keys(adult));
      }
    }
  }
});

test('Единственный разумный вид проходит третий эпизод без дипломатии', () => {
  for (const kind of ['rocky', 'icy', 'giant']) {
    const steps = curriculum('land', kind, true);
    assert.doesNotMatch(JSON.stringify(steps), /певц|ткач/iu);
    let mind = { ...awaken({ intellect: 50, ecosystem: 50, vitality: 50, mutability: 40 }, 'land'), isolated: true };
    for (const [i, step] of steps.entries()) {
      const turn = learn(mind, step, Number('2213111121211131232112211'[i]) - 1, i === 24);
      assert.equal(turn.failure, undefined);
      mind = turn.next;
    }
    assert.equal(mind.singers, 0);
    assert.equal(mind.weavers, 0);
    assert.match(relations(mind), /только твой вид/);
  }
});
