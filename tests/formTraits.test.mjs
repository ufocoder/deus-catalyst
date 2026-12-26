import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { samples } from '../scripts/form-samples.mjs';
import { catalogue } from '../src/game/collection.ts';
import { canLaunch } from '../src/game/flightCheck.ts';
import { bodySummary, formRules, formEffect, specializationHint, traitSummary } from '../src/game/formTraits.ts';
import { resolveTurn, waitingChoice } from '../src/game/turn.ts';
import { msg } from '../src/locales/index.ts';
import { anatomyPath, cellTurns, evolutionRoutes } from '../src/scenarios/evolution.ts';
import { systemAt } from '../src/world.ts';

test('Коллекция содержит 45 разных пар свойств на всех языках', () => {
  const keys = catalogue.forms.map(([id]) => id).sort();
  assert.deepEqual(Object.keys(formRules).sort(), keys);
  assert.deepEqual(samples.map(s => s.id).sort(), keys);
  assert.equal(new Set(Object.values(formRules).map(pair => JSON.stringify(pair))).size, 45);
  for (const language of ['ru', 'zh', 'en']) {
    const copy = JSON.parse(readFileSync(new URL('../src/locales/' + language + '.json', import.meta.url)));
    assert.deepEqual(Object.keys(copy.formTraits).sort(), keys);
    assert.equal(new Set(keys.map(key => copy.forms[key])).size, 45);
    for (const id of keys) {
      assert.equal(copy.formTraits[id].length, 2);
      assert.ok(copy.formTraits[id].every(Boolean));
    }
  }
});

for (const { id, name, home, cell, path } of samples) {
  test(name + ' · оба свойства, ожидание и все эпизоды без смены вида', () => {
    assert.ok(cell);
    const before = anatomyPath(Array.from(path.slice(0, 38), n => Number(n) - 1));
    const hint = specializationHint(home, before, Number(path[38]) - 1);
    if (formRules[id][0][0] > 14) {
      assert.ok(hint.includes(name));
      for (const label of msg.formTraits[id]) assert.ok(hint.includes(label));
    } else {
      assert.equal(hint, undefined);
      assert.deepEqual(bodySummary(home, before), traitSummary(id));
    }
    assert.ok(canLaunch(home, cell, [path], name));
    for (const [side, [turn, pick, stat]] of formRules[id].entries()) {
      const index = cellTurns + turn - 1;
      const biology = Array.from(path.slice(0, index), n => Number(n) - 1);
      const body = anatomyPath(biology);
      const step = evolutionRoutes[home.kind][index];
      const world = systemAt(home, cell.chemistry.length + index, cell.age);
      const stats = { ...cell.stats, vitality: 55, ecosystem: 55, mutability: 55, intellect: 55 };
      const state = { episode: 2, world, step, chemistry: cell.chemistry, stats, biology };
      const effect = formEffect(world, body, turn, pick - 1);
      assert.equal(effect.stat, stat);
      assert.equal(effect.delta, side ? -3 : 3);
      assert.equal(formEffect(world, body, turn, -1), undefined);
      assert.equal(resolveTurn(state, waitingChoice(1, index, stats, 2)).formNote, undefined);
      const outcome = resolveTurn(state, step.choices[pick - 1]);
      assert.equal(outcome.formNote, effect.describe(effect.delta));
      assert.ok(outcome.entry.includes(msg.formTraits[id][side]));
      assert.ok(traitSummary(id)[side].includes(outcome.formNote));
      // A third choice never receives either modifier, even on a shared turn.
      assert.ok(step.choices.some((_, i) => !formEffect(world, body, turn, i)));
    }
  });
}
