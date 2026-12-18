import { aqua, blue, membrane, mineral, shell } from './cellBody';
import { bell, gate, mix, motionBrush, step, type Point } from './cellMotion';
import { light } from './hazardLight';
import { pixelBrush, tau } from './specimen';

const { abs, atan2, cos, exp, floor, max, min, PI, round, sin } = Math;
const clamp = (x: number) => max(0, min(1, x));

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

export function drawImpulse(c: CanvasRenderingContext2D, chemistry: readonly number[], time: number) {
  const { cell, primary, link, line, dot, mote } = tissue(c, chemistry);
  const t = time % 6,
    b = (t * tau) / 6;
  const wave = gate(t, 0.78, 1.17, 4.37, 5.18),
    pos = (t - 1.16) / 0.49;
  const incoming = gate(t, 0.12, 1.13, 1.32, 2.62);
  // The mechanical contraction trails the signal by a fraction of a cell.
  const grid = Array.from({ length: 7 }, (_, i) => {
    const z = i - 3,
      offset = bell(pos - i - 0.46, 0.69),
      signal = bell(pos - i, 0.6);
    const x = 40 + i * 26.7 - 5 * offset + 3 * sin(b + i * 0.55);
    const y = 122 + 20 * sin(z * 0.74) + 5 * sin(b * 2 + i * 0.68) - 11 * offset;
    const a = 0.43 * cos(z * 0.74) - 0.04;
    const pair = [-1, 1].map((s): Point => [x - s * 14 * sin(a), y + s * 14 * cos(a) * (1 - 0.18 * offset)]);
    const center: Point = [x, y];
    return { center, pair, a, signal, offset };
  });
  grid.forEach(({ pair }, i) => {
    link(pair[0], pair[1], blue, 4);
    if (i) for (let j = 0; j < 2; j++) link(grid[i - 1].pair[j], pair[j], primary, 4);
  });
  grid.forEach(({ pair, a, signal, offset }, i) => {
    for (let k = 0; k < 2; k++)
      cell(pair[k], 13.2, k === 0 ? primary : blue, 2 * b + i * 0.9 + k, a, 1 - 0.095 * offset, signal);
  });
  const between = (i: number): Point => {
    const f = clamp(pos - i),
      a = grid[i].center,
      d = grid[i + 1].center;
    return [mix(a[0], d[0], f), mix(a[1], d[1], f)];
  };
  for (let i = 0; i < 6; i++) {
    const a = grid[i].center,
      d = grid[i + 1].center;
    line(a, d, '#174063', 2);
    line(a, d, '#58abcf');
    if (i < pos) line(a, between(i), '#aaffff', 1.2, wave * exp(-max(0, pos - i - 1) * 1.29));
  }
  for (const { center, signal } of grid) {
    dot(...center, 3, blue[1]);
    dot(...center, 1.6, '#a0eafe');
    if (signal > 0.005) light(c, ...center, 26, '#6eeaff', signal * 0.6);
  }
  if (wave > 0) {
    const p = between(max(0, min(5, floor(pos))));
    light(c, ...p, 18, '#c7faff', 0.92 * wave);
    dot(...p, 3 * wave, '#fffddd');
    dot(...p, 1.4 * wave, '#ffffff');
  }
  mote(
    34 + mix(-8, 1, incoming),
    114 + 20 * sin(-2.2) + 4 * sin(b * 2) - mix(35, 0, incoming),
    4.1,
    gate(t, 0, 0.62, 1.45, 2.8),
  );
}

export function drawCavity(c: CanvasRenderingContext2D, chemistry: readonly number[], time: number) {
  const { cell, primary, link, mote } = tissue(c, chemistry);
  const t = time % 10,
    b = (t * tau) / 10;
  const fold = step(t, 1.36, 6.3),
    swallow = step(t, 6.1, 8.35),
    settle = step(t, 6.2, 9);
  const n = 13;
  const half = mix(1.02, (PI * (n - 1)) / n, fold);
  const r = mix(10.2, 13.4, fold);
  // Keep neighbours touching as the open sheet bends into a ring.
  const ring = (r * 0.99) / sin(half / (n - 1));
  const cy = mix(161, 173, fold) - settle * 2 + 2 * sin(2 * b) - ring;
  const nodes = Array.from({ length: n }, (_, i) => {
    const a = ((2 * i) / (n - 1) - 1) * half;
    const d = ring + 0.85 * cos(6 * a + 2 * b),
      angle = a + settle * 0.17;
    const pos: Point = [120 + d * sin(angle), cy + d * cos(angle)];
    return { pos, angle };
  });
  if (fold > 0.015) {
    light(c, 120, 117, 84, '#2198c6', 0.18 * fold);
    c.save();
    c.fillStyle = '#228dbd';
    const lip = nodes[0].pos[1];
    for (let y = 50; y < 185; y++) {
      const w = round(Math.sqrt(max(0, ring * ring - (y - cy) ** 2)));
      c.globalAlpha = fold * 0.18 * step(y, lip - fold * 5, lip + 32);
      c.fillRect(120 - w, y, 2 * w, 1);
    }
    c.restore();
  }
  for (let i = 1; i < n; i++) link(nodes[i - 1].pos, nodes[i].pos, primary, 6);
  if (fold > 0.87) link(nodes[0].pos, nodes[n - 1].pos, primary, step(fold, 0.87, 1) * 5);
  const meals = [
    [0, 113, 9, 5, 6],
    [-13, 130, -6, 3.8, 8],
    [13, 123, 3, 4.2, 4],
    [11, 101, -4, 3.25, 10],
    [-14, 99, -12, 3.5, 2],
  ];
  meals.forEach(([u, v, sk, m, index], i) => {
    const f = step(t, i * 0.23, 2.8 + i * 0.25),
      age = step(t, 6 + i * 0.44, 7.4 + i * 0.44);
    const [px, py] = nodes[index].pos;
    const x = mix(120 + u + (1 - f) * sk + 2 * cos(b * 2 + i), px, age);
    const y = mix(mix(32 + i * 5, v, f) + 2 * sin(b * 2 + i * 3), py, age);
    mote(x, y, m * (1 - age * 0.5), step(t, 0, 0.5) * (1 - step(age, 0.75, 1)));
  });
  nodes.forEach(({ pos, angle }, i) => {
    const f = bell(t - 6.84 - abs(i - 6) * 0.31, 0.59);
    const lip = i === 0 || i === n - 1;
    cell(
      pos,
      r,
      lip ? blue : primary,
      2 * b + i * 1.8,
      -angle,
      1.04 - 0.08 * settle,
      lip ? 0.72 * bell(t - 5.8, 0.74) : 0,
    );
    if (f > 0.025) light(c, ...pos, r * 1.4, '#ffb239', 0.74 * f);
  });
  if (swallow > 0) light(c, 120, cy, 45, '#29accb', 0.12 * swallow);
}

