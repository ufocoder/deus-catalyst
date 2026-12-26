import test from 'node:test';
import assert from 'node:assert/strict';
import { samples } from '../scripts/form-samples.mjs';
import { cellTurns, successionTurn } from '../src/scenarios/evolution.ts';
import { nextGeneration, seedEcosystem, succession, total } from '../src/game/ecosystem.ts';
import { evolvedForm } from '../src/game/formTraits.ts';
import { canLaunch } from '../src/game/flightCheck.ts';
import { readProgress, saveProgress } from '../src/game/progress.ts';
import { systemAt } from '../src/world.ts';

test('Все 45 форм доходят до запуска с переписью на каждом ходу', () => {
  const available = new Set();
  for (const { id, home, cell, name, path } of samples) {
    let state;
    const chapters = new Set();
    const won = canLaunch(home, cell, [path], name, (chapter, world, stats, body, event) => {
      chapters.add(chapter);
      const player = evolvedForm(world, body);
      if (chapter === 2) {
        state = seedEcosystem(world, cell.chemistry, player);
        for (const s of state.species) available.add(s.id);
        return;
      }
      const previous = state;
      state = nextGeneration(state, world, cell.chemistry, stats.ecosystem, stats.vitality, player, event,
        chapter === 3 && previous.turn < successionTurn - cellTurns);
      assert.equal(state.turn, previous.turn + 1);
      assert.ok(total(state.species.find(s => s.id === player)) > 0);
      for (const [i, s] of state.species.entries()) {
        const before = previous.species[i];
        assert.ok(s.counts.every(n => Number.isInteger(n) && n >= 0));
        assert.equal(total(s), (before ? total(before) : 0) + s.births - s.deaths);
        if (before?.extinct) assert.equal(s.extinct, before.extinct);
        if (before) assert.ok(s.migrants <= total(before));
      }
    });
    assert.ok(won, id);
    assert.deepEqual([...chapters], [2,3,4,5,6,7]);
    assert.ok(state.species.filter(s => !s.extinct).length >= state.species.length * .7);
    assert.ok(state.species.reduce((sum,s) => sum + total(s), 0) < 40000);
  }
  assert.equal(available.size, 45);
});

const { home, cell } = samples.find(s => s.id === 'iceSeal');
const world = systemAt(home, 68, cell.age);
const start = seedEcosystem(world, cell.chemistry);
const step = (e, event) => nextGeneration(e, world, cell.chemistry, 65, 65, 'iceSeal', event);

test('Миграция зависит от климата, исчезнувшие популяции не возрождаются', () => {
  const calm = step(start), cold = step(start, 'freeze');
  assert.equal(start.species.length, 29);
  assert.notDeepEqual(calm.species.map(s => s.migrants), cold.species.map(s => s.migrants));
  assert.ok(calm.species.some(s => s.births && s.migrants && s.deaths));
  const lost = succession(calm, 'iceWalker', 'iceSeal');
  assert.equal(total(lost.species.find(s => s.id === 'iceWalker')), 0);
  assert.ok(total(calm.species.find(s => s.id === 'iceWalker')));
  const rare = { ...start, species: start.species.map(s => s.id === 'iceWalker' ? { ...s, counts: [0,1,0] } : s) };
  const failed = step(rare);
  assert.equal(failed.species.find(s => s.id === 'iceWalker').extinct, 1);
  assert.equal(total(step(failed).species.find(s => s.id === 'iceWalker')), 0);
});

test('Сеанс и контрольная точка восстанавливают разные поколения без повторного хода', t => {
  let saved;
  globalThis.localStorage = { setItem: (_, value) => saved = value, getItem: () => saved };
  t.after(() => { delete globalThis.localStorage; });
  const state = step(step(start), 'freeze');
  assert.ok(saveProgress({ screen:'game', episode:2, splitBiology:true, stats:cell.stats, age:cell.age,
    history:[], lineage:[], decisions:cell.chemistry, biology:[], origin:{ ...home, forecast:{planets:new Map()} },
    ecosystem:state, checkpoint:{number:3, stats:cell.stats, ecosystem:start} }));
  const restored = readProgress();
  assert.deepEqual(restored.ecosystem, state);
  assert.deepEqual(step(restored.ecosystem), step(state));
  assert.deepEqual(step(step(restored.checkpoint.ecosystem), 'freeze'), state);
});
