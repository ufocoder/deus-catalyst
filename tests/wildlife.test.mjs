import test from 'node:test';
import assert from 'node:assert/strict';
import { samples } from '../scripts/form-samples.mjs';
import { systemAt } from '../src/world.ts';
import { anatomyPath, evolutionRoutes } from '../src/scenarios/evolution.ts';
import { habitatState, instincts, Wildlife, wildlifeFPS, breedingSeason } from '../src/game/wildlife.ts';
import { observedHabitat } from '../src/game/observedHabitat.ts';
import { resolveTurn, waitingChoice } from '../src/game/turn.ts';
import { msg } from '../src/locales/index.ts';

const stats = { ecosystem: 75, vitality: 70, mutability: 60, intellect: 50 };
function scene({ home, path, cell }) {
  const world = systemAt(home, 69, cell.age);
  const body = anatomyPath(Array.from(path, k => Number(k) - 1));
  return habitatState(world, body, cell.chemistry, stats, 10);
}
function advance(patch, seconds) {
  for (let i = 0; i < seconds * wildlifeFPS; i++) patch.step();
  return patch;
}

test('Всем формам назначены отдельные сочетания повадок', () => {
  assert.deepEqual(Object.keys(instincts).sort(), samples.map(s => s.id).sort());
  assert.equal(new Set(Object.values(instincts).map(p => JSON.stringify(p))).size, 45);
});
for (const sample of samples) {
  test(sample.name + ' · кормление, взаимодействие, потомство и смена климата', () => {
    const env = scene(sample);
    assert.equal(env.id, sample.id);
    const patch = new Wildlife({ ...env, weather: 'calm' });
    const actions = new Set();
    for (let i = 0; i < 45 * wildlifeFPS; i++) {
      patch.step();
      actions.add(patch.action);
      assert.ok(msg.wildlife[patch.action]);
      assert.ok(patch.energy >= 0 && patch.energy <= 100);
      assert.ok(patch.adult.x > 0 && patch.adult.x < 180 && patch.adult.y > 0 && patch.adult.y < 180);
    }
    assert.ok(actions.has(patch.hunt) && actions.has(env.social));
    assert.ok(patch.catchCount >= 2 && patch.encounters >= 2);
    assert.ok(patch.births >= 1 && patch.departures >= 1);
    const scarce = { ...env, food: 12, weather: 'hunger' };
    assert.equal(advance(new Wildlife(scarce), 40).births, 0);
    assert.equal(breedingSeason(scarce), -1);
    for (const weather of ['cold','heat','storm','flare']) {
      const first = new Wildlife({ ...env, weather });
      first.step();
      assert.equal(first.action, 'shelter');
      advance(first, 22);
      assert.ok(first.catchCount && first.adaptation === 1);
      assert.deepEqual(advance(new Wildlife({ ...env, weather }), 22.05), first);
    }
  });
}

test('Соседние виды реагируют на отношения и не приходят до знакомства', () => {
  const sample = samples.find(s => s.id === 'deepSinger');
  const body = anatomyPath(Array.from(sample.path, n => Number(n) - 1));
  const history = { known: new Set(), singers: 0, weavers: 0 };
  const game = { origin: () => sample.home, planet: () => systemAt(sample.home, 69), biology: () => body,
    decisions: () => sample.cell.chemistry, stats: () => stats, neighbours: () => history, successor: () => undefined };
  assert.equal(observedHabitat(game, 10).visitor, undefined);
  history.known.add('singers');
  history.known.add('weavers');
  for (const [trust, reaction] of [[-1,'contest'], [0,'signal'], [8,'share']]) {
    history.singers = history.weavers = trust;
    const patch = new Wildlife(observedHabitat(game, 10));
    assert.equal(patch.contact, reaction);
    advance(patch, 20);
    assert.ok(patch.visits > 0);
  }
  assert.equal(observedHabitat(game, 10, undefined, { isolated: true }).visitor, undefined);
});

test('Эффект сезона зависит от пищи, ожидание и длительность просмотра не дают бонус', () => {
  const { home, cell, path } = samples.find(s => s.id === 'iceSeal');
  const step = evolutionRoutes.icy[44];
  const state = { world: systemAt(home, 69), step, episode: 2, stats: { ...cell.stats, ...stats },
    chemistry: cell.chemistry, biology: Array.from(path.slice(0,44), n => Number(n) - 1) };
  const good = resolveTurn(state, step.choices[1]);
  assert.ok(good.ecologyNote.includes(msg.wildlife.born));
  assert.ok(good.entry.includes(good.ecologyNote));
  advance(new Wildlife(scene(samples[0])), 60);
  assert.deepEqual(resolveTurn(state, step.choices[1]), good);
  const low = resolveTurn({ ...state, stats: { ...state.stats, ecosystem: 17 } }, step.choices[1]);
  assert.ok(low.ecologyNote.includes(msg.wildlife.low));
  assert.equal(good.stats.vitality - low.stats.vitality, 2);
  assert.equal(resolveTurn(state, waitingChoice(1,44,state.stats,2)).ecologyNote, undefined);
});
