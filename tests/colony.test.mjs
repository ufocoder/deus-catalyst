import test from 'node:test';
import assert from 'node:assert/strict';
import { boards, cells, link } from '../src/game/colony.ts';
import { trialAt, validTrialScore } from '../src/game/evolutionTrials.ts';

test('Все расстановки колонии позволяют провести сигнал через девять разных клеток', () => {
  function solve(path, end) {
    return cells.some(i => {
      const result = link(path, i, end);
      if (result === 'complete') {
        assert.equal(i, end);
        assert.equal(new Set([...path, i]).size, 9);
        return true;
      }
      return result === 'advance' && solve([...path, i], end);
    });
  }
  assert.equal(boards.length, 20);
  for (const { start, end } of boards) assert.ok(solve([start], end));
  assert.equal(link([0], 4, 8), 'invalid');
  assert.equal(link([2], 3, 8), 'invalid');
  assert.equal(link([0,1], 0, 8), 'invalid');
  assert.equal(link([0,1], 2, 2), 'early');
});

test('Испытание доступно один раз после появления колонии и даёт только 0 или 3 очка', () => {
  for (const choice of [0,1,2]) {
    const trial = (turn, split = true, history = []) => trialAt(2, turn, split, [], [choice], history);
    assert.equal(trial(12), 'colony');
    assert.equal(trial(11), undefined);
    assert.equal(trial(13), undefined);
    assert.equal(trial(12, false), undefined);
    assert.equal(trial(12, true, [{ trial: 'colony' }]), undefined);
  }
  assert.equal(trialAt(2, 12, true, [], [], []), undefined);
  assert.deepEqual([-1,0,1,2,3,4,5].filter(n => validTrialScore('colony', n)), [0,3]);
});
