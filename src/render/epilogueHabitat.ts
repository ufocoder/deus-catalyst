import type { Medium } from '../game/settlements.ts';
import { type Brush, gold, jade } from './epilogueStage.ts';
import { hash, noise } from './noise.ts';
import { aqua, blend, clamp, cool, dark, field, warm, white, type Color } from './pixelScene.ts';

const { sin, cos, abs, round } = Math;

// Painted once per shot. Only the suspended particles and drifting lights move.
export function atmosphere(b: Brush, medium: Exclude<Medium, 'land'>) {
  const sky = medium === 'air', frozen = medium === 'ice';
  const rim = sky ? [252, 157, 105] : frozen ? [104, 173, 246] : [46, 191, 191];
  const base = sky ? [49, 27, 86] : [9, 41, 90];
  for (let x = 0; x < 400; x++) {
    const ceiling = frozen ? 8 + 37 * field(x / 32, 8) + 10 * noise(x / 4, 33) : 0;
    for (let y = 0; y < 180; y++) {
      const n = field(x / 66, y / 16 + x * .004);
      if (sky) {
        const d = y - 100 + 11 * sin(x / 55) + 39 * (n - .5);
        const lum = clamp(1 - abs(d) / 81);
        b.dot(x, y, blend(dark, base, .5 + .4 * n));
        b.dot(x, y, rim, lum ** 2 * (.49 + .45 * n));
        if (d > 10) b.dot(x, y, [20, 15, 55], clamp((d - 9) / 9) * .68);
        if (d < -30 && hash(x, y) > .997) b.dot(x, y, white, .7);
      } else {
        const ray = noise((x + y * .38) / 11, 3) ** 4;
        const light = clamp(1 - y / 160);
        b.dot(x, y, blend(dark, base, light));
        b.dot(x, y, rim, (.3 * ray + .78 * n) * light ** 2);
        if (y < ceiling) {
          const edge = ceiling - y;
          b.dot(x, y, blend([24, 58, 112], cool, edge < 2 ? .98 : n * .74));
        }
      }
    }
  }
  if (sky) b.sun(246, 78, .92);
  else {
    b.glow(200, 21, 182, rim, .53, 65);
    b.mountain(142, 56, 22, [dark, [22, 65, 92], cool]);
  }
  return (t: number) => {
    for (let i = 0; i < 80; i++) {
      const speed = 3 + hash(i, 2) * 9;
      const x = sky ? (i * 79 + speed * t) % 400 : i * 79 % 400 + sin(i + t) * 3;
      const y = sky ? 70 + 92 * hash(i, 3) + sin(i + t) * 2 : 157 - (i * 41 + speed * t) % 129;
      const alpha = .3 + .24 * sin(t * 2 + i);
      b.dot(x, y, white, alpha);
      if (sky) b.line(x - 5, y, x, y, gold, alpha * .45);
      else if (i % 6 === 0) b.oval(x + 1, y + 1, 1, 1, aqua, alpha * .42);
    }
  };
}

// A ribbed buoyant hull carries the deck. Seed pods trail below the hull when abandoned.
export function platform(b: Brush, x: number, y: number, radius: number, power = 1) {
  for (let i = -radius; i <= radius; i++) {
    const f = i / radius, depth = (1 - f * f) ** .68 * Math.min(20, radius * .4);
    b.line(x + i, y, x + i, y + depth, dark);
    b.line(x + i, y + 2, x + i, y + depth * .64, [72, 56, 100], i % 8 ? .83 : .32);
    b.dot(x + i, y, gold, .7);
    if (i % 5 === 0) b.dot(x + i, y + 3, warm, power);
  }
  for (const s of [-1, 1]) {
    const u = x + s * radius * .42;
    b.oval(u, y + 13, 6, 2, cool, power);
    b.glow(u, y + 14, 14, cool, power * .7);
  }
}

export function habitatCity(b: Brush, medium: Medium, x: number, y: number, h: number, hue: Color, power: number) {
  const sky = medium === 'air';
  const r = Math.max(2, round(h * .21));
  for (let i = 0; i < h; i++) {
    const u = i / h;
    const w = r * (.29 + .1 * sin(13 * u) + .42 * (1 - u) ** 3);
    b.line(x - w, y - i, x + w, y - i, dark);
    b.line(x - w, y - i, x, y - i, hue, .4);
    if (i % 5 === 0) b.line(x - w - 1, y - i, x + w + 1, y - i, hue, .65);
    if (i % 5 === 2) b.dot(x + 1, y - i, gold, power);
  }
  const cy = y - h * .74;
  for (let j = -r; j <= r; j++) {
    const f = j / r, top = Math.sqrt(1 - f * f) * r * (sky ? 1.28 : .84);
    b.line(x + j, cy, x + j, cy - top, dark);
    b.line(x + j, cy, x + j, cy - top, hue, j % 4 ? .35 - .19 * f : .65);
    b.dot(x + j, cy - top, white, .54);
    b.dot(x + j, cy, gold, power);
  }
  b.glow(x, cy, r * 2, hue, power * .4);
}

export function fronds(b: Brush, x: number, y: number, height: number, t: number, hanging: boolean) {
  for (let k = -2; k <= 2; k++) {
    const h = height * (.5 + .5 * hash(x, k));
    for (let j = 0; j < h; j++) {
      const u = j / h, a = u * 5 + t * .85 + x;
      const px = x + u * (k * 5 + 5 * sin(a)), py = y + (hanging ? j : -j);
      b.line(px, py, px + 1, py, [21, 89, 84]);
      if (j % 4 === 0) {
        const w = 5 * cos(j + k) * (1 - u * .5);
        b.line(px, py, px + w, py - 3, blend(jade, dark, .25 + .48 * hash(k, j)));
        b.dot(px + w, py - 3, jade, .72);
      }
    }
  }
}
