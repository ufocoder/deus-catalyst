import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld, systemAt } from '../src/world.ts';
import { advance, founding, campaign, readiness, repair } from '../src/society.ts';
import { chooseCourse, courses, technology, research } from '../src/game/paths.ts';
import { hazard, crisis } from '../src/crises.ts';

const world = systemAt(
  generateWorld(() => 0.5),
  0,
);
test('Disasters match the planet', () => {
  for (const [kind, water, volcanism, expected] of [
    ['rocky', 0, 0, ['meteor']],
    ['rocky', 1, 1, ['meteor', 'tsunami', 'eruption']],
    ['icy', 1, 1, ['flood', 'fracture']],
    ['giant', 1, 1, ['lightning', 'vortex']],
  ]) {
    const found = new Set(
      Array.from({ length: 10 }, (_, i) => hazard({ kind, water, volcanism, terrainSeed: i })),
    );
    assert.deepEqual(found, new Set(expected));
  }
});
test('Forecasting halves the loss of city infrastructure', () => {
  const s = { ...founding(80, 65, true), path: [0, 0, 0, 0, 0], levels: [60, 60, 60, 60, 60] };
  const event = crisis(world, s);
  assert.equal(advance(s, event, 0).levels[2], 52);
  assert.equal(advance({ ...s, technology: 0 }, event, 0).levels[2], 56);
});
for (const [i, course] of courses.entries())
  for (const [j, tech] of research.entries()) {
    test(course + ' / ' + tech, () => {
      let s = advance(founding(80, 65, true), chooseCourse(), i);
      const story = campaign(world, undefined, s.course);
      for (let turn = 0; turn < 25 && s.path.length < story.length; turn++) {
        const d =
          s.path.length === 4 && s.technology === undefined
            ? technology
            : crisis(world, s) ?? story[s.path.length];
        s = advance(s, d, d === technology ? j : 0);
        assert.equal(s.failure, undefined);
      }
      assert.equal(s.path.length, story.length);
      assert.equal(s.events.disaster, 0);
      assert.equal(s.technology, j);
      for (let n = 0; n < 2 && readiness(s.levels).length; n++) s = repair(s, readiness(s.levels)[0]);
      assert.deepEqual(readiness(s.levels), [], s.levels.join(','));
    });
  }

test('Оповещение и местные резервы защищают города и связь', () => {
  const s = { ...founding(80, 65, true), technology: 0, path: [0, 0, 0, 2, 1] };
  const safe = advance(s, crisis(world, s), 0);
  assert.equal(safe.levels[2], s.levels[2]);
  const ready = { ...safe, path: [...s.path, 0, 0, 0] };
  assert.equal(advance(ready, crisis(world, ready), 0).levels[3], ready.levels[3]);
  for (const course of courses) {
    assert.doesNotMatch(JSON.stringify(campaign(world, undefined, course)), /свистун|сетепряд|трёх видов/iu);
  }
});

test('Звёздная буря упоминает отрезанные районы только при потере связи', () => {
  for (const [technology, network, exposed] of [[0, 0, false], [2, 0, false], [2, 1, true]]) {
    const path = [...Array(7).fill(0), network];
    const step = crisis(world, { ...founding(80, 65, true), technology, path });
    assert.equal(step.event, 'storm');
    assert.equal(step.question.includes('отрезанные'), exposed);
  }
});
