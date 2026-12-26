import test from 'node:test';
import assert from 'node:assert/strict';
import { samples } from '../scripts/form-samples.mjs';
import { checkPaths } from '../scripts/legacy-routes.mjs';
import { applyLegacy, freshLegacy, legacyNote, legacySummary, profiles } from '../src/game/formLegacy.ts';
import { formRules } from '../src/game/formTraits.ts';
import { ambition, ambitions } from '../src/game/civilizations.ts';
import { routes } from '../src/game/horizons.ts';
import { epilogue } from '../src/game/civilizationLegacy.ts';
import { msg } from '../src/locales/index.ts';
import { saveProgress, readProgress } from '../src/game/progress.ts';

test('Все 45 форм имеют разные сочетания наследуемых свойств', () => {
  assert.deepEqual(Object.keys(profiles).sort(), Object.keys(formRules).sort());
  assert.equal(new Set(Object.values(profiles).map(p => JSON.stringify(p))).size, 45);
});

for (const sample of samples) {
  const { id, name } = sample;
  test(name + ' · свойства в эпизодах 4–7 и оба типа финала', () => {
    const stages = [4, 5, 6, 7, 'city'];
    const labels = ['a', 'b', 'c', 'd', 'e'];
    assert.equal(legacySummary(id).length, stages.length);
    for (const [i, stage] of stages.entries()) {
      const [good, weak] = profiles[id][i];
      assert.notEqual(good, weak);
      const state = freshLegacy(id);
      const before = [40,40,40,40,40];
      const next = [...before];
      next[good] += 5;
      next[weak] -= 5;
      const base = [...next];
      assert.deepEqual(applyLegacy(state, stage, before, next, true), {});
      assert.deepEqual(next, base);
      const after = applyLegacy(state, stage, before, next);
      const amount = stage === 'city' ? 1 : 2;
      assert.equal(next[good], 45 + amount);
      assert.equal(next[weak], 35 - amount);
      const text = legacyNote(state, after, stage, labels);
      for (const trait of msg.formTraits[id]) assert.ok(text.includes(trait));
      assert.deepEqual(state, { formLegacy: { id } });
      const again = [...base];
      applyLegacy(after, stage, before, again);
      assert.deepEqual(again, base);
    }
    const paths = checkPaths(sample);
    const goals = [...routes.flat(), ...Object.values(ambitions).flat()];
    assert.deepEqual(paths.map(p => p.goal).sort(), goals.sort());
    for (const { way, goal, mind, community, town, final } of paths) {
      for (const state of [mind, community, town, final]) assert.equal(state.formLegacy.id, id);
      for (const state of [mind, community, town]) {
        assert.ok(state.formLegacy.benefit && state.formLegacy.cost);
        assert.ok(state.scores.every(n => n >= 50));
      }
      assert.ok(final.formLegacy.cost || final.formLegacy.benefit);
      assert.equal(way === 'engineer' ? final.horizon : ambition(final), goal);
      for (const trait of msg.formTraits[id]) assert.ok(epilogue(mind, town, goal).includes(trait));
    }
  });
}

test('Сохранение не обновляет потраченные свойства, новый эпизод обновляет', t => {
  const storage = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    setItem: (key, value) => storage.set(key, value), getItem: key => storage.get(key),
  } });
  t.after(() => { delete globalThis.localStorage; });
  const { mind, community, town, final } = checkPaths(samples[0]).at(-1);
  const data = { screen: 'civilization', episode: 2, checkpoint: { number: 7, stats: {} }, stats: {},
    age: 12, lineage: [], history: [], decisions: [], biology: [], splitBiology: true,
    origin: { star: {}, forecast: { planets: new Map() } },
    heritage: mind, community, foundation: town, city: { society: final } };
  assert.ok(saveProgress(data));
  const saved = readProgress();
  for (const key of ['heritage', 'community', 'foundation'])
    assert.deepEqual(saved[key].formLegacy, data[key].formLegacy);
  assert.deepEqual(saved.city.society.formLegacy, final.formLegacy);
  assert.deepEqual(freshLegacy(saved.heritage.formLegacy.id), { formLegacy: { id: samples[0].id } });
});
