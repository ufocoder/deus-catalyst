import type { Medium } from '../game/settlements.ts';
import { atmosphere, platform, habitatCity, projection } from './epilogueHabitat.ts';
import { moonBeats } from './epilogueScenes.ts';
import {
  arch,
  ridge,
  motes,
  skyline,
  gold,
  rose,
  type Brush,
  type PerformanceScene,
} from './epilogueStage.ts';
import { hash } from './noise.ts';
import { ease } from './hazardLight.ts';
import { aqua, blend, cool, dark, warm, white, type Color, type PixelScene } from './pixelScene.ts';
import { water } from './legacyLandscapes.ts';

const { sin, cos, PI, round, exp } = Math;
const brass = [181, 103, 54],
  steel = [83, 100, 139];

function clock(b: Brush, x: number, col: Color, marks: number) {
  const y = 95;
  for (let r = 33; r >= 1; r--) {
    const bevel = [33, 31, 26, 24, 17, 7].includes(r);
    for (let i = 0; i < 320; i++) {
      const a = (i / 160) * PI;
      const shade = 0.48 + 0.31 * cos(a + 2) + 0.18 * sin(a * 7);
      const v = bevel ? shade + 0.2 : r > 24 ? 0.7 * shade : r > 17 ? 0.12 : 0.24 + 0.09 * sin(a * marks);
      b.dot(x + r * cos(a), y + r * sin(a), blend(dark, r > 24 ? gold : col, v));
    }
  }
  for (let j = 0; j < marks * 2; j++) {
    const a = (j * PI) / marks,
      s = sin(a),
      c = cos(a);
    b.line(x + s * 22, y + c * 22, x + s * (j % 2 ? 21 : 18), y + c * (j % 2 ? 21 : 18), j % 2 ? col : white);
    if (j % 2 === 0) b.dot(x + s * 28, y + c * 28, col);
  }
}
export const festival = (medium: Medium): PixelScene => (b) => {
  const motion = medium === 'land' ? undefined : atmosphere(b, medium);
  if (medium === 'land') b.space(42, [103, 49, 139]);
  b.glow(200, 88, 209, rose, 0.63);
  b.glow(98, 97, 135, cool, 0.74);
  b.glow(302, 97, 132, warm, 0.85);
  if (medium === 'land') {
    b.mountain(116, 50, 91, [[32, 24, 64], [77, 39, 86], rose]);
    skyline(b, 139, 17, gold);
  } else {
    if (medium === 'air') platform(b, 200, 139, 171);
    for (let i = 0; i < 17; i++)
      habitatCity(b, medium, 40 + 20 * i, 139, 18 + hash(i, 9) * 47, i < 8 ? cool : warm, .72);
  }
  arch(b, 200, 138, 71, 99, 7, gold);
  for (let i = 0; i < 11; i++) {
    const x = 127 + i * 14.6;
    b.line(x, 136, x + 2, 126, steel);
    b.line(x + 3, 136, x + 3, 126, dark);
  }
  for (let k = 0; k < 6; k++) b.line(113 + k, 127 + k, 287 - k, 127 + k, k === 2 ? gold : dark);
  b.oval(200, 52, 7, 7, dark);
  b.oval(200, 52, 6, 6, gold);
  b.oval(202, 51, 5, 5, [76, 37, 77]);
  const reflect = motion ?? water(b, 140, [10, 18, 40]);
  for (const x of [165, 235]) clock(b, x, x < 200 ? cool : warm, x < 200 ? 12 : 9);
  return (t) => {
    for (const s of [-1, 1]) {
      const x = 200 + s * 35,
        col = s === 1 ? warm : cool;
      const p = ease((t - 0.3) / (s === 1 ? 4.7 : 3.6)),
        a = s * (1 - p) * PI * 1.52;
      for (const k of [-1, 1]) {
        const f = k === 1 ? 1 : 0.34;
        b.line(
          x,
          95,
          x + sin(a * f) * (k === 1 ? 22 : 14),
          95 - cos(a * f) * (k === 1 ? 22 : 14),
          k === 1 ? white : col,
        );
      }
      b.glint(x, 95, col, 1);
      b.glow(x, 95, 51, col, 0.17 + 0.5 * p);
      for (let j = 0; j < 13; j++) {
        const u = j / 12;
        const px = x + s * (39 + u * 90),
          py = 82 + 22 * sin(u * PI) - u * 9;
        if (j) b.line(px, py, px - s * 7.5, 82 + 22 * sin((u - 1 / 12) * PI) - (u - 1 / 12) * 9, brass);
        const lit = ease((t - 4.7 - u * 1.6) / 0.7);
        b.oval(px, py + 5, 2, 4, blend([88, 37, 49], col, lit));
        b.glow(px, py + 5, 12, col, lit * 0.82);
        b.dot(px, py + 5, white, lit);
      }
      for (let k = 0; k < 4; k++) {
        const f = (t - 4.8 - k * 1.33 - (s === 1 ? 0.4 : 0)) / 2;
        if (f < 0 || f > 1) continue;
        const cx = 200 + s * (78 + 43 * hash(k, 8)),
          cy = 36 + 24 * hash(k, 5);
        for (let i = 0; i < 74; i++) {
          const a = i * 2.4,
            r = (1 - (1 - f) ** 3) * (14 + 22 * hash(i, k)),
            v = (medium === 'water' || medium === 'ice' ? -18 : 24) * f * f;
          const dx = cos(a) * r,
            dy = sin(a) * r;
          b.line(cx + dx, cy + dy + v, cx + dx * 0.92, cy + dy * 0.92 + v - 2, col, 1 - f);
          b.dot(cx + dx, cy + dy + v, white, (1 - f) ** 2);
        }
        b.glow(cx, cy, 57, col, (1 - f) * 0.61);
      }
    }
    reflect(t);
  };
};

