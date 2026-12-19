import { specializedColony } from './cell';
import { aqua, blue, drawCellBody, encounterSize, membrane, mineral, shell } from './cellBody';
import { bell, mix, motionBrush, step, type Point } from './cellMotion';
import { light } from './hazardLight';
import { pixelBrush, tau } from './specimen';

const { abs, cos, max, PI, round, sin } = Math;

function tissue(c: CanvasRenderingContext2D, chemistry: readonly number[]) {
  const { dot, box } = pixelBrush(c);
  const primary = chemistry[15] === 1 ? mineral : aqua;
  function cell(
    [x, y]: Point,
    r: number,
    p: string[],
    phase: number,
    angle: number,
    stretch: number,
    pulse: number,
  ) {
    // Stretch along the local tissue axis, compensating across it to preserve area.
    const radius = membrane(chemistry, r, phase, true);
    const edge = (a: number) => radius(a) * (1 + (stretch - 1) * cos(2 * (a - angle)));
    light(c, x, y, 1.65 * r, p[8], 0.15);
    shell(c, { x, y, r, edge, extension: r * abs(stretch - 1) }, p, phase);
    for (let k = 0; k < 4; k++) {
      const a = (tau * k) / 4 + 0.68 + 0.22 * sin(phase + k);
      const px = x + 0.56 * r * cos(a),
        py = y + 0.57 * r * sin(a);
      dot(px, py, 1.35, p[1]);
      box(px, py, 1, 1, p[k % 2 ? 9 : 8]);
    }
    dot(x, y, r * 0.32, p[1]);
    dot(x - 0.5, y - 0.4, r * 0.226, p[8]);
    dot(x - 1, y - 1, 1.3, p[10]);
    if (pulse > 0.005) light(c, x, y, r * 1.95, '#65deff', pulse * 0.94);
  }
  return { cell, primary, ...motionBrush(c) };
}

// Walk the previous colony from the left lip to the right. Cell 0 is the core.
// Negative indices are daughters budding from the corresponding outer cell.
const origins = [6, -5, 5, 4, -4, 3, 0, 2, -1, 1, 8, -8, 7];

export function drawCavity(c: CanvasRenderingContext2D, chemistry: readonly number[], time: number) {
  const { cell, primary, link, mote } = tissue(c, chemistry);
  const t = time % 10,
    b = (t * tau) / 10;
  const fold = step(t, 1.36, 6.3),
    swallow = step(t, 6.1, 8.35),
    settle = step(t, 6.2, 9);
  const spread = step(t, 0.7, 3.35),
    mature = step(t, 1.05, 2.2),
    shrink = step(t, 0.85, 2.85),
    growth = step(t, 1.25, 2.7);
  const scale = encounterSize / 180;
  const n = origins.length;
  const half = mix(1.02, (PI * (n - 1)) / n, fold);
  const r = mix(10.2, 13.4, fold);
  // Keep neighbours touching as the open sheet bends into a ring.
  const ring = (r * 0.99) / sin(half / (n - 1));
  const cy = mix(161, 173, fold) - settle * 2 + 2 * sin(2 * b) - ring;
  const nodes = origins.map((origin, i) => {
    const a = ((2 * i) / (n - 1) - 1) * half;
    const d = ring + 0.85 * cos(6 * a + 2 * b),
      angle = a + settle * 0.17;
    const source = abs(origin), bud = origin < 0;
    const start = ((source - 0.5) * tau) / specializedColony.ring + 0.05 * t;
    const orbit = source === 0 ? 0 : specializedColony.orbit * scale;
    const pos: Point = [
      120 + mix(orbit * cos(start), d * sin(angle), spread),
      mix(120 + orbit * sin(start), cy + d * cos(angle), spread),
    ];
    const initial = source === 0 ? specializedColony.coreRadius : specializedColony.radius;
    const radius = bud ? r * growth : mix(initial * scale, r, shrink);
    return { pos, angle, radius, source, bud };
  });
  const joined = step(t, 2.8, 3.35);
  if (joined > 0) {
    light(c, 120, 117, 84, '#2198c6', 0.18 * fold * joined);
    c.save();
    c.fillStyle = '#228dbd';
    const lip = nodes[0].pos[1];
    for (let y = 50; y < 185; y++) {
      const w = round(Math.sqrt(max(0, ring * ring - (y - cy) ** 2)));
      c.globalAlpha = joined * fold * 0.18 * step(y, lip - fold * 5, lip + 32);
      c.fillRect(120 - w, y, 2 * w, 1);
    }
    c.globalAlpha = joined;
    for (let i = 1; i < n; i++) link(nodes[i - 1].pos, nodes[i].pos, primary, 6);
    if (fold > 0.87) link(nodes[0].pos, nodes[n - 1].pos, primary, step(fold, 0.87, 1) * 5);
    c.restore();
  }
  const meals = [
    [0, 113, 9, 5, 6],
    [-13, 130, -6, 3.8, 8],
    [13, 123, 3, 4.2, 4],
    [11, 101, -4, 3.25, 10],
    [-14, 99, -12, 3.5, 2],
  ];
  meals.forEach(([u, v, sk, m, index], i) => {
    const f = step(t, 1.6 + i * 0.16, 3.45 + i * 0.17),
      age = step(t, 6 + i * 0.44, 7.4 + i * 0.44);
    const [px, py] = nodes[index].pos;
    const x = mix(120 + u + (1 - f) * sk + 2 * cos(b * 2 + i), px, age);
    const y = mix(mix(32 + i * 5, v, f) + 2 * sin(b * 2 + i * 3), py, age);
    mote(x, y, m * (1 - age * 0.5), step(t, 1.3, 2) * (1 - step(age, 0.75, 1)));
  });
  nodes.forEach(({ pos, angle, radius, source, bud }, i) => {
    if (radius < 2) return;
    if (!bud && mature < 1) {
      const [x, y] = pos;
      const phase = t + source;
      const edge = membrane(chemistry, radius, phase, true);
      drawCellBody(c, { x, y, r: radius, edge }, chemistry, phase, {
        core: source === 0, dense: true, variant: chemistry[19] === 1 && source % 2 === 0,
      });
      if (!mature) return;
      c.globalAlpha = mature;
    }
    const f = bell(t - 6.84 - abs(i - 6) * 0.31, 0.59);
    const lip = i === 0 || i === n - 1;
    cell(
      pos,
      radius,
      lip ? blue : primary,
      2 * b + i * 1.8,
      -angle,
      1.04 - 0.08 * settle,
      lip ? 0.72 * bell(t - 5.8, 0.74) : 0,
    );
    c.globalAlpha = 1;
    if (f > 0.025) light(c, ...pos, r * 1.4, '#ffb239', 0.74 * f);
  });
  if (swallow > 0) light(c, 120, cy, 45, '#29accb', 0.12 * swallow);
}
