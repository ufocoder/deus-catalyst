import test from 'node:test';
import assert from 'node:assert/strict';
import { practiceHints, practiceStep, practiceTurn } from '../src/game/practices.ts';
import { civilizationStory, fateStory, startFate } from '../src/game/civilizations.ts';
import { foundationStory, settle } from '../src/game/foundation.ts';
import { awaken, curriculum } from '../src/game/mind.ts';
import { culturalLessons } from '../src/game/culture.ts';
import { mindOptions, settlementOptions } from '../src/game/scoreRecovery.ts';
import { evolutionHistory } from '../src/game/evolutionHistory.ts';
import { evolutionRoutes, successionTurn } from '../src/scenarios/evolution.ts';
import { generateWorld, startingConditions, systemAt } from '../src/world.ts';
import { playableSystem } from '../src/game/lifeChance.ts';
import { planetRoutes } from '../src/scenarios/chemistry.ts';
import { resolveTurn } from '../src/game/turn.ts';
import { turnRecovery } from '../src/game/turnRecovery.ts';
import { nextDiscovery } from '../src/game/rareEvents.ts';

const mind = { ...awaken({ vitality: 70, ecosystem: 70, intellect: 80 }, 'arms'), habitat: 'water' };
const initial = [60, 60, 60, 60];
const seed = (way, choice) => practiceTurn(undefined, practiceStep(way, 0), choice, initial, initial.slice()).practice;

test('a living crop ripens after two decisions including a wait, exactly once', () => {
  const crop = seed('bio', 1);
  const scores = initial.slice();
  const next = practiceTurn(crop, {}, 3, initial, scores).practice;
  assert.equal(crop.left, 2);
  assert.equal(next.left, 1);
  assert.deepEqual(scores, initial);
  assert.equal(practiceTurn(next, {}, 0, initial, scores).practice, undefined);
  assert.deepEqual(scores, [60,69,60,60]);
});

test('returning to depleted grounds changes the hint and the harvest', () => {
  const resting = seed('eco', 0);
  const step = practiceStep('eco', 1);
  const hints = practiceHints(step, resting).why;
  assert.notEqual(hints[0], step.why[0]);
  assert.equal(hints[1], step.why[1]);
  const scores = initial.slice();
  const rotated = practiceTurn(resting, step, 0, initial, scores).practice;
  assert.equal(scores[0], 52);
  practiceTurn(rotated, step, 1, initial, scores);
  assert.equal(scores[0], 56);
});

test('nomads can complete their route across a save and the episode boundary', () => {
  const step = practiceStep('nomad', 1);
  const practice = practiceTurn(seed('nomad', 0), step, 1, initial, initial.slice()).practice;
  const town = JSON.parse(JSON.stringify({ practice, scores: initial, choices: [], retreated: true }));
  const fate = startFate(town, 'nomad', mind);
  assert.ok(!fate.retreated);
  const scores = initial.slice();
  assert.deepEqual(practiceTurn(fate.practice, step, 0, initial, scores).practice.stops, [0]);
  assert.deepEqual(scores, initial);
  const next = practiceTurn(fate.practice, step, 2, initial, scores);
  assert.deepEqual(scores, [60,60,69,66]);
  assert.deepEqual(next.practice.stops, [2]);
  assert.deepEqual(town.practice.stops, [0,1]);
});

test('symbionts spend one colony in a crisis, backups cover only the selected resource', () => {
  const scores = [42,60,60,45];
  const saved = practiceTurn(seed('sym', 2), { danger: 'storm' }, 1, initial, scores);
  assert.equal(saved.practice.colonies, 1);
  assert.deepEqual(scores, [50,60,60,45]);
  const copy = seed('info', 2);
  assert.equal(practiceTurn(copy, {}, 0, initial, scores).practice, copy);
  scores[2] -= 14;
  assert.equal(practiceTurn(copy, {}, 0, initial, scores).practice, undefined);
  assert.equal(scores[2], 55);
});

test('a retreat spends a surplus once and cannot replace a final treaty', () => {
  const step = { options: [['loss', [-9,0,0,0], '']] };
  const town = { way: 'eco', scores: [7,80,63,59], choices: [] };
  const result = settle(town, [step, step], 0);
  assert.ok(result.warning);
  assert.deepEqual(result.next.scores, [10,66,63,59]);
  assert.equal(result.next.retreated, true);
  assert.ok(settle({ ...town, retreated: true }, [step, step], 0).failure);
  assert.ok(settle(town, [step], 0).failure);
});

