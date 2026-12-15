import test from 'node:test';
import assert from 'node:assert/strict';
import { retryAdvice } from '../src/game/retryAdvice.ts';

test('evaporation advice distinguishes falling droplets from later water loss', () => {
  assert.match(retryAdvice('vapor', 1, 1), /поддержи восходящие потоки/);
  assert.doesNotMatch(retryAdvice('vapor', 1, 7), /восходящие потоки/);
});

test('retry advice names a safe action or gives a prevention tip', () => {
  assert.match(retryAdvice('fragments', 1, 12, 'Сблизить цепочки'), /«Сблизить цепочки»/);
  assert.match(retryAdvice('fragments', 1, 12), /устойчивость/);
});
