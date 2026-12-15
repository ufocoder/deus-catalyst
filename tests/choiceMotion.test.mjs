import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoot } from 'solid-js';
import { createChoiceMotion } from '../src/game/choiceMotion.ts';

function setup(t, reduced = false) {
  let callback;
  globalThis.matchMedia = () => ({ matches: reduced });
  globalThis.document = { querySelector: () => null };
  globalThis.requestAnimationFrame = fn => { callback = fn; return 1; };
  globalThis.cancelAnimationFrame = () => { callback = undefined; };
  t.mock.method(performance, 'now', () => 0);
  return createRoot(dispose => {
    t.after(() => {
      dispose();
      delete globalThis.matchMedia;
      delete globalThis.document;
      delete globalThis.requestAnimationFrame;
      delete globalThis.cancelAnimationFrame;
    });
    return { motion: createChoiceMotion(), tick: ms => callback(ms) };
  });
}

test('show final stats before advancing, ignoring a second choice during the animation', t => {
  const { motion, tick } = setup(t);
  const turns = [];
  motion.play(2, [10, -5], () => turns.push(2));
  motion.play(0, [], () => turns.push(0));
  assert.equal(motion.pending().index, 2);
  tick(200);
  assert.ok(motion.progress() > 0 && motion.progress() < 1);
  tick(550);
  assert.equal(motion.progress(), 1);
  assert.deepEqual(turns, []);
  tick(850);
  assert.deepEqual(turns, [2]);
  assert.equal(motion.pending(), undefined);
});

test('skip the delay when stats stay unchanged or motion is reduced', t => {
  const { motion } = setup(t, true);
  let count = 0;
  motion.play(0, [0, 0], () => count++);
  motion.play(1, [-3, 10], () => count++);
  assert.equal(count, 2);
  assert.equal(motion.pending(), undefined);
});
