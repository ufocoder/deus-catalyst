import test from 'node:test';
import assert from 'node:assert/strict';
import { drawOctopod } from '../src/render/octopod.ts';

// Count the bright tips that remain visible below the body after all layers are painted.
function visibleTips(stage, t, gas) {
  const look = { env: 'water', colors: ['outline', 'base', 'skin', 'glint', 'spot'], pigment: 'mark' };
  const pixels = new Uint8Array(180 * 180);
  const ctx = {
    fillRect(x, y, w, h) {
      for (let row = y; row < y + h; row++) {
        const start = (row + 90) * 180 + x + 90;
        pixels.fill(this.fillStyle === 'spot' ? 1 : 0, start, start + w);
      }
    },
  };
  drawOctopod(ctx, { home: { kind: gas ? 'giant' : 'rocky' }, biology: [], stage }, t, look);
  const sides = [0, 0];
  for (let i = (90 + 16) * 180; i < pixels.length; i++) {
    if (!pixels[i]) continue;
    sides[i % 180 < 90 ? 0 : 1]++;
    const stack = [i];
    while (stack.length) {
      const p = stack.pop();
      if (!pixels[p]) continue;
      pixels[p] = 0;
      stack.push(p - 1, p + 1, p - 180, p + 180);
    }
  }
  return sides;
}

test('У восьмирукого в воде и воздухе видны четыре руки с каждой стороны на всех стадиях роста', () => {
  for (const gas of [false, true]) {
    for (const stage of [1, 2, 3, 4]) {
      for (let frame = 0; frame < 24; frame++) {
        assert.deepEqual(visibleTips(stage, frame / 5, gas), [4, 4], JSON.stringify({ gas, stage, frame }));
      }
    }
  }
});
