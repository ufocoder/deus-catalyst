import { biologyStatsAt } from '../src/game/indicators.ts';
import { awaken, curriculum, learn, mindPath } from '../src/game/mind.ts';
import { selectionClimateHint } from '../src/game/orbitalClimate.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld, orbitalCollision, systemAt, startingConditions } from '../src/world.ts';
import { msg } from '../src/locales/index.ts';
import { resolveTurn, initialPopulation, waitingChoice } from '../src/game/turn.ts';
import { steps, planetRoutes } from '../src/scenarios/chemistry.ts';
import { novaSteps } from '../src/game/supernova.ts';
import { biologyRoutes, episode2Steps, cloudBiology } from '../src/scenarios/biology.ts';
import { campaign, advance, founding, readiness, repair } from '../src/society.ts';
import { bodyForm, forms } from '../src/morphology.ts';

const origin = generateWorld(() => 0.5);
const world = systemAt(origin, 0);
const initial = { stats: startingConditions(world), chemistry: [], biology: [] };

test('Варианты сценария сохраняют порядок и количество решений', () => {
  for (const route of Object.values(planetRoutes)) assert.equal(route.length, 25);
  for (const route of [episode2Steps, cloudBiology]) assert.equal(route.length, 53);
  for (const route of [...Object.values(planetRoutes), episode2Steps, cloudBiology])
    for (const step of route) assert.equal(step.choices.length, 3, step.title);
});

test('Ответы не дублируют друг друга и действие ожидания', () => {
  const routes = [...Object.values(planetRoutes), ...Object.values(biologyRoutes), novaSteps];
  for (const step of routes.flat()) {
    const labels = [...step.choices.map(choice => choice.label), 'Не вмешиваться'];
    const unique = new Set(labels.map(label => label.trim().toLowerCase()));
    assert.equal(unique.size, labels.length, step.title);
  }
  for (const home of origin.candidates) {
    for (const step of campaign(systemAt({ ...origin, ...home }, 0))) {
      const labels = step.options.map(([label]) => label.trim().toLowerCase());
      assert.equal(new Set(labels).size, labels.length, step.title);
    }
  }
});

test('На каждой планете доступны все 19 форм тела', () => {
  for (const candidate of origin.candidates) {
    const seen = new Set();
    for (const colony of [0, 1])
      for (const roles of [0, 1, 2])
        for (const shell of [0, 1])
          for (const family of [0, 1, 2, 3]) {
            if (roles === 2 && shell === 0) continue;
            seen.add(bodyForm({ ...origin, ...candidate }, [colony, roles, shell, family]));
          }
    assert.deepEqual(seen, new Set(forms.flat()));
  }
});

test('Три ожидания подряд прерывают химическую эволюцию', () => {
  let state = initial;
  for (let i = 0; i < 3; i++) {
    state = resolveTurn(
      { ...state, episode: 1, step: steps[i], world: systemAt(origin, i) },
      waitingChoice(1, i, state.stats, 1),
    );
    if (i < 2) assert.equal(state.reason, undefined);
  }
  assert.deepEqual(state.chemistry, [-1, -1, -1]);
  assert.match(state.reason, /ожидания/);
  assert.deepEqual(initial.chemistry, []);
});

