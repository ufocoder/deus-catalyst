import test from 'node:test';
import assert from 'node:assert/strict';
import { pixelBrush } from '../src/render/specimen.ts';
import { drawCloudForm } from '../src/render/cloudForms.ts';

test('Соседние полосы спрайта при дробном масштабе касаются без просветов и наложений', () => {
  for (const scale of [.77, 1.15, 1.875, 2.4]) {
    const rows = [];
    const { box } = pixelBrush({ fillRect: (...rect) => rows.push(rect) }, scale);
    for (let y = -20; y < 20; y++) box(-3, y, 7, 1, 'blue');
    for (const [i, [x, y, w, h]] of rows.entries()) {
      assert.ok([x, y, w, h].every(Number.isInteger));
      if (i) assert.equal(rows[i - 1][1] + rows[i - 1][3], y);
    }
    assert.equal(rows.at(-1)[1] + rows.at(-1)[3], Math.round(20 * scale));
  }
});

test('Обе лопасти хвоста облачного кита остаются закрашенными весь цикл взмаха', () => {
  const look = { colors: ['outline', 'shade', 'skin', 'sun', 'pearl'], pigment: 'pink' };
  for (let frame = 0; frame < 96; frame++) {
    const pixels = new Map();
    const c = { fillRect(x, y, w, h) {
      // Only the tail extends left of the body.
      if (x >= -48) return;
      for (let v = y; v < y + h; v++) {
        if (!pixels.has(v)) pixels.set(v, new Map());
        for (let u = x; u < Math.min(-48, x + w); u++) pixels.get(v).set(u, this.fillStyle);
      }
    }};
    drawCloudForm(c, frame * 2 * Math.PI / (96 * 1.65), 'cloudWhale', look);
    const top = Math.min(...pixels.keys()), bottom = Math.max(...pixels.keys());
    for (const side of [-1, 1]) {
      const tip = side < 0 ? top : bottom;
      for (let i = 0; i < (bottom - top) / 2; i++) {
        const row = pixels.get(tip - side * i);
        if (i >= 8 && (!row || row.size < 4)) break; // The body covers the base of the fluke.
        assert.ok(row && [...row.values()].some(tone => tone === 'skin' || tone === 'shade'), 'frame ' + frame + ', row ' + (tip - side * i));
      }
    }
  }
});
