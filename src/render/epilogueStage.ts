import type { Medium } from '../game/settlements.ts';
import { hash, noise } from './noise.ts';
import { blend, dark, field, type Color, type PixelScene, type Point } from './pixelScene.ts';

export type Brush = Parameters<PixelScene>[0];
type Pose = { floating?: boolean; backView?: boolean; target?: Point; flip?: boolean; alpha?: number; light?: Color; tint?: Color };
type Actor = (t: number, x: number, ground: number, size: number, pose?: Pose) => void;
export type Cast = (brush: Brush, role?: 'visitor') => Actor;
export type PerformanceScene = (cast: Cast, rhythm?: string, medium?: Medium) => PixelScene;

const { round, sin, cos, abs, PI } = Math;
export const rose = [255, 106, 108],
  jade = [71, 207, 146],
  gold = [255, 207, 121],
  violet = [129, 108, 211];

export function ridge(b: Brush, y: number, seed: number, tint: Color) {
  for (let x = 0; x < 400; x++) {
    const h = round(y + 6 * (field(x / 28, seed) - 0.5) + 0.00085 * (x - 200) ** 2 * sin(seed));
    for (let j = 0; j < 180 - h; j++) {
      const grain = noise(x / 9, j / 3 + seed) * 0.35 + hash(x, j) * 0.19;
      b.dot(x, h + j, blend(dark, tint, (grain + (j < 2 ? 0.37 : 0)) * Math.exp(-j / 18)));
    }
  }
}
export function motes(b: Brush, t: number, col: Color, seed: number, n = 50) {
  for (let j = 0; j < n; j++) {
    const x = 35 + 329 * hash(j, seed) + 8 * cos(j + t * 0.6),
      f = (hash(seed, j) + t * 0.069) % 1;
    const y = 154 - f * 107;
    const p = sin(f * PI) * (0.6 + 0.4 * sin(j + t * 2));
    b.dot(x, y, col, p);
    if (j % 4 === 0) b.glow(x, y, 7, col, p * 0.8);
  }
}
export function arch(
  b: Brush,
  cx: number,
  base: number,
  rx: number,
  ry: number,
  width: number,
  color: Color,
) {
  for (let d = width; d >= 0; d -= 0.5) {
    const light = d < 1 || d > width - 1 || abs(d - width * 0.46) < 0.6;
    for (let j = 0; j < 600; j++) {
      const a = (j * PI) / 599;
      const x = cx + (rx + d) * cos(a),
        y = base - (ry + d) * sin(a);
      const v = (0.25 + 0.75 * sin(a + 0.45) ** 2) * (0.72 + hash(round(x), round(y)) * 0.28);
      b.dot(x, y, blend(dark, color, (light ? 0.93 : 0.2 + 0.1 * cos(d)) * v));
      if (j % 31 === 0) b.dot(x, y, dark, 0.78);
    }
  }
}
export function skyline(b: Brush, y: number, seed: number, light: Color) {
  for (let i = 0; i < 75; i++) {
    const x = i * 5 + 12,
      h = 7 + round(28 * hash(i, seed) + 7 * cos(i * 0.28)),
      top = y - h;
    b.box(x, top, 6, h, [30, 27, 57]);
    b.line(x, top, x + 4, top, light, 0.57);
    b.line(x, top, x, top - 5 * hash(seed, i), light, 0.5);
    for (let j = 3; j < h; j += 3) b.line(x + 1, top + j, x + 3, top + j, light, hash(i, j) * 0.74);
  }
}