function play(state, episode, route, keys) {
  assert.equal(keys.length, route.length);
  for (const [i, base] of route.entries()) {
    const step = episode === 2 ? movementStep(base, origin, state.biology) : base;
    const world = systemAt(origin, state.chemistry.length + state.biology.length);
    state = resolveTurn({ ...state, episode, step, world }, step.choices[Number(keys[i]) - 1]);
    assert.equal(state.reason, undefined, step.title);
    assert.ok(state.elapsed > 0);
    assert.ok(Object.values(state.stats).every((value) => value >= 0 && value <= 100));
  }
  return state;
}
test('От остывания планеты до готовности к полёту', () => {
  const cells = play(initial, 1, steps, '1121111111111112131111111');
  const species = play(
    { ...cells, stats: { ...cells.stats, ...initialPopulation(cells.stats) } },
    2,
    episode2Steps,
    '21212133122232232113322212111123312222213231321121121',
  );
  let mind = awaken(species.stats, mindPath(origin, species.biology));
  for (const [i, lesson] of curriculum(mind.path, origin.kind).entries()) {
    const turn = learn(mind, lesson, Number('2213111121211131232112211'[i]) - 1, i === 24);
    assert.equal(turn.failure, undefined);
    mind = turn.next;
  }
  let society = founding(species.stats.intellect, species.stats.ecosystem, species.biology[17] === 0, mind);
  for (const decision of campaign(systemAt(origin, steps.length + episode2Steps.length - 1), mind)) {
    society = advance(society, decision, 0);
    assert.equal(society.failure, undefined);
  }
  assert.deepEqual(readiness(society.levels), [4]);
  assert.deepEqual(readiness(repair(society, 4).levels), []);
  assert.equal(society.levels[4], 56 + Math.round((mind.scores[0] - 50) / 5));
});

test('Без науки исследовательские центры закрываются', () => {
  let society = founding(65, 14, false);
  for (const decision of campaign(world).slice(0, 3)) society = advance(society, decision, 2);
  assert.equal(society.levels[0], 0);
  assert.match(society.failure, /исследовательские центры/);
});

import { crisis } from '../src/crises.ts';
function simulate(kind, answers) {
  const home = { ...world, kind };
  let state = founding(100, 62, true);
  const story = campaign(home);
  for (let i = 0; i < 24; i++) {
    const decision = crisis(home, state) ?? story[state.path.length];
    if (!decision || state.failure) return state;
    state = advance(state, decision, answers[decision.event] ?? 0);
  }
  assert.fail('Кризис повторяется');
}
test('Мирный путь оставляет возможность полёта на каждом типе планеты', () => {
  for (const kind of ['giant', 'rocky', 'icy']) {
    let state = simulate(kind, {});
    assert.equal(state.failure, undefined);
    assert.deepEqual(state.events, { storm: 0, disaster: 0, council: 0 });
    for (let i = 0; i < 2 && readiness(state.levels).length; i++)
      state = repair(state, readiness(state.levels)[0]);
    assert.deepEqual(readiness(state.levels), []);
  }
});
test('Коалиция может договориться, а продолжение войны срывает полёт', () => {
  const peace = simulate('rocky', { disaster: 2, coalition: 0 });
  assert.equal(peace.events.coalition, 0);
  assert.equal(peace.events.war, undefined);
  for (const route of [{ disaster: 2, coalition: 2 }, { council: 2 }]) {
    assert.match(simulate('rocky', { ...route, war: 2 }).failure, /Война/);
  }
});

import { specialization, movementForms } from '../src/morphology.ts';
import { anatomyPath, evolutionRoutes } from '../src/scenarios/evolution.ts';
import { movementStep } from '../src/scenarios/movement.ts';

