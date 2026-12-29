import test from 'node:test';
import assert from 'node:assert/strict';
import { cellPalette, membrane } from '../src/render/cellBody.ts';
import { drawCell } from '../src/render/cell.ts';
import { drawDivision } from '../src/render/cellDivision.ts';

const first = Array.from('1121111111111112131111111', digit => Number(digit) - 1);

test('Форма свободного пузырька не закрепляется местом образования или частотой ошибок', () => {
  const edge = membrane(first, 1, 1);
  for (const value of [0, 1, 2]) {
    const path = first.slice();
    path[15] = value % 2;
    path[23] = path[5] = path[4] = path[22] = value;
    const other = membrane(path, 1, 1);
    for (let i = 0; i < 360; i++) {
      const a = i * Math.PI / 180;
      assert.equal(other(a), edge(a));
      assert.ok(edge(a) >= .9 && edge(a) < 1.1);
    }
    assert.equal(cellPalette(path), cellPalette(first.map((x, i) => i === 15 ? path[15] : x)));
  }
  const growing = membrane(first.slice(0, 18), 1, 1);
  assert.ok(growing(.4) > 1.14 && growing(.4 + Math.PI / 2) < .88);
});

test('До перетяжки оболочка непрерывна, затем видны две или четыре отдельные части', () => {
  for (const choice of [0, 2]) {
    const chemistry = first.slice(0, 19);
    chemistry[18] = choice;
    function sections(t) {
      const row = new Uint8Array(180);
      const ctx = {
        createRadialGradient: () => ({ addColorStop() {} }),
        save() {}, restore() {},
        fillRect(x, y, w, h) {
          if (typeof this.fillStyle === 'string' && y <= 90 && y + h > 90) row.fill(1, x, x + w);
        },
      };
      drawCell(ctx, { chemistry, moment: 'division' }, t, 'normal');
      return row.filter((v, i) => v && !row[i - 1]).length;
    }
    for (const t of [0, 1.4, 2.3]) assert.equal(sections(t), 1);
    assert.equal(sections(4.2), choice === 0 ? 2 : 4);
  }
});

test('Условная подсветка линии сохраняется при делении и в колонии', () => {
  for (const shell of [0, 1]) {
    const path = first.slice();
    path[15] = shell;
    const palette = cellPalette(path);
    const used = new Set();
    const ctx = {
      canvas: { width: 240, height: 240 },
      createRadialGradient: () => ({ addColorStop() {} }),
      save() {}, restore() {},
      fillRect() { used.add(this.fillStyle); },
    };
    for (const turn of [0, 7, 15, 22]) {
      used.clear();
      drawCell(ctx, { chemistry: path, stage: 1, cellTurn: turn }, 1, 'normal');
      assert.ok(used.has(palette[8]));
    }
    used.clear();
    drawDivision(ctx, path, 8.5);
    assert.ok(used.has(palette[8]));
  }
});
