import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld, systemAt } from '../src/world.ts';
import { planetRoutes } from '../src/scenarios/chemistry.ts';
import { evolutionRoutes, evolutionFor } from '../src/scenarios/evolution.ts';
import { adaptedStep, adaptationFor, adaptationGain, possibleGain } from '../src/game/adaptations.ts';
import { applyInheritedTraits, resolveTurn, waitingChoice } from '../src/game/turn.ts';
import { biologyStatsAt } from '../src/game/indicators.ts';

const home = generateWorld(() => .5);
const stats = { energy: 62, concentration: 62, stability: 62, complexity: 62,
  vitality: 62, ecosystem: 62, mutability: 62, intellect: 40 };

for (const kind of Object.keys(planetRoutes)) {
  test('Наследие влияет только на один совместимый ответ и открытую шкалу — ' + kind, () => {
    const route = evolutionRoutes[kind];
    const sources = [[13,20], [19,23], [17,2], [1,5], [9,10], [5,13], [9,15], [11,16], [15,17], [13,21], [14,18], [18,22],
      [20,25], [26,27], [22,28], [28,29], [35,45], [18,31], [33,35], [44,50], [32,51]];
    for (const [j, [from, to]] of sources.entries()) {
      const episode = j < 2 ? 1 : 2;
      const step = episode === 1 ? planetRoutes[kind][to] : route[to];
      const world = systemAt({ ...home, kind }, episode === 1 ? to : 25 + to);
      const chemistry = Array(episode === 1 ? to : 25).fill(0);
      const biology = Array(episode === 1 ? 0 : to).fill(0);
      const turn = { chemistry, biology, episode, stats, world, step };
      const path = j < 3 ? chemistry : biology;
      path[from] = -1;
      const baseline = step.choices.map(c => resolveTurn(turn, c));
      assert.ok(baseline.every(result => !result.legacy));
      for (let prior = 0; prior < 3; prior++) {
        path[from] = prior;
        const link = adaptationFor(episode, step, chemistry, biology);
        if (to === 2 && prior === 1) { // A sealed membrane starves in the first episode.
          assert.equal(link, undefined);
          continue;
        }
        assert.ok(link?.note, step.title);
        assert.equal(possibleGain(episode, step, to, link.stat), adaptationGain);
        if (episode === 2) assert.ok(biologyStatsAt(route, to).some(s => s.id === link.stat));
        assert.equal(resolveTurn(turn, waitingChoice(1, to, stats, episode)).legacy, undefined);
        step.choices.forEach((choice, i) => {
          const result = resolveTurn(turn, choice);
          const expected = { ...baseline[i].stats };
          if (i === link.response) expected[link.stat] += adaptationGain;
          assert.equal(result.legacy, i === link.response ? link.note : undefined);
          assert.deepEqual(result.stats, expected, step.title);
        });
      }
    }
  });
}

test('Сигналы предков меняют задачу и способ действия без перестановки ответов', () => {
  for (const [from, to] of [[18,31], [32,51]]) {
    const step = evolutionRoutes.rocky[to];
    const path = Array(to).fill(-1);
    assert.equal(adaptedStep(step, path), step);
    const stories = new Set();
    for (let prior = 0; prior < 3; prior++) {
      path[from] = prior;
      const variant = adaptedStep(step, path);
      stories.add(variant.text);
      assert.equal(variant.choices.filter((choice, i) => choice.label !== step.choices[i].label).length, 1);
      assert.deepEqual(variant.choices.map(c => c.effect), step.choices.map(c => c.effect));
    }
    assert.equal(stories.size, 3);
    const combined = { ...step, chapter: undefined };
    assert.equal(adaptedStep(combined, path), combined);
    assert.equal(adaptationFor(2, combined, [], path), undefined);
  }
});

test('Встреча с соседями сохраняет свой вопрос и варианты вместо задачи о хищнике', () => {
  for (const plan of ['lights', 'swarm', 'shell', 'sail']) {
    const step = evolutionFor(home, 80, { neighbourPlan: plan })[51];
    const path = Array(51).fill(0);
    assert.equal(step.neighbourPlan, plan);
    assert.equal(adaptedStep(step, path), step);
    assert.equal(adaptationFor(2, step, [], path), undefined);
  }
});

test('Бонус не воскрешает погибшую колонию и не обещает рост сверх максимума', () => {
  const step = evolutionRoutes.rocky[22];
  const turn = { world: systemAt(home, 47), step, episode: 2, chemistry: [], biology: Array(22).fill(0) };
  for (const vitality of [100, 92]) {
    const result = resolveTurn({ ...turn, stats: { ...stats, vitality } }, step.choices[2]);
    assert.equal(result.stats.vitality, 100);
    assert.equal(!!result.legacy, vitality === 92);
  }
  const neurons = evolutionRoutes.rocky[31];
  const dead = resolveTurn({ ...turn, step: neurons, biology: Array(31).fill(0),
    stats: { ...stats, vitality: 5 } }, neurons.choices[1]);
  assert.equal(dead.stats.vitality, 0);
  assert.equal(dead.legacy, undefined);
  assert.ok(dead.reason);
});


test('У каждого обычного ответа первых трёх эпизодов есть пояснение для его среды', () => {
  for (const kind of Object.keys(planetRoutes)) {
    const world = { ...home, kind };
    for (const plan of ['single', 'pair', 'lights', 'swarm', 'shell', 'sail']) {
      const route = evolutionFor(world, 80, { neighbourPlan: plan });
      for (const step of [...planetRoutes[kind], ...route]) {
        for (const choice of step.choices) assert.ok(choice.why?.trim(), kind + ' ' + step.title + ' ' + choice.label);
      }
    }
  }
});

test('Холодоустойчивость и частые мутации не меняют способность к обучению', () => {
  const route = evolutionRoutes.rocky;
  const cold = { ...stats, energy: 35 };
  applyInheritedTraits(cold, route[40], home);
  assert.equal(cold.intellect, stats.intellect);
  assert.equal(cold.vitality, stats.vitality + 8);
  const variable = { ...stats, complexity: 90, stability: 40 };
  applyInheritedTraits(variable, route[31], home);
  assert.equal(variable.mutability, stats.mutability);
  applyInheritedTraits(variable, route[36], home);
  assert.equal(variable.mutability, stats.mutability + 5);
  assert.equal(variable.vitality, stats.vitality - 1);
  assert.equal(variable.intellect, stats.intellect);
});
