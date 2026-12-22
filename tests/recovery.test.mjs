import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld, systemAt, startingConditions } from '../src/world.ts';
import { chemistryStrategy } from '../src/game/lifeChance.ts';
import { cellStrategy, creatureStrategy } from '../src/game/flightCheck.ts';
import { communityStrategy, foundationStrategy, mindStrategy } from '../src/game/preview.ts';
import { planetRoutes } from '../src/scenarios/chemistry.ts';
import { anatomyPath, evolutionRoutes } from '../src/scenarios/evolution.ts';
import { movementStep } from '../src/scenarios/movement.ts';
import { initialPopulation, resolveTurn, waitingChoice } from '../src/game/turn.ts';
import { novaRisks, turnRecovery } from '../src/game/turnRecovery.ts';
import { turnWarning, defeatWarning } from '../src/game/warnings.ts';
import { decisive } from '../src/game/recovery.ts';
import { statStatus } from '../src/game/indicators.ts';
import { communityOptions, mindOptions, settlementOptions } from '../src/game/scoreRecovery.ts';
import { awaken, curriculum } from '../src/game/mind.ts';
import { meet } from '../src/game/community.ts';
import { firstSettlement, foundationStory } from '../src/game/foundation.ts';
import { projectForecast, repairDeficit } from '../src/game/projectRecovery.ts';
import { campaign } from '../src/society.ts';
import { projects } from '../src/game/horizons.ts';
import { stellarProfile, stars } from '../src/game/stars.ts';

const home = { ...generateWorld(() => .5), kind: 'rocky' };
const world = systemAt(home, 0);
const route = evolutionRoutes.rocky;
const initial = {
  stats: { ...startingConditions(world), energy: 100, concentration: 100, stability: 100,
    complexity: 100, vitality: 60, ecosystem: 60, mutability: 30, intellect: 30 },
  chemistry: Array.from(chemistryStrategy, c => Number(c) - 1), biology: [],
};

function choices(state, i) {
  const step = movementStep(route[i], home, anatomyPath(state.biology));
  const turn = { ...state, step, episode: 2, world: systemAt(home, 25 + i) };
  return [...step.choices, waitingChoice(1, i, state.stats, 2)]
    .map(choice => resolveTurn(turn, choice))
    .map(turnRecovery(home, route, 2, i, home.initialAge, 1));
}

test('Передача опыта зависит от обучения и текущего решения, в том числе после встречи с соседями', () => {
  for (const planning of [-1, 0, 1, 2]) for (const alarm of [-1, 0, 1, 2]) {
    const biology = Array(52).fill(0);
    biology[49] = planning;
    biology[51] = alarm;
    const stats = { ...initial.stats, vitality: 96, mutability: 73, ecosystem: 70, intellect: 71 };
    const turns = choices({ ...initial, stats, biology }, 52);
    for (const next of turns.slice(0, 2)) {
      assert.equal(next.reason, undefined);
      assert.equal(turnWarning(next, [], Infinity, true), undefined);
    }
    for (const next of turns.slice(2)) assert.match(turnWarning(next, [], Infinity, true), /обучения/);
    const low = choices({ ...initial, stats: { ...stats, intellect: 10 }, biology }, 52);
    assert.ok(low.every(turn => turn.reason));
  }
});

