import { cellPalette, drawCellBody, genome, membrane } from './cellBody';
import { contour, mix, step, union } from './cellMotion';
import { light } from './hazardLight';
import { pixelBrush, tau } from './specimen';

const { abs, atan2, cos, hypot, max, min, PI, sin } = Math;
const stores = [
  [-8, -36],
  [18, -35],
  [-31, -23],
  [-37, 9],
  [-27, 26],
  [-4, 36],
  [23, 33],
  [37, -22],
];
const transfers = [
  [0, 1, 7],
  [1.01, 6, -6],
  [2.09, 0, 6],
  [3.26, 5, -7],
  [4.3, 1, 5],
];

function engulf(t: number, distance: number, wrap: number, ingest: number, pocket: number) {
  const end = mix(41, distance, step(t, 1.58, 3.18));
  const theta = PI * 0.5 * (1 - wrap),
    envelope = 23 - 0.8 * ingest;
  const tipX = cos(theta) * envelope,
    tipY = sin(theta) * envelope;
  const thickness = 6.1 + step(t, 4.18, 5.6) * 3.2;
  const grow = step(t, 1.58, 2.1),
    close = step(t, 4.29, 4.84);
  return (d: number, x: number, y: number) => {
    if (!grow || x <= 0 || abs(y) >= 64) return d;
    const h = abs(y),
      q = x - end;
    const tip =
      q < 0
        ? hypot(max(0, 37 - x), h - envelope)
        : atan2(h, q) > theta
          ? abs(hypot(q, h) - envelope)
          : hypot(q - tipX, h - tipY);
    const lip = thickness + max(0, 1 - (x - 42) / 22) * 1.5 - tip;
    const joined = mix(d, union(d, lip), grow);
    if (wrap <= 0.86) return joined;
    const gap = hypot(x - distance, h);
    return min(mix(joined, union(joined, envelope + 7.8 - gap), close), gap - pocket);
  };
}

function feed(c: CanvasRenderingContext2D, t: number, x: number, y: number, r: number, pools: number[][]) {
  const { dot } = pixelBrush(c);
  if (t < 6.37) return;
  // Only the exchange continues while the player considers the choice.
  const cycle = (t - 6.37) % 6.8;
  for (const [start, index, bend] of transfers) {
    const age = cycle - start;
    if (age < 0 || age > 2.34) continue;
    const [targetX, targetY, radius] = pools[index],
      a = atan2(targetY - y, targetX - x);
    const progress = step(age, 0.06, 1.55);
    const px = mix(x + 0.55 * r * cos(a), targetX, progress) + bend * sin(progress * PI);
    const py = mix(y + 0.55 * r * sin(a), targetY, progress);
    const energy = step(age, 1.1, 1.56) - step(age, 1.6, 2.34);
    const mass = step(age, 0, 0.24) - step(age, 1.43, 1.73);
    light(c, targetX, targetY, 25, '#ffac2a', energy * 0.65);
    c.save();
    c.globalAlpha = energy * 0.82;
    dot(targetX, targetY, radius, '#ffca4e');
    c.restore();
    if (mass <= 0) continue;
    light(c, px, py, 15, '#ff9827', 0.56 * mass);
    dot(px, py, 4.1 * mass, '#e77821');
    dot(px, py - 0.45, 3.2 * mass, '#ffce38');
    dot(px - 0.54, py - 0.87, 2.1 * mass, '#fff6b6');
  }
}

