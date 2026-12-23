import {
  arch,
  ridge,
  motes,
  skyline,
  gold,
  rose,
  jade,
  type Brush,
  type PerformanceScene,
} from './epilogueStage.ts';
import { atmosphere, platform } from './epilogueHabitat.ts';
import { hash, noise } from './noise.ts';
import { ease } from './hazardLight.ts';
import { aqua, blend, clamp, dark, field, mix, warm, white, type Point, type Color } from './pixelScene.ts';

const { sin, cos, abs, PI } = Math;

// Edges and faults follow a single stratum. Only the light in the cuts moves.
function tablet(b: Brush, cx: number, cy: number, w: number, h: number, age: number) {
  for (let j = -h; j <= h + 9; j++)
    for (let i = -w; i <= w; i++) {
      const x = cx + i,
        y = cy + j;
      const u = i + j * 0.09;
      const d = Math.min(w - abs(u), h - abs(j), w + h - abs(u) - abs(j) - 12) - noise(x / 6, y / 8) * 5;
      if (d < 0) {
        if (j > 0 && d > -8) b.dot(x, y, blend(dark, [86, 48, 57], 0.44 * hash(x, y)));
        continue;
      }
      const strata = field(x / 62, (y + 0.11 * x) / 10);
      const grain = hash(x, y) * 0.16 + strata * 0.51 + noise(x / 5, y / 5) * 0.24;
      const rim = d < 2 ? (j < 0 || u < 0 ? 0.65 : -0.3) : d < 5 ? -0.14 : 0;
      b.dot(x, y, blend([17, 14, 39], [146, 111, 118], clamp(grain * 0.89 + rim)));
      if (Math.abs(strata - 0.59) < 0.014) b.dot(x, y, [255, 199, 147], 0.32);
      if (d < 2 && j < 0) b.dot(x, y, gold, 0.4);
      if (age && d < 19 * hash(x, y) && field(x / 19, y / 23) > 0.47)
        b.dot(x, y, blend([9, 46, 54], jade, grain * 0.78));
    }
  for (let s = 0; s < 8; s++) {
    const a = hash(s, 5) * 2 * PI;
    const x = cx + cos(a) * (w - 4),
      y = cy + sin(a) * (h - 6);
    for (let j = 0; j < 20; j++) b.dot(x - j * cos(a) + noise(j / 4, s) * 4, y - j * sin(a), dark, 0.75);
  }
}
function glyph(
  b: Brush,
  x: number,
  y: number,
  r: number,
  p: number,
  col: Color,
  shine: number,
  rhythm: string,
): Point {
  let tip: Point = [x, y];
  for (let i = 0; i <= Math.floor(p * 260); i++) {
    const f = i / 260,
      a = f * PI * 2.7 - 1.6;
    const d = r * (0.08 + 0.82 * f);
    const u = x + d * cos(a),
      v = y + d * sin(a);
    tip = [u, v];
    b.oval(u, v + 0.9, r * 0.064 + 1, r * 0.057 + 1, dark);
    b.dot(u + 1, v + 2, gold, 0.47);
  }
  for (let i = 0; i <= Math.floor(p * 260); i++) {
    const f = i / 260,
      a = f * PI * 2.7 - 1.6,
      d = r * (0.08 + 0.82 * f);
    const u = x + d * cos(a),
      v = y + d * sin(a);
    const lit = clamp(0.54 + shine * 0.45 + 0.22 * sin(f * 32));
    b.oval(u, v, Math.max(1, r * 0.042), Math.max(1, r * 0.042), col, lit);
    if (i % 5 === 0) b.dot(u, v, white, 0.72 * shine);
    if (i % 12 === 0) b.glow(u, v, r * 0.34, col, 0.22 * shine);
  }
  for (let k = 0; k < 3; k++) {
    const h = rhythm[k] === '1' ? 1.06 : 0.86;
    const a = -1.52 + (k - 1) * 0.43;
    if (p > 0.75 + k * 0.08)
      b.line(x + cos(a) * r * 0.69, y + sin(a) * r * 0.69, x + cos(a) * r * h, y + sin(a) * r * h, col);
  }
  return tip;
}
function flecks(b: Brush, t: number, tip: Point, p: number) {
  if (p <= 0 || p >= 1) return;
  b.glint(...tip, gold, 1.5);
  for (let i = 0; i < 23; i++) {
    const f = (t * 2 + hash(12, i)) % 1;
    b.dot(
      tip[0] + (hash(i, 6) - 0.5) * f * 26,
      tip[1] - f * 17 * hash(7, i) + 16 * f * f,
      i % 2 ? warm : white,
      1 - f,
    );
  }
}
export const engrave: PerformanceScene =
  (cast, rhythm = '010', medium = 'land') =>
  (b) => {
    const player = cast(b);
    const drift = medium === 'land' ? undefined : atmosphere(b, medium);
    if (medium === 'land') {
      b.space(84, [114, 64, 178]);
      b.glow(185, 95, 243, [255, 99, 69], 1.22, 115);
      b.sun(156, 85, 0.93);
      b.mountain(100, 69, 34, [[57, 32, 63], [124, 66, 79], gold]);
      skyline(b, 126, 12, warm);
    }
    arch(b, 199, 146, 153, 131, 18, gold);
    if (medium === 'air') platform(b, 200, 145, 172);
    else ridge(b, 142, 19, medium === 'land' ? rose : aqua);
    tablet(b, 236, 103, 64, 47, 0);
    for (let k = 0; k < 5; k++)
      for (let j = 0; j < 9; j++) {
        const x = 238 + j * 5,
          y = 81 + 10 * k;
        b.line(x, y, x + 2, y - 2 - hash(k, j) * 4, dark);
        b.dot(x, y + 1, gold, 0.61);
      }
    return (t) => {
      drift?.(t);
      const p = ease((t - 0.8) / 6.7);
      const tip = glyph(b, 207, 101, 25, p, gold, 0.8, rhythm);
      const hand: Point = [tip[0] - 30, tip[1] - 11];
      const grip: Point = [Math.min(hand[0], 176), hand[1]];
      b.glow(154, 103, 72, warm, 0.45);
      player(t, 119, 145, 128, { target: grip });
      b.line(grip[0] - 4, grip[1] + 1, tip[0], tip[1] + 1, dark);
      b.line(grip[0] - 4, grip[1], ...tip, gold);
      b.glow(...tip, 36, warm, 0.72);
      flecks(b, t, tip, p);
      for (let i = 0; i < 5; i++) {
        const k = ease((t - i * 0.45 - 4) / 2);
        b.glow(257, 80 + i * 10, 30, warm, 0.62 * k, 5);
        for (let j = 0; j < 9; j++)
          b.line(238 + j * 5, 81 + i * 10, 240 + j * 5, 79 + i * 10 - hash(i, j) * 4, gold, k);
      }
      motes(b, t, gold, 3);
    };
  };
