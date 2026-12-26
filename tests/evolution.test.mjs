import { msg } from '../src/locales/index.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { anatomyPath, evolutionRoutes, cellTurns, creatureTurns } from '../src/scenarios/evolution.ts';
import { cellStrategy, creatureStrategy } from '../src/game/flightCheck.ts';
import { biologyStatsAt } from '../src/game/indicators.ts';
import { lifeStage } from '../src/game/observation.ts';
import { resolveTurn, turnTimeRanges } from '../src/game/turn.ts';
import { movementStep } from '../src/scenarios/movement.ts';
import { bodyForm, cloudForm, creatureForm, creatureHabitat, specialization } from '../src/morphology.ts';
import { discoveries } from '../src/game/collection.ts';
import { mindPath } from '../src/game/mind.ts';
import { planetLife } from '../src/game/planetLife.ts';
import { generateWorld, systemAt } from '../src/world.ts';
import { biologyTargets, biologyFailure, populationCheckpoint, tissueGoal, organismGoal, learningTarget } from '../src/survival.ts';

const home = generateWorld(() => 0.5);
const initial = {
  stats: { energy: 55, concentration: 55, complexity: 65, stability: 70,
    vitality: 38, ecosystem: 45, mutability: 30, intellect: 20 },
  chemistry: Array.from('1121111111111112131111111', c => Number(c) - 1), biology: [],
};

test('На разных высотах гиганта прежние ответы сохраняют форму, четвёртый зависит от предка', () => {
  const giant = { ...home, kind: 'giant' };
  const feeding = evolutionRoutes.giant[cellTurns + 13];
  const ancestors = new Set();
  for (let i = 0; i < 108; i++) {
    const path = [i % 3, Math.floor(i / 3) % 3, Math.floor(i / 9) % 3, Math.floor(i / 27)];
    path[27] = 0;
    const original = bodyForm(giant, path);
    ancestors.add(original);
    const step = movementStep(feeding, giant, path);
    assert.deepEqual(step.choices.slice(0, 3), feeding.choices);
    const ring = [msg.forms.star, msg.forms.rayDisc, msg.forms.spiral, msg.forms.crown].includes(original);
    assert.equal(step.choices.length, ring ? 5 : 4);
    assert.equal(cloudForm(giant, [...path, 4]), ring ? 'halo' : undefined);
    if (ring) assert.equal(creatureForm(giant, [...path, 4]), msg.forms.halo);
    assert.ok(step.choices[3].why && step.choices[3].note);
    for (const option of [-1, 0, 1, 2]) assert.equal(creatureForm(giant, [...path, option]), original);
    const evolved = [...path, 3];
    assert.ok(cloudForm(giant, evolved));
    for (const kind of ['rocky', 'icy']) {
      const world = { ...home, kind };
      assert.equal(movementStep(evolutionRoutes[kind][cellTurns + 13], world, path).choices.length, 3);
      assert.equal(cloudForm(world, evolved), undefined);
    }
    for (const niche of [-1, 1, 2, 3]) {
      evolved[27] = niche;
      assert.equal(cloudForm(giant, evolved), undefined);
    }
  }
  assert.equal(ancestors.size, 19);
});

test('Все пять облачных форм можно довести до конца третьего эпизода и открыть в коллекции', () => {
  const world = { ...home, kind: 'giant' };
  const routes = {
    cloudWhale: [1, 2, 2, 0], thunder: [1, 2, 2, 3], skyReef: [1, 2, 2, 2],
    vortex: [1, 1, 0, 3], lightSail: [1, 0, 2, 2],
  };
  for (const [id, traits] of Object.entries(routes)) {
    const answers = Array.from(cellStrategy + creatureStrategy, c => Number(c) - 1);
    [answers[10], answers[15], answers[19], answers[24]] = traits;
    answers[cellTurns + 12] = 0;
    answers[cellTurns + 13] = 3;
    let state = initial;
    for (const [i, base] of evolutionRoutes.giant.entries()) {
      const step = movementStep(base, world, anatomyPath(state.biology));
      const choice = step.choices[answers[i]];
      assert.ok(choice, step.title);
      state = resolveTurn({ ...state, world: systemAt(world, 25 + i), episode: 2, step }, choice);
      assert.equal(state.reason, undefined, id + ' · ' + step.title);
    }
    const path = anatomyPath(state.biology);
    assert.equal(cloudForm(world, path), id);
    assert.equal(mindPath(world, path), id === 'skyReef' ? 'network' : 'sky');
    const rewards = discoveries({
      selecting: () => false, origin: () => world, biology: () => path, neighbours: () => ({ known: [] }),
      foundation: () => undefined, history: () => [], screen: () => 'game',
    });
    assert.ok(rewards.includes('forms.' + id));
    path[5] = 1;
    assert.equal(planetLife(world, [], path, 50, []).photosynthesis, id === 'lightSail');
  }
});