export function drawPartner(c: CanvasRenderingContext2D, chemistry: readonly number[], t: number, reinforced = false) {
  const { dot } = pixelBrush(c);
  const phase = t * 0.54,
    approach = step(t, 0, 2.4),
    wrap = step(t, 3.09, 4.52),
    ingest = step(t, 4.27, 7.3);
  const zoom = 1 + 0.22 * step(t, 5.1, 8.35);
  const cx = 77 + 14 * approach + 29 * ingest + 1.4 * sin(phase * 2),
    cy = 122 + 2 * sin(phase * 1.6);
  const angle = -0.25 + 0.21 * ingest + 0.115 * sin(phase * 1.37);
  const co = cos(angle),
    si = sin(angle);
  const position = (x: number, y: number): [number, number] => [
    cx + (co * x - si * y) * zoom,
    cy + (si * x + co * y) * zoom,
  ];
  const distance = 111 - 35 * approach - 5 * wrap - 44 * ingest + sin(2.4 * phase) * 1.5;
  const [gx, gy] = position(distance, 0);
  const core = 55 - 3 * step(t, 1.58, 3.18) + 8 * ingest;
  const edge = membrane(chemistry, core, 2 * phase);
  const palette = cellPalette(chemistry);
  const pocket = 17.5 + 1.15 * ingest + 0.45 * sin(3 * t);
  const fold = engulf(t, distance, wrap, ingest, pocket);
  light(c, cx, cy, core * 1.58 * zoom, palette[8], 0.22);
  contour(
    c,
    palette,
    cx,
    cy,
    core * zoom,
    core * zoom,
    2 * phase,
    (x, y) => {
      const u = (x * co + y * si) / zoom,
        v = (y * co - x * si) / zoom;
      return fold(edge(atan2(v, u)) - hypot(u, v), u, v) * zoom;
    },
    reinforced ? 1.95 : 1.2,
    128 * zoom,
    82 * zoom,
  );
  const pulse = step(t, 4.06, 4.39) - step(t, 4.45, 5.28);
  light(c, ...position(distance + 20, 0), 25, palette[9], 0.72 * pulse);
  const pores = chemistry[17] === 0 ? 9 : chemistry[17] === 2 ? 3 : 0;
  for (let k = 0; k < pores; k++) {
    const a = 0.87 + (k * (tau - 1.74)) / (pores - 1) + 0.057 * sin(phase * 2 + k);
    const r = edge(a) - 1;
    const [x, y] = position(cos(a) * r, sin(a) * r);
    dot(x, y, 3.3, palette[1]);
    dot(x, y, 2.35, palette[7]);
    dot(x, y, 1, palette[10]);
  }
  const pools = stores.map(([u, v], k) => {
    const inset = min(1, (edge(atan2(v, u)) - 9) / hypot(u, v));
    const [x, y] = position(u * inset + 1.45 * sin(k + phase * 1.9), v * inset + 1.55 * sin(k * 2 + phase * 1.8));
    const r = zoom * (k % 2 ? 3.1 : 4.15);
    dot(x, y, r + 1.3, palette[1]);
    dot(x, y, r, palette[k % 2 ? 7 : 4]);
    dot(x - 1, y - 1, r * 0.59, palette[9]);
    dot(x - 1.5, y - 1.7, 1, palette[10]);
    return [x, y, r];
  });
  const [x, y] = position(-4 - 12 * ingest, 0);
  genome(
    c,
    { x, y, r: (52 - 10 * ingest) * zoom },
    phase * 1.7,
    chemistry[21] === 0,
    false,
    0.54 - 0.1 * ingest,
  );
  if (t > 4.2) {
    c.save();
    c.globalAlpha = step(t, 4.2, 5);
    dot(gx, gy, pocket * zoom, '#101a39');
    c.restore();
  }
  const r = (14.2 - 1.45 * wrap + 0.54 * sin(t * 3)) * zoom;
  drawCellBody(
    c,
    {
      x: gx,
      y: gy,
      r,
      edge: (a) =>
        r * (1 + 0.045 * cos(6 * a + 3.2 * phase) + 0.022 * sin(3 * a + phase) + 0.055 * cos(a * 2 - 0.45)),
    },
    chemistry,
    3.2 * phase,
    { rival: true },
  );
  light(c, gx, gy, r * 1.84, '#eb87fb', 0.1 + 0.04 * sin(t * 3));
  feed(c, t, gx, gy, r, pools);
}