function rhythm(time: number) {
  const p = (time + 2) % 2;
  return bell(p - 0.34, 0.142) + 0.43 * bell(p - 0.67, 0.13);
}

export function drawHeartbeat(c: CanvasRenderingContext2D, chemistry: readonly number[], time: number) {
  const { cell, primary, link, line, dot, box } = tissue(c, chemistry);
  const t = time % 8,
    b = (t * tau) / 8;
  const state = rhythm(t - 0.17);
  const cx = 120 + 2 * cos(b),
    cy = 120 + 2.6 * sin(2 * b);
  const a = -0.36 + 0.056 * sin(b),
    co = cos(a),
    si = sin(a);
  const squeeze = (v: number) => rhythm(t - 0.16 - v * 0.003);
  const wall = (v: number) => 8 + (36 - 13 * squeeze(v)) * bell(v, 44);
  const position = (u: number, v: number): Point => {
    const x = u + 5 * sin(v / 25 + 0.5);
    return [cx + co * x - si * v, cy + si * x + co * v];
  };
  // Draw a cross section following the contraction down the channel.
  const shades = ['#391f45', '#452447', '#54264b', '#60294d', '#6d2c50', '#7b2f52', '#893254', '#983556'];
  c.save();
  for (let v = -109; v <= 109; v++) {
    const w = wall(v);
    c.globalAlpha = 1 - step(abs(v), 79, 109);
    const [x, y] = position(0, v);
    for (let u = -round(w + 9); u <= round(w + 9); u++) {
      const z = abs(u) - w;
      const shade =
        z > 6
          ? '#0c283f'
          : z > 4
            ? '#418fa3'
            : z > 1
              ? '#83dcce'
              : z > -0.8
                ? '#123f59'
                : shades[round(9 * (0.15 + 0.42 * (1 - abs(u / w)) + 0.2 * state))];
      box(x + u * co, y + u * si, 2, 1, shade);
    }
  }
  c.restore();
  light(c, cx, cy, 66, '#ff4458', 0.12 + 0.4 * state);
  // Four beats carry each particle through the chamber and back off screen.
  const cycle = t / 2,
    cycles = floor(cycle),
    cc = cycle - cycles;
  const flow = cycles + 0.62 * step(cc, 0.1, 0.4) + 0.09 * step(cc, 0.38, 0.53) + 0.29 * cc;
  for (let i = 0; i < 11; i++) {
    const v = 98 - 196 * ((flow / 4 + i * 0.61803398875) % 1);
    const u = sin(i * 4.74 + v * 0.028) * max(0, wall(v) - 7) * 0.89;
    const [x, y] = position(u, v);
    const r = (i % 3 ? 2.45 : 3.58) * (1 + 0.12 * state);
    c.save();
    c.globalAlpha = 1 - step(abs(v), 68, 103);
    light(c, x, y, r * 4.6, '#ff673a', 0.58);
    dot(x, y, r + 0.7, '#b52c43');
    dot(x, y, r, '#ff8458');
    dot(x - 0.5, y - 0.64, r * 0.75, '#ffce84');
    box(x - 1, y - 1, 1, 1, '#fff7ce');
    c.restore();
  }
  for (const side of [-1, 1]) {
    const row = Array.from({ length: 8 }, (_, i) => {
      const v = (i - 3.5) * 19.4,
        r = 11.4 + 1.2 * (1 - abs(v) / 75);
      const pos = position(side * (wall(v) + r * 0.81 + 3.3), v);
      const theta = a + atan2(6, side * (wall(v + 3) - wall(v - 3)) + 0.9);
      return { pos, theta, v, r };
    });
    for (let i = 1; i < row.length; i++) link(row[i - 1].pos, row[i].pos, blue, 5);
    row.forEach(({ pos, theta, v, r }, i) => {
      const con = squeeze(v);
      cell(pos, r, abs(v) > 48 ? blue : primary, b * 2 + 1.5 * i, theta, 1.07 - 0.14 * con, 0.58 * con);
    });
    for (const v of [-48, 48]) {
      const s = squeeze(v),
        w = wall(v);
      const hinge = position(side * (w - 1), v),
        tip = position(side * w * (v > 0 ? 0.5 + 0.33 * s : 0.78 - 0.53 * s), v - 9);
      line(hinge, tip, '#103451', 3);
      line(hinge, tip, '#55bdb2', 2);
      line(hinge, tip, '#c0fff1', 1);
    }
  }
}