test('При запасе пищи 26 и обучении 85 оба способа передачи опыта доступны на всех планетах', () => {
  const stats = { ...initial.stats, vitality: 67, mutability: 80, ecosystem: 26, intellect: 85 };
  for (const kind of ['giant', 'rocky', 'icy']) {
    const planet = { ...generateWorld(() => .54), kind };
    const steps = evolutionRoutes[kind], index = steps.length - 1;
    const system = systemAt(planet, 25 + index, 1800);
    for (const planning of [-1, 0, 1, 2]) for (const alarm of [-1, 0, 1, 2]) {
      const biology = Array(index).fill(0);
      biology[49] = planning;
      biology[51] = alarm;
      const step = movementStep(steps[index], planet, anatomyPath(biology));
      const state = { ...initial, world: system, stats, biology, step, episode: 2 };
      const results = [...step.choices, waitingChoice(1, index, stats, 2)]
        .map(choice => resolveTurn(state, choice))
        .map(turnRecovery(planet, steps, 2, index, 1800, 1));
      assert.deepEqual(results.map(r => !!r.reason), [false, false, true, true]);
      assert.deepEqual(results.map(r => !!turnWarning(r, r.critical, system.remaining, true)),
        [false, false, true, true]);
    }
  }
});

test('Адаптация 15 на общем ритме — решающий выбор, после него ещё два вопроса', () => {
  let state = initial;
  for (const [i, key] of [...'1232133133111313212334'].entries()) {
    state = choices(state, i)[+key - 1];
    assert.equal(state.reason, undefined);
  }
  assert.equal(state.stats.mutability, 15);
  const options = choices(state, 22);
  const red = decisive(options, o => !!o.reason, o => o.critical.includes('mutability'));
  assert.equal(statStatus(15, 36, false, red), 'critical');
  assert.equal(options[0].stats.mutability, 11);
  assert.equal(options[0].early, true);
  assert.deepEqual(options[0].critical, ['mutability']);
  assert.match(options[0].reason, /Адаптация/);
  assert.equal(options[3].early, true);
  assert.equal(options[1].reason, undefined);
  const growth = choices(options[1], 23)[1];
  assert.equal(choices(growth, 24)[0].reason, undefined);
});

test('Ожидание тоже может спасти колонию, ранний выбор одиночной жизни сохраняет свою концовку', () => {
  let state = initial;
  for (const [i, key] of [...'11321341431241434313'].entries()) {
    const turns = choices(state, i);
    if (i === 10) {
      assert.equal(turns[2].survived, true);
      assert.equal(turns[2].early, false);
    }
    state = turns[+key - 1];
    assert.equal(state.reason, undefined);
  }
  const options = choices(state, 20);
  assert.equal(options[0].early, true);
  assert.equal(options[3].reason, undefined);
});

test('Успешные пути через химию, клетки и существ сохраняются', () => {
  let state = { stats: startingConditions(world), chemistry: [], biology: [] };
  for (const [i, key] of [...chemistryStrategy].entries()) {
    const step = planetRoutes.rocky[i];
    const turn = resolveTurn({ ...state, step, episode: 1, world: systemAt(home, i) }, step.choices[+key - 1]);
    state = turnRecovery(home, planetRoutes.rocky, 1, i, home.initialAge, 1)(turn);
    assert.equal(state.reason, undefined, step.title);
  }
  state.stats = { ...state.stats, ...initialPopulation(state.stats) };
  for (const [i, key] of [...cellStrategy + creatureStrategy].entries()) {
    state = choices(state, i)[+key - 1];
    assert.equal(state.reason, undefined, route[i].title);
  }
});

test('Сверхновая оставляет шанс при достаточной защите и органике', () => {
  const nova = { ...home, ...stellarProfile(stars.find(s => s.type === 'O'), 0, 1) };
  const stats = startingConditions(systemAt(nova, 0));
  assert.deepEqual(novaRisks(nova, 0, nova.initialAge, 1, stats)[0], []);
  assert.ok(novaRisks(nova, 1, nova.initialAge, 1, { ...stats, complexity: 12 })[0].includes('complexity'));
});

test('Разум, общество и поселения сохраняют выигрышную последовательность', () => {
  function play(start, strategy, forecast) {
    return [...strategy].reduce((s, key) => {
      const o = forecast(s)[+key - 1];
      assert.equal(o.failure, undefined, o.label);
      return o.next;
    }, start);
  }
  const lessons = curriculum('water', home.kind);
  const mind = play(awaken(initial.stats, 'water'), mindStrategy, s => mindOptions(s, lessons));
  for (let crisis = 0; crisis < 4; crisis++) {
    const community = play(meet(mind, crisis), communityStrategy, s => communityOptions(s, mind));
    const city = firstSettlement(mind, community);
    const story = foundationStory('water', mind, city.charter);
    play(city, foundationStrategy, s => settlementOptions(s, story));
  }
});

