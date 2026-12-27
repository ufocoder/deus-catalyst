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
    const available = ready === 'advance' || ready === 'complete';
    const locked = i === end && !complete && path.length < cells.length - 1;
    const r = 22 + sin(phase);
    const color = active ? '#ffcf55' : visited ? '#75ffd6' : '#98ecff';
    if (visited || (i === end && !locked)) light(c, x, y, 43, color, .52);
    c.globalAlpha = visited || available ? 1 : .55;
    drawCellBody(c, { x, y, r, edge: membrane(chemistry, r, phase) }, chemistry, phase);
    c.globalAlpha = 1;
    if (visited || available) {
      for (let n = 0; n < 128; n++) {
        if (!visited && n % 32 > 22) continue;
        const angle = n * tau / 128;
        dot(x + 28 * cos(angle), y + 28 * sin(angle), active || available ? 1 : 0, color);
      }
    }
    if (available) {
      // Point outwards from the current pulse, including on a still frame.
      const origin = centres[last];
      const dx = i % 3 - last % 3, dy = floor(i / 3) - floor(last / 3);
      const shift = 2 * sin(t * 4);
      const mx = (origin.x + x) / 2 + dx * shift;
      const my = (origin.y + y) / 2 + dy * shift;
      light(c, mx, my, 13, '#50eaff', .7);
      for (let k = -5; k <= 5; k++) {
        const d = 3 - Math.abs(k);
        dot(mx + dx * d - dy * k, my + dy * d + dx * k, 1, '#e1ffff');
      }
    }
    if (visited && !active && i !== end) {
      dot(x, y, 11, '#083a46');
      for (let k = -5; k <= 9; k++)
        dot(x - 2 + k, y + 4 - Math.abs(k), 1, '#93ffcb');
    }
    if (active || i === end) {
      if (!locked) light(c, x, y, 20, '#ffc24c', .95);
      if (active) {
        dot(x, y, 7, '#ec8838');
        dot(x, y - 1, 5, '#ffdc64');
        dot(x - 1, y - 3, 2, '#fffddd');
      } else {
        if (locked) dot(x, y, 16, '#102c47');
        for (let k = -12; k <= 12; k++) {
          const w = Math.round(11 * (1 - Math.abs(k) / 12) ** 3);
          box(x - w - 1, y + k, 2 * w + 3, 1, locked ? '#42627b' : '#bf6b36');
          box(x - w, y + k, 2 * w + 1, 1, locked ? '#abc3d5' : '#fff7b2');
        }
        if (locked) {
          dot(x + 13, y + 12, 10, '#091932');
          box(x + 9, y + 5, 9, 8, '#ffd686');
          box(x + 11, y + 7, 5, 5, '#091932');
          box(x + 7, y + 11, 13, 9, '#ffd686');
          box(x + 12, y + 13, 3, 5, '#503826');
        }
      }
    }
  }
}
