import test from 'node:test';
import assert from 'node:assert/strict';
import { samples } from '../scripts/form-samples.mjs';
import { evolutionHistory, trailPortraits } from '../src/game/evolutionHistory.ts';
import { evolutionFor } from '../src/scenarios/evolution.ts';
import { branchGrowth, drawBranch, hasBranch } from '../src/render/branches.ts';
import { maturation } from '../src/render/maturation.ts';
import { evolvedForm } from '../src/game/formTraits.ts';

test('Семь веток проходят 39 стадий без дополнительных решений', () => {
  const branches = samples.filter(s => hasBranch(s.id));
  assert.equal(branches.length, 7);
  for (const { id, home, path } of branches) {
    const choices = [...path].map(c => Number(c) - 1);
    const records = choices.map((_, age) => ({ age, choice: String(age), intellect: 50 }));
    const history = evolutionHistory(home, evolutionFor(home, 60), choices, records, false, true);
    const frames = history.flatMap(trailPortraits);
    assert.equal(frames.length, 39, id);
    assert.equal(frames.at(-1).turn, choices.length);
    assert.equal(evolvedForm(home, frames.at(-1).biology), id);
    assert.deepEqual(frames.slice(22,25).map(f => f.turn), [39,39,39]);
    const ages = frames.slice(17).map(f => branchGrowth(f.biology, f.adaptation ?? 1, maturation(f)));
    assert.ok(ages.every((age,i) => !i || age > ages[i-1]), id + ' ' + ages);
    assert.equal(ages.at(-1), 1);
  }
});

test('У семи веток на стадиях 18–21 свои анимированные силуэты без подложки предка', () => {
  function portrait(id, stage, time) {
    const pixels = new Set();
    drawBranch({
      scale() {},
      fillRect(x, y, w, h) {
        assert.ok([x, y, w, h].every(Number.isInteger));
        assert.ok(x >= -90 && y >= -90 && x + w <= 90 && y + h <= 90, id);
        for (let i = 0; i < w; i++) pixels.add((y + 90) * 180 + x + i + 90);
      },
    }, id, time, branchGrowth(Array(14 + stage).fill(0), 0, 0));
    assert.ok(pixels.size > 1000, id);
    return [...pixels].sort((a,b) => a - b).join(',');
  }
  const shapes = new Set();
  for (const { id } of samples.filter(s => hasBranch(s.id))) {
    for (let stage = 0; stage < 4; stage++) {
      const shape = portrait(id, stage, 0);
      assert.ok(shape !== portrait(id, stage, 1.1), id);
      shapes.add(shape);
    }
  }
  assert.equal(shapes.size, 28);
});
