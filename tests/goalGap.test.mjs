import test from 'node:test';
import assert from 'node:assert/strict';
import { goalGap } from '../src/game/goalGap.ts';

test('goal hint selects the largest remaining deficit, keeping display order on ties', () => {
  assert.deepEqual(goalGap([60,43,38,38], [50,50,50,50]), {index:2, missing:12, target:50});
  assert.deepEqual(goalGap([12,25,50,31], [undefined,30,55,32]), {index:1, missing:5, target:30});
});

test('goal hint stays silent when targets are met or absent', () => {
  assert.equal(goalGap([50,51,0], [50,50,undefined]), undefined);
  assert.equal(goalGap([], []), undefined);
});