export const workshop: PerformanceScene = (cast, _, medium = 'land') => (b) => {
  const maker = cast(b);
  const drift = medium === 'land' ? undefined : atmosphere(b, medium, 94);
  if (!drift) b.space(15, [65, 55, 156]);
  b.glow(240, 83, 234, [211, 76, 108], 0.7);
  b.pebble(217, 51, 22, -1, true);
  b.glow(199, 47, 38, cool, 0.64);
  for (let i = 0; i < 9; i++) b.dot(204 + hash(i, 8) * 17, 55 + hash(3, i) * 4, warm);
  if (medium === 'land') skyline(b, 138, 39, gold);
  else for (const x of [36, 90, 151, 254, 303, 363])
    habitatCity(b, medium, x, 145, 39 + 36 * hash(x, 2), cool, .65);
  arch(b, 200, 145, 127, 144, 31, steel);
  for (const side of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const x = 200 + side * (120 + i * 6);
      b.line(x, 12, x, 146, i % 2 ? gold : steel);
      b.line(x, 41, x + side * 22, 133, brass);
    }
  if (medium === 'air') platform(b, 200, 145, 168);
  else ridge(b, 145, 12, steel);
  // Tuned metal tongues and the workshop's suspended striker.
  for (let i = 0; i < 9; i++) {
    const x = 167 + i * 10,
      h = 14 + round(21 * (1 + sin(i * 0.67)));
    for (let u = 0; u < 8; u++)
      b.line(x + u, 139, x + u, 139 - h, blend(dark, u < 3 ? gold : brass, 0.22 + 0.6 * sin((PI * u) / 8)));
    b.line(x, 139 - h, x + 7, 139 - h, gold);
    b.line(x, 144, x + 7, 144, brass);
    b.line(x, 129, x + 7, 129, dark);
  }
  for (let i = 0; i < 6; i++) b.line(160, 137 + i, 262, 137 + i, i === 1 ? gold : dark);

  return (t) => {
    drift?.(t);
    if (medium === 'ice' || medium === 'water') projection(b, 217, 51, 22, t);
    const beat = (u: number) => moonBeats.reduce((v, n) => v + exp(-(((u - n) / 0.107) ** 2)), 0);
    const received = beat(t - 1) + beat(t - 6),
      reply = beat(t - 3.5) + beat(t - 6);
    b.glow(207, 53, 40, cool, received);
    for (let k = 0; k < 4; k++) {
      const dt = (t - 1 - moonBeats[k] + 10) % 5;
      if (dt < 0.78) b.glint(207 + 22 * dt, 55 + 37 * dt, cool, 1.3);
      const x = 167 + [2, 5, 7, 3][k] * 10;
      const pulse = exp(-(((dt - 0.78) / 0.33) ** 2));
      b.glow(x, 113, 28, aqua, pulse * 1.16);
    }
    const ax = 261 + reply * 5,
      ay = 84 + reply * 29;
    for (let i = 0; i < 9; i++) {
      b.line(320 + i, 144, 292 + i, 62, i === 1 ? gold : i < 5 ? brass : dark);
      b.line(292, 60 + i, ax, ay + i, i === 2 ? gold : i < 6 ? brass : dark);
    }
    for (const [x, y] of [
      [295, 64],
      [ax, ay + 3],
    ]) {
      for (const [r, c] of [
        [10, dark],
        [8, brass],
        [6, steel],
        [4, dark],
        [2, gold],
      ] as const)
        b.oval(x, y, r, r, c);
    }
    b.line(ax, ay + 3, 244, ay + 12, white);
    b.box(239, ay + 9, 10, 7, brass);
    b.line(239, ay + 15, 248, ay + 15, gold);
    b.glow(244, 127, 67, warm, reply);
    for (let i = 0; i < 40; i++) {
      const q = hash(i, 6);
      b.dot(244 + q * (hash(i, 13) - 0.5) * 53, 127 - q * 31 * hash(4, i), gold, reply);
    }
    maker(t, 120, 146, 105, { target: [163, 105 + reply * 6], light: gold });
    motes(b, t, warm, 29, 25);
  };
};
