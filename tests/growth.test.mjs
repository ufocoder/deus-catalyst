import test from 'node:test';
import assert from 'node:assert/strict';
import { samples } from '../scripts/form-samples.mjs';
import { evolutionHistory, growthPortraits } from '../src/game/evolutionHistory.ts';
import { evolutionFor, bodyTurn } from '../src/scenarios/evolution.ts';
import { drawGrowth, growthProgress } from '../src/render/growth.ts';

test('Три стадии между колонией и телом без новых ходов для всех 45 форм', () => {
  assert.equal(samples.length, 45);
  for (const {home, path, cell, name} of samples) {
    const choices = Array.from(path, n => +n - 1);
    const records = choices.map((_, age) => ({ age, choice: String(age), intellect: 50 }));
    const history = evolutionHistory(home, evolutionFor(home, 60), choices, records);
    const frames = history.flatMap(growthPortraits);
    assert.deepEqual(frames.filter(f => !f.growth), history);
    const stages = frames.filter(f => f.growth);
    assert.deepEqual(stages.map(f => f.growth), [1,2,3], name);
    const hashes = new Set();
    for (const f of stages) {
      assert.equal(f.turn, bodyTurn + 1);
      assert.equal(f.age, bodyTurn);
      let hash = 0;
      const ctx = { fillRect(x,y,w,h) {
        if (![x,y,w,h].every(Number.isInteger) || x < 0 || y < 0 || x+w > 180 || y+h > 180)
          assert.fail(JSON.stringify({name,x,y,w,h}));
        hash = Math.imul(hash ^ (181*x+y+w), 16777619);
      }};
      drawGrowth(ctx, {...f, home, chemistry:cell.chemistry}, f.growth, 1.2);
      hashes.add(hash);
    }
    assert.equal(hashes.size, 3, name);
  }
});

test('Анимация последовательно показывает каждую стадию и останавливается на первом теле', () => {
  const values = Array.from({ length: 180 }, (_, i) => growthProgress(i/24));
  assert.deepEqual(values, [...values].sort((a,b) => a-b));
  for (const step of [0,1,2,3,4]) assert.ok(values.filter(v => v === step).length >= 4);
  assert.equal(growthProgress(60), 4);
});
