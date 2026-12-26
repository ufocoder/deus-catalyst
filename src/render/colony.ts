import { cells, neighbours, link } from '../game/colony';
import { drawCellBody, membrane } from './cellBody';
import { light } from './hazardLight';
import { hash } from './noise';
import { pixelBrush, tau } from './specimen';

const { sin, cos, floor } = Math;
export const centres = cells.map(i => ({
  x: 84 + 96 * (i % 3) + 5 * sin(i * 3.8),
  y: 48 + 72 * floor(i / 3) + 4 * cos(i * 2.3),
}));

export function drawColony(c: CanvasRenderingContext2D, chemistry: readonly number[],
  path: readonly number[], end: number, t: number) {
  const { dot, box } = pixelBrush(c);
  const last = path[path.length - 1], complete = last === end;
  box(0, 0, 360, 240, '#04102b');
  light(c, 180, 120, 194, '#17689f', .78);
  for (let i = 0; i < 160; i++) {
    const x = hash(i, 2) * 360 + sin(t + i) * 3, y = (hash(i, 8) * 240 + t * (i % 5)) % 240;
    if (i % 9 === 0) light(c, x, y, 8, '#5ccfff', .35);
    dot(x, y, i % 9 ? 0 : 1, '#a3faff77');
  }
  // Draw each bridge once, with a pulse travelling in the order chosen.
  for (const i of cells) for (const j of [i + 1, i + 3]) {
    if (!centres[j] || !neighbours(i, j)) continue;
    const a = path.indexOf(i), b = path.indexOf(j);
    const lit = a >= 0 && b >= 0 && Math.abs(a - b) === 1;
    const from = centres[a > b ? j : i], to = centres[a > b ? i : j];
    for (let n = 0; n <= 80; n++) {
      const u = n / 80, x = from.x + (to.x - from.x) * u;
      const y = from.y + (to.y - from.y) * u + 3 * sin(u * Math.PI) * sin(t + i);
      dot(x, y, lit ? 4 : 2, lit ? '#1b988e' : '#1a4566');
      dot(x, y, lit ? 2 : 0, lit ? '#9dffe2' : '#5397ab');
      if (lit && Math.abs(u - (t * 1.25) % 1) < .035) dot(x, y, 3, '#fffbd0');
    }
  }
  for (const i of cells) {
    const { x, y } = centres[i], phase = t * 1.7 + i;
    const visited = path.includes(i), active = i === last && !complete;
    const ready = link(path, i, end);
    const r = 22 + sin(phase);
    const color = active ? '#ffcf55' : visited ? '#75ffd6' : '#98ecff';
    if (visited || i === end) light(c, x, y, 43, color, .52);
    drawCellBody(c, { x, y, r, edge: membrane(chemistry, r, phase) }, chemistry, phase);
    if (visited || ready === 'advance' || ready === 'complete') {
      for (let n = 0; n < 128; n++) {
        if (!visited && n % 8 > 2) continue;
        const angle = n * tau / 128;
        dot(x + 28 * cos(angle), y + 28 * sin(angle), active ? 1 : 0, color);
      }
    }
    if (active || i === end) {
      light(c, x, y, 20, '#ffc24c', .95);
      if (active) {
        dot(x, y, 7, '#ec8838');
        dot(x, y - 1, 5, '#ffdc64');
        dot(x - 1, y - 3, 2, '#fffddd');
      } else {
        for (let k = -12; k <= 12; k++) {
          const w = Math.round(11 * (1 - Math.abs(k) / 12) ** 3);
          box(x - w - 1, y + k, 2 * w + 3, 1, '#bf6b36');
          box(x - w, y + k, 2 * w + 1, 1, '#fff7b2');
        }
      }
    }
  }
}
