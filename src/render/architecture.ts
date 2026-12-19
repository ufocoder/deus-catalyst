import { msg } from '../locales/index.ts';
import { bodyForm, forms, specialization } from '../morphology';
import type { World } from '../world';
import { pixelBrush } from './specimen';

export function architecture(w: World, biology: readonly number[]) {
  const variant = specialization(w, biology);
  if (variant === msg.forms.sixLegged || variant === msg.forms.armoured || variant === msg.forms.fourWinged) return 'hive';
  if (variant === msg.forms.glider || variant === msg.forms.flapper) return 'roost';
  const shape = bodyForm(w, biology);
  if (shape === forms[0][5] || shape === forms[0][6]) return 'arches';
  if (forms[1].some((v) => v === shape)) return 'radial';
  if (forms[2].some((v) => v === shape)) return 'pods';
  return 'terraces';
}

export function drawDistricts(
  c: CanvasRenderingContext2D,
  w: World,
  biology: readonly number[],
  city: number,
) {
  const { box, oval, dot } = pixelBrush(c);
  const { sin, cos, PI } = Math;
  const style = architecture(w, biology);
  const ice = w.kind === 'icy',
    gas = w.kind === 'giant';
  const light = ice ? '#83ffed' : gas ? '#ffcd94' : '#8de6ff';
  const edge = ice ? '#278ca4' : gas ? '#b16191' : '#416699';
  const ink = '#07142b',
    warm = '#ff975a';
  const scale = Math.min(1, 0.38 + city / 100) * (w.gravity >= 10 ? 0.81 : 1);
  for (const [x, size] of [
    [43, 65],
    [156, 102],
    [235, 57],
    [304, 78],
  ]) {
    const h = Math.round(size * scale),
      y = 204 - h;
    if (ice) {
      oval(x, 197, 36, h + 12, '#65ecfeaa');
      oval(x, 197, 34, h + 10, '#092952bf');
      for (const r of [12, 25]) oval(x, 197, r, h + 9, '#41b7c530');
    }
    if (gas) {
      for (const dx of [-17, 17]) {
        for (let i = 0; i < h; i++) box(x + dx * (1 - i / h), 204 - i, 1, 1, edge);
      }
      oval(x, y, 23, 11, ink);
      oval(x, y - 2, 21, 9, edge);
      for (let j = -15; j <= 15; j += 6) oval(x + j, y - 2, 2, 8, ink);
      box(x - 18, y + 6, 36, 1, light);
    }
    if (style === 'hive') {
      for (let j = 0; j < h - 9; j += 15)
        for (const col of [-1, 0, 1]) {
          const cx = x + col * 15,
            cy = 194 - j - (col === 0 ? 8 : 0);
          for (let k = -8; k <= 8; k++) {
            const r = 10 - Math.abs(k) * 0.6;
            box(cx - r, cy + k, r * 2, 1, warm);
            if (Math.abs(k) < 7) box(cx - r + 1, cy + k, r * 2 - 2, 1, ink);
          }
          oval(cx, cy, 4, 3, edge);
          box(cx - 2, cy - 2, 5, 1, light);
        }
    } else if (style === 'roost') {
      box(x - 3, y, 7, h, ink);
      box(x - 2, y, 2, h, edge);
      for (let j = 0; j < h; j += 18) {
        const offset = x + ((j / 18) % 2 ? 8 : -8);
        oval(offset, y + j, 21, 6, ink);
        oval(offset, y + j - 2, 21, 4, edge);
        box(offset - 19, y + j, 38, 1, light);
        dot(offset - 18, y + j - 3, 1, warm);
        dot(offset + 18, y + j - 3, 1, warm);
      }
    } else if (style === 'arches') {
      for (let r = 34; r >= 10; r -= 8) {
        for (let j = -r; j <= r; j++) {
          const top = 204 - (h - r * 0.74) * Math.sqrt(1 - (j / r) ** 2);
          box(x + j, top, 1, 11, ink);
          box(x + j, top, 1, 2, edge);
          if (j % 4) box(x + j, top + 3, 1, 1, light);
          if (j % 6 === 0) box(x + j, top + 7, 1, 204 - top - 7 > 0 ? 204 - top - 7 : 1, edge);
        }
      }
      oval(x, y + 3, 11, 6, ink);
      oval(x, y + 1, 8, 2, light);
    } else if (style === 'radial') {
      box(x - 4, y, 9, h, ink);
      box(x - 3, y, 2, h, edge);
      const r = Math.min(23, h * 0.4);
      for (let j = 0; j < 10; j++) {
        const a = (PI * j) / 5;
        for (let i = 0; i < r; i++) box(x + i * cos(a) - 1, y + i * sin(a), 3, 3, ink);
        dot(x + r * cos(a), y + r * sin(a), 4, ink);
        dot(x + r * cos(a), y + r * sin(a), 2, light);
      }
      dot(x, y, 13, edge);
      dot(x, y, 11, ink);
      dot(x, y, 7, warm);
      dot(x, y, 5, ink);
    } else if (style === 'pods') {
      for (let j = 0; j < h; j += 11) {
        const dx = x + 12 * sin(j * 0.7),
          r = 11 + (j % 5);
        oval(dx, 196 - j, r, 12, edge);
        oval(dx, 198 - j, r - 1, 11, ink);
        oval(dx - 4, 192 - j, 4, 2, light);
        for (let n = -6; n <= 6; n += 4) dot(dx + n, 200 - j, 1, warm);
      }
    } else {
      for (let j = 0; j < h; j += 8) {
        const r = Math.round(24 * (1 - j / h)) + 3;
        box(x - r, 196 - j, 2 * r, 8, ink);
        box(x - r, 196 - j, r, 7, edge);
        box(x - r - 2, 196 - j, 2 * r + 4, 2, ink);
        for (let k = -r + 2; k < r; k += 4) box(x + k, 199 - j, 2, 2, k < 0 ? light : warm);
      }
    }
  }
}