test('Совместимость решений и защита за прошлый ход меняют достижимость', () => {
  const option = (a, b) => ['', [a, b, 0, 0], ''];
  const story = [
    { options: [option(0,0), option(5,0), option(0,5)] },
    { options: [option(5,0), option(0,5), option(0,0)] },
  ];
  const state = { scores: [45,45,50,50], choices: [] };
  const turns = settlementOptions(state, story);
  assert.deepEqual(turns[0].risks.toSorted(), [0,1]);
  assert.equal(turns[0].early, true);
  // A pending discovery can supply the missing five points before the final choice.
  assert.equal(settlementOptions(state, story, 1)[0].failure, undefined);
  assert.equal(turns[1].failure, undefined);
  story[1].protection = { turn: 0, choice: 0, resource: 0, gain: 5, note: '' };
  assert.equal(settlementOptions(state, story)[0].failure, undefined);
});

test('Космическому проекту нужны общие резервы, технология увеличивает эффект ремонта', () => {
  const goals = projects.flight.goals;
  // The workshop needs 25 points, power needs 12. Only automation can repair both in two turns.
  const city = { course: 'union', horizon: 'flight', technology: 0, path: Array(16).fill(0),
    levels: [goals[0], goals[1], goals[2] - 25, goals[3] + 5, goals[4] - 12], events: { council: 1 } };
  assert.deepEqual(repairDeficit(city, goals, 2), [2,4]);
  assert.ok(projectForecast(world, campaign(world), city, 2).failure);
  assert.equal(projectForecast(world, campaign(world), { ...city, technology: 1 }, 2).failure, undefined);
  assert.equal(projectForecast(world, campaign(world), { ...city, path: city.path.slice(1) }, 2).failure, undefined);
});

test('Разум и общество предупреждают до финального вопроса, в том числе при ожидании', () => {
  const mind = awaken(initial.stats, 'land');
  const story = curriculum('land', 'rocky');
  const lessons = mindOptions({ ...mind, scores: [39,80,80,80], choices: Array(story.length - 2).fill(0) }, story);
  const meetings = communityOptions({ ...meet(mind, 0), scores: [34,80,80,80], choices: Array(14).fill(0) }, mind);
  for (const options of [lessons, meetings]) {
    assert.equal(options[1].failure, undefined);
    for (const i of [0,2,3]) {
      assert.equal(options[i].early, true);
      assert.deepEqual(options[i].risks, [0]);
    }
  }
  assert.equal(lessons[0].ending, 'adaptation');
});

test('Остановка ветви и нехватка времени видны до выбора при обеих сложностях', () => {
  let state = initial;
  for (const [i, key] of [...cellStrategy.slice(0, 10)].entries()) state = choices(state, i)[+key - 1];
  const [colony, , single, wait] = choices(state, 10);
  for (const detailed of [true, false]) {
    assert.equal(turnWarning(colony, [], Infinity, detailed), undefined);
    for (const next of [single, wait]) {
      assert.equal(next.survived, true);
      assert.match(turnWarning(next, [], Infinity, detailed), /заверш/i);
    }
    assert.ok(turnWarning(colony, [], colony.elapsed, detailed));
    assert.ok(turnWarning(undefined, ['Органика'], Infinity, detailed));
    assert.equal(turnWarning(undefined, [], Infinity, detailed), undefined);
  }
  assert.doesNotMatch(defeatWarning(false, ['Органика'], 'Перегрев'), /Органика|Перегрев/);
  assert.match(defeatWarning(true, ['Органика']), /Органика/);
});