test('the fourth chapter permits a costly generation only when stranded', () => {
  const state = { ...mind, choices: [3,3,3,2,0,3,1], scores: [34,22,10,20] };
  const lessons = culturalLessons(curriculum('arms', 'rocky'), state);
  const blocked = mindOptions({ ...state, regrouped: true }, lessons);
  assert.ok(blocked.every(o => o.failure));
  const options = mindOptions(state, lessons);
  const saved = options.findIndex(o => !o.failure);
  assert.ok(saved >= 0 && saved < 3);
  assert.equal(options[saved].duration, blocked[saved].duration * 2);
  assert.ok(options[saved].warning && options[saved].next.regrouped);
  assert.ok(options[3].failure);
  assert.ok(!mindOptions(mind, lessons).some(o => o.next.regrouped));
});

test('a reward chain must work with a single choice per event', () => {
  const state = { scores: [45,45,50,50], choices: [] };
  const step = { options: Array(3).fill(['hold', [0,0,0,0], '']) };
  const event = (at, index) => ({ at, until: Infinity,
    alternatives: scores => [scores.map((v, j) => v + (index === j ? 5 : 0))] });
  const play = index => settlementOptions(state, [step, step, step], {
    ...event(1, 0), until: 2, follow: () => event(2, index),
  })[0];
  assert.ok(play(0).early);
  assert.ok(!play(1).failure);
});

test('the old branch and its successor keep distinct portraits at the same age', () => {
  const home = { ...generateWorld(() => .5), kind: 'rocky' };
  const route = evolutionRoutes.rocky;
  const choices = route.map(() => 0);
  const records = route.map((_, age) => ({ age, choice: 'A', intellect: 40 }));
  records[successionTurn - 1].successor = { id: 'singers', path: route.map(() => 1) };
  const frames = evolutionHistory(home, route, choices, records, true);
  const pair = frames.filter(f => f.age === successionTurn - 1);
  assert.equal(pair.length, 2);
  assert.equal(pair[0].biology[0], 0);
  assert.equal(pair[1].biology[0], 1);
  assert.equal(frames.at(-1).biology[0], 1);
  assert.ok(frames[0].cell);
  assert.ok(!frames.at(-1).cell);
});

test('warn before committing to a mixture that cannot withstand stellar stress', () => {
  let n = 84619;
  const random = () => (n = n * 16807 % 2147483647) / 2147483647;
  const worlds = [];
  while (worlds.length < 3) {
    const w = playableSystem(0, () => generateWorld(random));
    if (w.star.type !== 'O') worlds.push(w);
  }
  for (const [home, run, blocked] of [[worlds[1],11,2], [worlds[2],5,0]]) {
    const route = planetRoutes[home.kind];
    let age = home.initialAge;
    let state = { stats: startingConditions(systemAt(home, 0, age)), chemistry: [], biology: [] };
    for (const [i, choice] of [0,2].entries()) {
      state = resolveTurn({ ...state, world: systemAt(home, i, age), episode: 1, step: route[i] }, route[i].choices[choice]);
      age = Math.round((age + state.elapsed) * 1e6) / 1e6;
    }
    const check = turnRecovery(home, route, 1, 2, age, run, nextDiscovery(home, 1, 2), []);
    const options = route[2].choices.map(c => check(resolveTurn({
      ...state, world: systemAt(home, 2, age), episode: 1, step: route[2],
    }, c)));
    assert.ok(options[blocked].early);
    assert.ok(options.some(o => !o.reason));
  }
});

test('mandatory forks forecast only playable choices and keep their own story', () => {
  const language = { ...mind, choices: [0,1,2], scores: initial };
  assert.equal(mindOptions(language, culturalLessons(curriculum('arms', 'rocky'), language)).length, 3);
  const base = foundationStory('water', mind);
  const town = { scores: initial, choices: [] };
  const options = s => settlementOptions(s, civilizationStory(base, mind, s), Infinity, mind);
  const families = options(town);
  assert.equal(families.length, 3);
  const ways = options(families[0].next);
  assert.deepEqual(ways.map(o => o.next.way), ['eco','bio','nomad']);
  for (const { next } of ways) {
    assert.equal(options(next).length, 4);
    const fate = startFate(next, next.way, mind);
    assert.equal(settlementOptions(fate, fateStory(fate, mind), Infinity, mind).length, 3);
  }
});