test('Новые формы зависят от среды, симметрии и способа движения', () => {
  const seen = new Set();
  for (const kind of ['rocky', 'icy', 'giant']) {
    const home = { ...origin, kind };
    const route = biologyRoutes[kind];
    const path = Array(27).fill(0);
    for (const shell of [0, 1]) {
      const start = [0, 0, shell];
      const symmetry = movementStep(route[3], home, start);
      assert.equal(symmetry.choices.length, 4);
      assert.equal(bodyForm(home, [...start, 3]), shell ? 'Плетёнка' : 'Венечник');
    }
    assert.equal(movementStep(route[27], home, path).title, 'Новые среды');
    for (const niche of [1, 2]) {
      const next = [...path, niche];
      const cold = { ...home, slot: 6, pressure: .6, gas: 0 };
      const step = movementStep(route[28], cold, next, systemAt(cold, 70));
      const shore = kind === 'rocky' && niche === 2;
      assert.equal(step.choices.length, shore ? 5 : niche === 1 ? 4 : 3);
      if (shore) {
        const warm = { ...home, slot: 1 };
        assert.equal(movementStep(route[28], warm, next, systemAt(warm, 70)).choices.length, 4);
        const insulated = { ...cold, pressure: 8, gas: 2, stellarLight: 2, tidalHeat: true };
        assert.equal(movementStep(route[28], insulated, next, systemAt(insulated, 70), [1,1,1]).choices.length, 4);
        assert.match(step.choices[3].label, /две ноги/);
        assert.equal(specialization(home, [...next, 3]), 'Прямоход');
        assert.equal(mindPath(home, [...next, 3]), 'land');
        assert.equal(specialization(home, [...next, 4]), 'Снегоходец');
        assert.equal(mindPath(home, [...next, 4]), 'land');
      }
      for (const i of step.choices.keys()) {
        const form = specialization(home, [...next, i]);
        seen.add(form);
        if (kind === 'icy') assert.ok(!['Стрекозмей', 'Махокрыл', 'Четырёхкрыл'].includes(form));
        assert.equal(specialization(home, [...next, i, 2, 1]), form);
      }
    }
    assert.equal(specialization(home, [...path, 0, 1]), undefined);
    assert.equal(specialization(home, [...path, 1, -1]), undefined);
    for (const start of [
      [1, 1, 1, 0],
      [0, 0, 0, 1],
      [0, 0, 0, 2],
    ]) {
      const other = [...start, ...path.slice(4)];
      const niches = movementStep(route[27], home, other);
      assert.deepEqual(niches.choices.slice(0, 3), route[27].choices);
      assert.equal(niches.choices.length, 4);
      assert.equal(specialization(home, [...other, 2, 1]), undefined);
    }
  }
  assert.deepEqual(seen, new Set(movementForms));
});

test('От трёх до восьми планет доступны для выбора и остаются в границах системы', () => {
  for (let count = 3; count <= 8; count++) {
    const system = generateWorld(() => (count - 3 + 0.5) / 6);
    assert.equal(system.candidates.length, count);
    assert.equal(new Set(system.candidates.map((o) => o.slot)).size, count);
    assert.equal(new Set(system.candidates.map((o) => o.kind)).size, 3);
    for (const candidate of system.candidates) {
      const home = { ...system, ...candidate };
      for (let age = 0; age < 80; age++) {
        const { bodies, home: slot } = systemAt(home, age);
        assert.equal(slot, candidate.slot);
        assert.ok(!bodies.some(body => body.slot === slot));
        const total = bodies.length + 1;
        if (age === 0) assert.equal(total, count);
        assert.ok(total >= 3 && total <= 8);
      }
    }
  }
});

test('Потеря планеты видна ровно один ход, в том числе при одновременном изменении яркости звезды', () => {
  const home = { ...origin, brightening: 12, stellarLight: 1 };
  for (const [turn, text, before] of [[12, orbitalCollision, 7], [51, msg.world.encounter, 6]]) {
    const world = systemAt(home, turn);
    assert.deepEqual(world.planetLoss, { text, before, after: before - 1 });
    assert.equal(systemAt(home, turn - 1).bodies.length + 1, before);
    assert.equal(world.bodies.length + 1, before - 1);
    assert.ok(world.events.includes(text));
    assert.equal(systemAt(home, turn + 1).planetLoss, undefined);
  }
  assert.ok(systemAt(home, 12).events.includes(msg.world.brighter));
  assert.equal(systemAt(home, 6).planetLoss, undefined);
});

test('На третьей орбите родной мир сохраняет расстояние до звезды и соседство с гигантом', () => {
  const home = { ...origin, ...origin.candidates[2] };
  const collision = origin.orbits.find(body => body.slot === home.slot).end;
  const start = systemAt(home, 0);
  for (const turn of [collision, steps.length, steps.length + episode2Steps.length]) {
    const system = systemAt(home, turn);
    assert.equal(system.distance, start.distance);
    assert.equal(system.bodies.filter(body => body.slot < system.home).length, 2);
    assert.equal(system.bodies.find(body => body.slot > system.home).kind, 'giant');
    assert.ok(!system.events.includes(orbitalCollision));
    assert.equal(system.planetLoss, undefined);
    assert.equal(system.merged, false);
  }
  const elsewhere = systemAt(origin, collision);
  assert.ok(elsewhere.events.includes(orbitalCollision));
  assert.equal(elsewhere.merged, true);
  assert.ok(!elsewhere.bodies.some(body => body.slot === home.slot));
});

