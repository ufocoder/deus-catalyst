import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld, systemAt } from '../src/world.ts';
import { msg } from '../src/locales/index.ts';
import { drawMerger, mergerDuration } from '../src/render/planetMerger.ts';

test('Сливаются только две соседние каменистые планеты, родная орбита всегда защищена', () => {
  for (const seed of [.05, .2, .4, .55, .7, .97]) {
    const origin = generateWorld(() => seed);
    const incoming = origin.orbits.find(o => o.slot === 2);
    for (const home of origin.candidates) {
      const world = { ...origin, ...home };
      const before = systemAt(world, incoming.end - 1);
      const during = systemAt(world, incoming.end);
      const after = systemAt(world, incoming.end + 1);
      assert.equal(before.merger, undefined);
      assert.equal(after.merger, undefined);
      assert.equal(after.mergedInto, during.mergedInto);
      if (home.slot === incoming.slot) {
        assert.equal(during.planetLoss, undefined);
        assert.equal(during.merged, false);
        continue;
      }
      assert.equal(during.planetLoss.before, before.bodies.length + 1);
      assert.equal(during.planetLoss.after, during.bodies.length + 1);
      assert.ok(!during.bodies.some(b => b.slot === incoming.slot));
      const target = before.bodies.find(b => b.kind === 'rocky' && b.slot !== incoming.slot);
      if (!target) {
        assert.equal(during.planetLoss.text, msg.world.ejection);
        assert.equal(during.merger, undefined);
        assert.equal(during.merged, false);
        continue;
      }
      assert.equal(during.planetLoss.text, msg.world.collision);
      assert.equal(during.merger.incoming.slot, incoming.slot);
      assert.equal(during.merger.survivor.slot, target.slot);
      assert.equal(after.mergedInto, target.slot);
      assert.ok(after.bodies.some(b => b.slot === target.slot));
    }
  }
});

test('Две планеты сходятся, вспышка гаснет, повтор возвращается к исходному кадру', () => {
  let data;
  const draw = drawMerger({
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: frame => { data = frame.data; },
  }, systemAt(generateWorld(() => .5), 12).merger);
  const red = (x, y) => data[(y * 400 + x) * 4];
  draw(0);
  const start = data.slice();
  assert.ok(red(100, 103) > red(200, 90) && red(262, 60) > red(200, 90));
  draw(1.7);
  assert.equal(red(200, 90), 255);
  draw(mergerDuration);
  assert.ok(red(200, 90) < 255 && red(200, 90) > red(100, 103));
  draw(0);
  assert.deepEqual(data, start);
});
