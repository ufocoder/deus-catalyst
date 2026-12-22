import test from 'node:test';
import assert from 'node:assert/strict';
import { trialAt, trialStat } from '../src/game/evolutionTrials.ts';
import { crossingLength, crossingMove, isPassage, lessonPath } from '../src/game/journeys.ts';
import { disasterTurn, evolutionRoutes, observationTurn } from '../src/scenarios/evolution.ts';
import { biologyRoutes } from '../src/scenarios/biology.ts';

test('the two journeys follow the disaster and observational learning on every route', () => {
  for (const [kind, steps] of Object.entries(evolutionRoutes)) {
    assert.equal(steps[disasterTurn].title, biologyRoutes[kind][37].title);
    assert.ok(steps[disasterTurn].era);
    assert.equal(steps[observationTurn].title, biologyRoutes[kind][50].title);
  }
  for (const [trial, splitTurn, legacyTurn] of [['rescue', disasterTurn + 1, 38], ['lesson', observationTurn + 1, 51]]) {
    for (const split of [true, false]) {
      const turn = split ? splitTurn : legacyTurn;
      assert.equal(trialAt(2, turn, split, [], [], []), trial);
      assert.equal(trialAt(2, turn, split, [], [], [{ trial }]), undefined);
      assert.equal(trialAt(2, turn - 1, split, [], [], []), undefined);
      assert.equal(trialAt(1, turn, split, [], [], []), undefined);
    }
  }
  assert.equal(trialStat.rescue, 'vitality');
  assert.equal(trialStat.lesson, 'intellect');
});

test('each crossing has a way through, blocked moves can be undone and hazards match the map', () => {
  for (const mirror of [true, false]) {
    let wins = 0, deadEnds = 0;
    function explore(route) {
      const turn = route.length - 1;
      for (let lane = -1; lane <= 3; lane++) {
        const outcome = crossingMove(route, lane, mirror);
        assert.equal(outcome !== 'danger', lane >= 0 && lane < 3 &&
          Math.abs(lane - route.at(-1)) <= 1 && isPassage(turn, lane, turn, mirror));
        if (outcome === 'safe') {
          assert.equal(turn + 1, crossingLength);
          wins++;
        } else if (outcome === 'blocked') {
          deadEnds++;
          assert.ok([0, 1, 2].some(other => crossingMove(route, other, mirror) === 'advance'));
        } else if (outcome === 'advance') explore([...route, lane]);
      }
    }
    explore([1]);
    assert.ok(wins > 0 && deadEnds > 0);
  }
});

test('lesson paths use five distinct, adjacent landmarks and lead from left to right', () => {
  const paths = new Set();
  for (let i = 0; i < 60; i++) {
    const path = lessonPath(() => i / 60);
    paths.add(path.join());
    assert.equal(path.length, 5);
    assert.equal(new Set(path).size, 5);
    assert.equal(path[0], 3);
    assert.equal(path.at(-1), 5);
    for (const [j, point] of path.entries()) {
      assert.ok(point >= 0 && point < 9);
      if (!j) continue;
      const prev = path[j - 1];
      assert.equal(Math.abs(prev % 3 - point % 3) + Math.abs(Math.floor(prev / 3) - Math.floor(point / 3)), 1);
    }
  }
  assert.equal(paths.size, 6);
});