test('Длительность катаклизмов учитывается отдельно от обычных ходов эпизода', () => {
  const world = systemAt(home, 0);
  const bounds = ({ decision, wait }) => {
    return [decision.min, decision.max, wait.min, wait.max].map(time => Math.round(time * 1000));
  };
  for (const route of Object.values(evolutionRoutes)) {
    const cells = turnTimeRanges(world, route, 2);
    assert.deepEqual(bounds(cells.regular), [20800, 33000, 33800, 42900]);
    assert.equal(cells.disaster, undefined);
    const creatures = turnTimeRanges(world, route, 3);
    assert.deepEqual(bounds(creatures.regular), [8160, 28000, 13260, 36400]);
    assert.deepEqual(bounds(creatures.disaster), [80, 100, 130, 130]);
  }
});

for (const [kind, route] of Object.entries(evolutionRoutes)) {
  test(kind + ' · 25 клеточных решений, 28 решений за существо и три катаклизма', () => {
    const world = { ...home, kind };
    assert.equal(cellTurns, 25);
    assert.equal(creatureTurns, 28);
    assert.equal(route.length, cellTurns + creatureTurns);
    assert.deepEqual(route.flatMap(step => step.era ?? []), ['comet', 'radiation', 'eruption']);
    assert.ok(Math.abs(route.reduce((sum, step) => sum + step.duration, 0) - 1239.3) < 1e-6);
    let state = initial;
    const strategy = cellStrategy + creatureStrategy;
    let form;
    for (const [i, base] of route.entries()) {
      const path = anatomyPath(state.biology);
      const step = movementStep(base, world, path);
      assert.equal(step.chapter, i < cellTurns ? 2 : 3);
      assert.equal(lifeStage(route, i), i < cellTurns ? 'cell' : 'creature');
      assert.equal(biologyStatsAt(route, i).length, i < 5 ? 2 : i < 31 ? 3 : 4);
      if (i < cellTurns) assert.equal(bodyForm(world, path), 'Зачаток тела');
      if (i === cellTurns) {
        form = bodyForm(world, path);
        assert.notEqual(form, 'Зачаток тела');
      }
      if (i >= cellTurns) assert.equal(bodyForm(world, path), form);
      state = resolveTurn({ ...state, world: systemAt(world, 25 + i), episode: 2, step },
        step.choices[Number(strategy[i]) - 1]);
      assert.equal(state.reason, undefined, step.title);
    }
    assert.ok(state.stats.intellect >= learningTarget);
    assert.equal(anatomyPath(state.biology)[17], 0);
  });
}

test('При разделении ролей шкалы и проверка выживания используют один порог', () => {
  for (const route of Object.values(evolutionRoutes)) {
    const step = route[15];
    assert.deepEqual(populationCheckpoint(step), tissueGoal);
    for (const index of [0, 15]) {
      assert.deepEqual(biologyTargets(route, index), { ...organismGoal, ...tissueGoal, intellect: learningTarget });
    }
    assert.deepEqual(biologyTargets(route, 16), { ...organismGoal, intellect: learningTarget });
    const check = changes => biologyFailure([0], { ...initial.stats, ...tissueGoal, ...changes },
      step.stage, step.phase, undefined, home.kind, [], step.chapter);
    assert.equal(check({}), undefined);
    for (const key of Object.keys(tissueGoal)) {
      assert.deepEqual(check({ [key]: tissueGoal[key] - 1 }).critical, [key]);
    }
  }
});

test('Симметрия завершает формирование тела только при достаточных запасах', () => {
  const biology = Array.from(cellStrategy.slice(0, -1), c => Number(c) - 1);
  const step = evolutionRoutes.rocky[cellTurns - 1];
  const choice = step.choices[0];
  const stats = { ...initial.stats, vitality: 60, ecosystem: organismGoal.ecosystem - (choice.effect.ecosystem ?? 0) };
  const turn = { ...initial, world: systemAt(home, 49), episode: 2, step, biology, stats };
  assert.equal(resolveTurn(turn, choice).reason, undefined);
  const hungry = resolveTurn({ ...turn, stats: { ...stats, ecosystem: stats.ecosystem - 1 } }, choice);
  assert.ok(hungry.critical.includes('ecosystem'));
});

test('Выбор среды и специализации сохраняется на этапе совместной жизни', () => {
  const path = Array.from(cellStrategy + creatureStrategy, c => Number(c) - 1);
  path[15] = 0;
  path[37] = 2;
  path[38] = 3;
  const traits = anatomyPath(path);
  assert.equal(specialization(home, traits), 'Прямоход');
  assert.equal(creatureHabitat(home, traits, 4), 'land');
});
