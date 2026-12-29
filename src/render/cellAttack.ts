import { cellPalette, drawCellBody, membrane } from './cellBody.ts';
import { colonyCentre, colonyRing } from './cellLayout.ts';
import { bell, contour, gate, mix, motionBrush, union, type Point } from './cellMotion.ts';
import { light } from './hazardLight.ts';
import { tau } from './specimen.ts';

const { abs, atan2, cos, hypot, max, min, sin } = Math;
const coral = [
  '#180d24',
  '#3e142e',
  '#591e37',
  '#76253f',
  '#87314b',
  '#a9364e',
  '#bd4151',
  '#b23b58',
  '#ff6653',
  '#ffb16a',
  '#fff0ac',
];

function predator(
  c: CanvasRenderingContext2D,
  b: number,
  px: number,
  py: number,
  [vx, vy]: Point,
  grab: number,
) {
  const { line, dot, vesicle } = motionBrush(c);
  for (let k = 0; k < 3; k++) {
    let last: Point = [px, py];
    for (let n = 0; n < 40; n++) {
      const h = n / 40;
      const next: Point = [px + 14 + n, py + ((k - 1) * 11 + sin(4 * b - 9 * h + 1.57 * k) * 6) * (1 + h)];
      line(last, next, coral[8], n < 10 ? 1 : 0, 0.9 - 0.83 * h);
      last = next;
    }
  }
  // The two arms curl around the moving cell while remaining joined to the predator.
  const theta = grab * 1.84,
    qx = mix(11, px - vx, grab),
    cy = (vy - py) * grab;
  const edge = (a: number) => 25.3 + 1.6 * cos(5 * a + 2 * b) + 0.94 * cos(10 * a + 4 * b);
  light(c, px, py, 42, coral[8], 0.26);
  contour(
    c,
    coral,
    px,
    py,
    26,
    26,
    b,
    (x, y) => {
      const main = edge(atan2(y, x)) - hypot(x, y * 0.98);
      if (!grab) return main;
      const h = abs(y - cy),
        z = x + qx,
        ang = min(theta, atan2(h, z));
      const tip = 5.8 - hypot(z - 23 * cos(ang), h - 23 * sin(ang));
      const side = 5.4 - hypot(max(0, abs(z - (qx - 13) / 2) - (qx - 13) / 2), h - 21);
      return mix(main, union(main, union(tip, side, 5), 9), grab);
    },
    1,
    76,
    45,
  );
  for (let k = 0; k < 9; k++) {
    const a = -1.42 + 0.355 * k + 0.065 * sin(2 * b),
      r = edge(a) - 0.7;
    const pos = (d: number): Point => [px + d * cos(a), py + d * sin(a)];
    line(pos(r), pos(r + 4), coral[8], 1);
    dot(...pos(r + 5), 1.55, coral[9]);
  }
  for (let i = -13; i <= 13; i++) {
    const h = 5 * sin(i * 0.35 + 2 * b);
    const point = (d: number): Point => [px + 2 + i * 0.23 + d, py - i * 0.97 + d * 0.23];
    if (i % 4 === 0) line(point(h), point(-h), '#de7f89');
    dot(...point(h), 1, '#ffc67d');
    dot(...point(-h), 1, '#ff82b5');
  }
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5 + 2 * b;
    vesicle([px + 15 * cos(a), py + 15 * sin(a)], 2.1, coral);
  }
}

export function drawAttack(c: CanvasRenderingContext2D, chemistry: readonly number[], time: number, reinforced = false) {
  const t = time % 10,
    b = (t * tau) / 10;
  const { link, line, dot } = motionBrush(c);
  const advance = gate(t, 0.28, 3.8, 6.45, 9.12),
    grab = gate(t, 2.1, 4.29, 6.02, 6.95);
  const pull = gate(t, 4.1, 5.91, 6.33, 7.53),
    recoil = gate(t, 6.24, 6.92, 7.43, 9.1);
  const cx = 89 + 3 * sin(b) + 4 * pull - 4 * recoil,
    cy = 120 + 3 * sin(2 * b);
  const victim: Point = [cx + colonyRing[0].orbit + 16 * pull - 4 * recoil, cy - 2 + sin(2 * b)];
  const cells = colonyRing.map(({ angle, orbit }, i): Point => {
    const a = angle + 0.038 * sin(2 * b);
    return i ? [cx + orbit * cos(a), cy + orbit * sin(a)] : victim;
  });
  const palette = cellPalette(chemistry);
  for (let i = 0; i < cells.length; i++) {
    link(cells[i], cells[(i + 1) % cells.length], palette, 4);
    link(cells[i], [cx, cy], cellPalette(chemistry, false, true));
  }
  function member([x, y]: Point, r: number, phase: number, pulse: number, variant = false, stretch = 0) {
    const radius = membrane(chemistry, r, phase, true);
    const edge = (a: number) => radius(a) * (1 + stretch * cos(2 * a));
    light(c, x, y, 1.65 * r, palette[8], 0.15);
    drawCellBody(c, { x, y, r, edge, reinforced, extension: r * stretch }, chemistry, phase, { dense: true, variant });
    for (let j = 0; j < 5; j++) {
      const a = (j * tau) / 5 + 0.34 + 0.09 * sin(phase + j),
        d = edge(a) * 0.69;
      const [u, v] = [x + d * cos(a), y + d * sin(a)];
      dot(u, v, 1.5, palette[1]);
      dot(u - 0.45, v - 0.55, 0.9, palette[9]);
    }
    if (pulse > 0.005) light(c, x, y, r * 1.9, '#66eaff', pulse);
  }
  for (let i = 1; i < cells.length; i++)
    member(cells[i], 19, 2 * b + i, 0.51 * bell(t - 5.22 - 0.38 * min(i, cells.length - i), 0.44));
  member([cx, cy], colonyCentre.radius, 2 * b, 0.72 * bell(t - 5.61, 0.55), colonyCentre.variant);
  predator(
    c,
    b,
    211 - 36 * advance + 16 * pull + 7 * recoil,
    cy - 10 + 8 * advance - 8 * recoil,
    victim,
    grab,
  );
  member(victim, 18.3, 2 * b, 0.68 * bell(t - 6.1, 0.5), false, 0.14 * pull);
  const shield = gate(t, 5.45, 6.32, 6.6, 7.7);
  if (shield) {
    const [x, y] = victim,
      r = 19.5 + 4 * shield;
    const arc = (a: number): Point => [x + r * cos(a), y + r * sin(a)];
    for (let i = 0; i < 40; i++)
      line(arc(-1.45 + i * 0.0725), arc(-1.45 + (i + 1) * 0.0725), '#93faff', 1, shield);
    light(c, x + 18, y, 29, '#60deff', 0.74 * shield);
  }
}
