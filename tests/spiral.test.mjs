import test from 'node:test';
import assert from 'node:assert/strict';
import { spiralStage } from '../src/render/spiral.ts';
import { maturation } from '../src/render/maturation.ts';
import { maturitySlots } from '../src/maturitySlots.ts';

test('Спираль сохраняет порядок роста от первого тела до взрослой формы', () => {
  const biology = [0, 0, 0, 0];
  const stages = [spiralStage({ biology }, 0)];
  for (const slot of [4, 5, 8, 7, 9, 10, 11, 12, 13, 14, 15, 16, 27]) {
    biology[slot] = 0;
    stages.push(spiralStage({ biology }, 0));
  }
  biology[28] = 0;
  for (const adaptation of [.31, .49]) stages.push(spiralStage({ biology, adaptation }, 0));
  for (const slot of maturitySlots) {
    biology[slot] = 0;
    stages.push(spiralStage({ biology }, maturation({ biology, stage: 6 })));
  }
  assert.deepEqual(stages, Array.from({ length: 31 }, (_, i) => 9 + i));
});
