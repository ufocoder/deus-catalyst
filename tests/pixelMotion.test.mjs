import { drawLocomotion } from '../src/render/locomotion.ts';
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
      if (x >= -60) return;
      for (let v = y; v < y + h; v++) {
        if (!pixels.has(v)) pixels.set(v, new Map());
        for (let u = x; u < Math.min(-60, x + w); u++) pixels.get(v).set(u, this.fillStyle);
      }
    }};
    drawCloudForm(c, frame * 2 * Math.PI / (96 * 1.65), 'cloudWhale', look);
    const top = Math.min(...pixels.keys()), bottom = Math.max(...pixels.keys());
    assert.ok(top <= -13 && bottom >= 25, "Both steering vanes must be visible");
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

test('На голенях паука нет внутренних полос контура', () => {
  const look = { colors: ['ink', 'shade', 'skin', 'light', 'tip'], pigment: 'spot' };
  for (const t of [0, 1, 3]) {
    const pixels = new Map();
    const c = { fillRect(x, y, w, h) {
      for (let i = x; i < x + w; i++) {
        for (let j = y; j < y + h; j++) pixels.set(i + ',' + j, this.fillStyle);
      }
    }};
    drawLocomotion(c, 'spider', t, look, false, 8);
    // Third pair seen head-on, between knee and ankle.
    for (const x of [-55, 55]) for (let y = 2; y <= 28; y++) {
      assert.ok(['skin', 'light'].includes(pixels.get(x + ',' + y)), [x, y].join(','));
    }
  }
});

test('Гребнехвост в покое стоит на задних лапах и хвосте во время дыхания', async () => {
  const { drawShoreForm } = await import('../src/render/shore.ts');
  const look = { colors: ['outline','shade','skin','light','tip'], pigment: 'pink' };
  const frame = (t, age, walk) => {
    let dy = 0, top = 100;
    const floor = new Set();
    drawShoreForm({
      translate(_, y) { dy += y },
      fillRect(x,y,w,h) {
        top = Math.min(top,y+dy);
        if (y+dy <= 35 && y+dy+h > 35) for (let i=0;i<w;i++) floor.add(x+i);
      },
    }, 'paws', t, look, 0, 1, age, walk);
    return { floor, top };
  };
  const adult = frame(0,1,false);
  assert.ok(adult.top < frame(0,0,false).top - 30);
  for (const x of [-65,-24,12]) assert.ok(adult.floor.has(x), String(x));
  for (let i=1;i<30;i++) assert.deepEqual(frame(i/5,1,false).floor, adult.floor);
  assert.notDeepEqual(frame(.3,1,true).floor, adult.floor);
});