import { biologyTargets, chemistryFailure } from '../src/survival.ts';
test('Одинаковые озёра испаряются вблизи звезды и замерзают вдали', () => {
  const at = (slot) => systemAt({ ...origin, slot, kind: 'rocky', gas: 0, stellarLight: 1, water: 1 }, 2);
  const lakes = [0, 0, 2];
  assert.match(chemistryFailure(lakes, initial.stats, at(0)), /испарилась/);
  assert.equal(chemistryFailure(lakes, initial.stats, at(1)), undefined);
  assert.match(chemistryFailure(lakes, initial.stats, at(6)), /промёрзли/);
  for (const slot of [0, 1, 6]) assert.equal(chemistryFailure([0, 0, 1], initial.stats, at(slot)), undefined);
});

test('У ледяного мира тепло недр компенсирует слабый нагрев звезды', () => {
  const ice = systemAt({ ...origin, slot: 7, kind: 'icy', volcanism: 0 }, 2);
  assert.match(chemistryFailure([1, 0, 0], initial.stats, ice), /замёрзла/);
  assert.equal(chemistryFailure([1, 1, 0], initial.stats, ice), undefined);
});

test('Тепло столкновений объясняется только у каменистой планеты за ледяной', () => {
  for (const seed of [0.5, 0.95]) {
    const system = generateWorld(() => seed);
    for (const body of system.candidates) {
      const hint = selectionClimateHint(systemAt({ ...system, ...body }, 0));
      assert.equal(hint.includes('тепло столкновений'), body.slot === 6);
      if (body.slot === 6) assert.match(hint, /промёрзнуть/);
    }
  }
});

import { generateStar, stars, stellarProfile, turnDuration, stellarEnding } from '../src/game/stars.ts';

test('Генератор даёт все шесть классов с положительным запасом времени', () => {
  const types = [0, 0.2, 0.5, 0.7, 0.9, 0.99].map(value => {
    const profile = generateStar(() => value);
    assert.ok(profile.lifetime > profile.initialAge);
    return profile.star.type;
  });
  assert.deepEqual(types, ['M', 'K', 'G', 'A', 'B', 'O']);
});

test('Возраст звезды и нагрев зависят от прошедшего времени, а не от числа решений', () => {
  const home = { ...origin, ...stellarProfile(stars[3], 0, 1) };
  const early = systemAt(home, 1, 1000);
  const late = systemAt(home, 1, 1120);
  assert.equal(early.remaining, 400);
  assert.equal(late.remaining, 280);
  assert.equal(late.late, true);
  assert.ok(late.flux > early.flux);
  assert.equal(systemAt(home, 50, 1000).remaining, early.remaining);
  assert.equal(systemAt(home, 1, 1500).remaining, 0);
});

test('Адаптация экономит время, ожидание его расходует', () => {
  assert.equal(turnDuration(stars[3], 100, false, 65), 80);
  assert.equal(turnDuration(stars[3], 100, false, 64), 100);
  assert.equal(turnDuration(stars[3], 100, true, 65), 130);
  assert.match(stellarEnding(stars[5], 1), /сверхновой/);
  assert.match(stellarEnding(stars[3], 2), /Клетки/);
  assert.match(stellarEnding(stars[3], 3), /Вид/);
  assert.match(stellarEnding(stars[3], 4), /вместе/);
  assert.match(stellarEnding(stars[3], 5), /общество/);
  assert.match(stellarEnding(stars[3], 6), /цивилизацию/);
  assert.match(stellarEnding(stars[3], 7), /космодрома/);
});

test('Прямоход сохраняет наземную форму до пробуждения разума', () => {
  const cells = play(initial, 1, steps, '1121111111111112131111111');
  const species = play(
    { ...cells, stats: { ...cells.stats, ...initialPopulation(cells.stats) } },
    2,
    episode2Steps,
    '21212133122232232113322212134123312222213231321121121',
  );
  assert.equal(specialization(origin, species.biology), 'Прямоход');
  assert.equal(mindPath(origin, species.biology), 'land');
});

