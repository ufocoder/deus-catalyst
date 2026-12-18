import { type Cell, drawCellBody, membrane } from './cellBody';
import { ease, light } from './hazardLight';
import { pixelBrush, tau } from './specimen';

const { sin, cos, hypot, exp, atan2 } = Math;
const duration = 12;
const step = (t: number, start: number, end: number) => ease((t - start) / (end - start));
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

// The last particle is contested by both leading cells.
const food = [
  // recipient, time at the membrane, starting x, y, radius
  [3, 1.52, 132, 79, 3.8],
  [0, 2.1, 101, 102, 4.2],
  [1, 2.57, 141, 132, 4.2],
  [2, 2.87, 104, 161, 4.2],
  [0, 3.52, 104, 133, 3.6],
  [3, 3.92, 118, 92, 3.5],
  [1, 4.37, 132, 148, 3.7],
  [2, 4.86, 119, 150, 3.4],
  [0, 5.3, 124, 106, 3.7],
  [1, 7.55, 120, 119, 5.4],
];
const formation = [
  [57, 108, 31, 19],
  [190, 132, 28, -26],
  [78, 170, 19, 10],
  [160, 67, 18, -10],
];

function flagella(c: CanvasRenderingContext2D, cell: Cell, phase: number) {
  const { x, y, r } = cell;
  const { box } = pixelBrush(c);
  c.save();
  for (const offset of [-0.24, 0.34]) {
    for (let i = 0; i < r * 1.35; i++) {
      const u = i / (r * 1.35);
      c.globalAlpha = 0.85 * (1 - u);
      box(
        x + r * 0.65 + i,
        y + r * (offset + 0.18 * u + (0.12 + 0.14 * u) * sin(7 * u - 2 * phase + offset * 4)),
        1,
        1,
        '#c680de',
      );
    }
  }
  c.restore();
}

function particle(
  c: CanvasRenderingContext2D,
  cell: Cell,
  t: number,
  id: number,
  x: number,
  y: number,
  arrival: number,
) {
  const [, when, , , r] = food[id];
  const dt = t - when;
  const { dot } = pixelBrush(c);
  const a = atan2(y - cell.y, x - cell.x),
    d = cell.edge(a);
  const absorb = step(dt, id === food.length - 1 ? -0.57 : -1.06, 0.06);
  const distance = d + 2 - 14 * step(dt, -0.15, 0.66);
  const px = mix(x, cell.x + cos(a) * distance, absorb);
  const py = mix(y, cell.y + sin(a) * distance, absorb);
  if (dt > -0.28) {
    const energy = step(dt, -0.28, 0.05) - step(dt, 0.12, 0.86);
    light(c, px, py, 19, '#ffad31', energy * 0.64);
    c.save();
    for (let k = -13; k <= 13; k++) {
      const theta = a + k * 0.034,
        rr = cell.edge(theta) - 1;
      c.globalAlpha = energy * (1 - Math.abs(k) / 14);
      dot(cell.x + cos(theta) * rr, cell.y + sin(theta) * rr, 1, '#ffe994');
    }
    c.restore();
  }
  if (dt > 0.56) return;
  const size = r * ease(arrival * 1.4) * (1 - step(dt, 0.08, 0.56) * 0.87);
  light(c, px, py, 4.3 * size, '#ff9827', 0.36 * arrival);
  light(c, px, py, 2.3 * size, '#ffad25', 0.5 * arrival);
  dot(px, py, size, '#ca571e');
  dot(px, py - 0.4, size * 0.86, '#ffaa2c');
  dot(px - 0.3, py - 0.9, size * 0.65, '#ffeb69');
  dot(px - 1, py - 1.6, size * 0.36, '#fffee1');
}

export function drawCompetition(c: CanvasRenderingContext2D, chemistry: readonly number[], time: number) {
  const t = time % duration,
    b = (t * tau) / duration;
  const fresh = t >= 9.3;
  const drift = fresh ? t - duration : t;
  const cells = formation.map(([x, y, r, travel], i): Cell => {
    const approach = step(t, 0.22 + i * 0.21, 4.8 + i * 0.12) - step(t, 8, 11.8);
    const snatch = step(t, 6.6, 7.48) - step(t, 7.6, 8.5);
    const recoil = step(t, 7.28, 7.95) - step(t, 8, 9.45);
    const radius = r + approach * 1.2 + sin(3 * b + i) * 0.5 + (i === 1 ? 1.6 * recoil : 0);
    return {
      x:
        x +
        approach * travel +
        sin(2 * b + i * 3) * 1.65 -
        (i === 0 ? 10 * recoil : i === 1 ? 7 * snatch : 0),
      y: y + cos(b * 2 + i * 2) * 2.7 + (i % 2 ? -1 : 1) * approach * (i < 2 ? 1.9 : -3),
      r: radius,
      edge:
        i % 2
          ? (a) =>
              radius * (1 + 0.055 * cos(6 * a + 2 * b) + 0.018 * sin(3 * a + b) + 0.096 * cos(a * 2 - 0.45))
          : membrane(chemistry, radius, 2 * b + i),
    };
  });

  // The moving particle anchors both extensions until one cell lets go.
  const particles = food.map(([, , x, y], id) => {
    const arrival = step(drift, -2.62 + 0.011 * (160 - y), -0.34 + 0.003 * (160 - y));
    const px = x + 2.7 * sin(b * 2 + id * 13) + (1 - arrival) * 9 * cos(id * 32);
    const py = y + 2.6 * cos(2 * b + id * 1.35) - (1 - arrival) * (y - 39);
    if (id !== food.length - 1) return { x: px, y: py, arrival };
    const tug = 121 - 4 * step(drift, 5.41, 6.05) + 7 * step(drift, 6.12, 6.91);
    return { x: mix(px, tug, step(drift, 4.35, 5.65)), y: py, arrival };
  });
  const prize = particles[particles.length - 1];
  for (let i = 0; i < 2; i++) {
    const cell = cells[i],
      edge = cell.edge;
    const dx = prize.x - cell.x,
      dy = prize.y - cell.y,
      angle = atan2(dy, dx);
    const reach = step(t, 4.72, 5.68) - step(t, i ? 7.46 : 6.84, i ? 8.23 : 7.46);
    const extension = (hypot(dx, dy) - 4.5 - edge(angle)) * reach;
    cell.extension = Math.max(0, extension);
    cell.edge = (a) => edge(a) + extension * exp(14 * (cos(a - angle) - 1));
  }
  for (const i of [3, 2, 0, 1]) {
    const rival = i % 2 === 1;
    if (rival) flagella(c, cells[i], 2 * b + i);
    drawCellBody(c, cells[i], chemistry, 2 * b + i, { rival });
  }
  particles.forEach(({ x, y, arrival }, i) => {
    const [recipient, when] = food[i];
    if (arrival > 0 && drift - when < 0.86) particle(c, cells[recipient], drift, i, x, y, arrival);
  });
}