export const rediscover: PerformanceScene =
  (cast, rhythm = '010', medium = 'land') =>
  (b) => {
    const finder = cast(b, 'visitor');
    const drift = medium === 'land' ? undefined : atmosphere(b, medium);
    if (medium === 'land') {
      b.space(11, [39, 78, 133]);
      b.glow(179, 77, 190, [36, 142, 139], 0.85);
      b.mountain(94, 71, 42, [dark, [31, 88, 89], jade]);
    }
    if (medium === 'air') platform(b, 189, 157, 145, .43);
    else ridge(b, 126, 5, jade);
    tablet(b, 187, 94, 117, 64, 1);
    for (let i = 0; i < 37; i++) {
      const x = 54 + hash(i, 37) * 284,
        y = 12 + hash(i, 7) * 23;
      const n = 7 + hash(i, 9) * 35;
      for (let j = 0; j < n; j++) {
        const u = x + sin(j * 0.22 + i) * 2;
        b.dot(u, y + j, [27, 99, 88]);
        if (j % 5 === 0)
          b.line(u, y + j, u + 4 * sin(j + i), y + j + 3, blend(dark, jade, 0.35 + hash(i, j) * 0.62));
      }
    }
    return (t) => {
      drift?.(t);
      const q = ease((t - 1.1) / 5.7);
      const lit = 0.47 + 0.36 * sin(t * 2);
      glyph(b, 140, 98, 44, 1, gold, lit, rhythm);
      b.glow(143, 102, 79, warm, 0.43 + 0.19 * lit);
      const tip = glyph(b, 229, 98, 44, q, aqua, 0.91, rhythm);
      b.glow(...tip, 44, aqua, 0.69);
      const [x, y] = tip;
      const cx = 321 - 17 * ease(t / 3);
      finder(t, cx, 131 + 3 * sin(t), 91, { flip: true, light: aqua });
      // A flexible filament streams from the visitor, following the original spiral.
      for (let j = 0; j <= 140; j++) {
        const u = j / 140;
        const a = mix(cx - 16, x, u),
          v = mix(102, y, u) + sin(PI * u) * (13 + 5 * sin(u * 5 + t * 2));
        b.oval(a, v, 2 - u, 2 - u, [11, 30, 58]);
        b.dot(a, v - 1, aqua, 0.83 + 0.17 * sin(u * 26 - t * 4));
      }
      flecks(b, t, tip, q);
      for (const cx of [140, 229]) {
        const beat = t - 7.1 - (cx === 229 ? 0.43 : 0);
        for (const [k, at] of [0.4, 1.35, 2.7].entries()) {
          const power = Math.exp(-(((beat - at) / (rhythm[k] === '1' ? 0.44 : 0.21)) ** 2));
          b.glow(cx, 94, 67, cx === 140 ? gold : aqua, power);
        }
      }
      motes(b, t, jade, 10);
    };
  };