test('Отметки шкал меняются после обязательных проверок на всех планетах', () => {
  for (const route of Object.values(biologyRoutes)) {
    const at = (stage, phase) => route.findIndex(step => step.stage === stage && step.phase === phase);
    const feeding = at(2, 4), refuge = at(5, 4), climate = at(8, 0);
    assert.deepEqual(biologyTargets(route, 0), { vitality: 28, ecosystem: 35, mutability: 30, intellect: 65 });
    assert.equal(biologyTargets(route, feeding).ecosystem, 35);
    assert.equal(biologyTargets(route, feeding + 1).ecosystem, 30);
    assert.deepEqual(biologyTargets(route, refuge), { vitality: 28, ecosystem: 30, mutability: 30, intellect: 65 });
    assert.deepEqual(biologyTargets(route, refuge + 1), { vitality: 12, ecosystem: 14, mutability: 36, intellect: 65 });
    assert.equal(biologyTargets(route, climate).mutability, 36);
    assert.equal(biologyTargets(route, climate + 1).mutability, 1);
  }
});

test('Ресурсы появляются у колонии, обучение — с первыми нейронами на всех планетах', () => {
  for (const route of Object.values(biologyRoutes)) {
    const ids = i => biologyStatsAt(route, i).map(stat => stat.id);
    const cell = ['vitality', 'mutability'];
    const colony = [...cell, 'ecosystem'];
    const neurons = route.findIndex(step => step.title === 'Первые нейроны');
    assert.ok(neurons > 1);
    assert.deepEqual(ids(0), cell);
    for (let i = 1; i < route.length; i++) {
      assert.deepEqual(ids(i), i < neurons ? colony : [...colony, 'intellect'], route[i].title);
    }
  }
});

test('До открытия шкал ожидание и мутации сохраняют наследственные значения', () => {
  const route = biologyRoutes[world.kind];
  const chemistry = { ...initial.stats, complexity: 90, stability: 40 };
  const stats = { ...chemistry, ...initialPopulation(chemistry) };
  const turn = (index, choice) => resolveTurn({
    episode: 2, world, stats, step: route[index], biology: Array(index).fill(0), chemistry: [],
  }, choice);
  const wait = turn(0, waitingChoice(1, 0, stats, 2));
  assert.equal(wait.stats.ecosystem, stats.ecosystem);
  assert.equal(wait.stats.intellect, stats.intellect);
  const neurons = route.findIndex(step => step.title === 'Первые нейроны');
  const learn = route[neurons].choices.find(choice => choice.effect.intellect > 0);
  assert.equal(turn(neurons, learn).stats.intellect, stats.intellect + learn.effect.intellect - 1);
});

test('Снегоходец доступен на холодном берегу и сохраняет форму при потеплении', () => {
  const home = { ...origin, kind: 'rocky', slot: 6, gas: 0, pressure: 8, tidalHeat: true, stellarLight: 2 };
  const biology = Array(38).fill(0);
  biology[37] = 2;
  const path = anatomyPath(biology);
  const world = systemAt(home, 63);
  const step = evolutionRoutes.rocky[38];
  const cold = movementStep(step, home, path, world, [0,0,0]);
  const warm = movementStep(step, home, path, world, [0,1,0]);
  assert.deepEqual(cold.choices.slice(0, 4), warm.choices);
  assert.equal(cold.choices[4].label, msg.movement.yeti.label);
  const choice = resolveTurn({
    world, episode: 2, step: cold, chemistry: [0,0,0], biology,
    stats: { ...initial.stats, vitality: 70, ecosystem: 70, mutability: 70, intellect: 70 },
  }, cold.choices[4]);
  assert.equal(choice.reason, undefined);
  const saved = anatomyPath(JSON.parse(JSON.stringify(choice.biology)));
  assert.equal(specialization({ ...home, gas: 2 }, saved), msg.forms.yeti);
});
