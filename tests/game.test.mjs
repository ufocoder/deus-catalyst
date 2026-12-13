import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld, systemAt, startingConditions } from '../src/world.ts';
import { resolveTurn, initialPopulation, waitingChoice } from '../src/game/turn.ts';
import { steps, planetRoutes } from '../src/scenarios/chemistry.ts';
import { episode2Steps, cloudBiology } from '../src/scenarios/biology.ts';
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

test('На каждой планете доступны все 15 форм тела', () => {
  for (const candidate of origin.candidates) {
    const seen = new Set();
    for (const colony of [0, 1])
      for (const roles of [0, 1, 2])
        for (const shell of [0, 1])
          for (const family of [0, 1, 2]) {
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
  for (const [i, step] of route.entries()) {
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
  let society = founding(species.stats.intellect, species.stats.ecosystem, species.biology[17] === 0);
  for (const decision of campaign(systemAt(origin, steps.length + episode2Steps.length - 1))) {
    society = advance(society, decision, 0);
    assert.equal(society.failure, undefined);
  }
  assert.deepEqual(readiness(society.levels), [4]);
  assert.deepEqual(readiness(repair(society, 4).levels), []);
  assert.equal(society.levels[4], 56);
});

test('Потеря доверия певцов разрушает союз', () => {
  let society = founding(65, 14, false);
  for (const decision of campaign(world).slice(0, 3)) society = advance(society, decision, 2);
  assert.equal(society.levels[0], 0);
  assert.match(society.failure, /Певцы/);
});
