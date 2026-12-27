import type { Brush } from './epilogueStage';
import { blend, clamp, field } from './pixelScene';
import { hash } from './noise';
const { sin, round, abs } = Math;
const foam = [174, 255, 249],
  blue = [61, 194, 225];
export function ocean(b: Brush, t: number, level: number, x: number, y: number, front: boolean) {
  const wave = (u: number) =>
    round(level + 2 * sin(0.09 * u + 3 * t) + sin(0.23 * u - t * 4) + 1.4 * sin(0.04 * u + 4 * t));
  const fade = clamp((200 - level) / 30);
  if (!front) {
    for (let v = Math.max(0, Math.floor(level) - 5); v < 180; v++) {
      const h = v - level;
      const color = blend([28, 157, 184], [5, 18, 62], clamp(h / 190));
      b.box(0, v, 400, 1, color);
      for (let k = 0; k < 14; k++) {
        const u = k * 39 - h * 0.47 + 5 * sin(t + k);
        b.line(u, v, u + 7 + (k % 5), v, foam, 0.09 * clamp(1 - h / 175));
      }
    }
    for (let i = 0; i < 120; i++) {
      const u = hash(i, 8) * 400 + 7 * sin(t + i),
        v = level + hash(i, 9) * 35;
      b.line(u, v, u + 4 + (i % 16), v, foam, 0.23);
    }
    for (let i = 0; i < 400; i++) {
      const v = wave(i);
      b.line(i, v - 1, i, level + 6, blue, 0.96);
      b.dot(i, v, foam);
      b.dot(i, v + 2, foam, 0.6);
      const h = round(137 + level * 1.5 + 55 * sin(i * 0.008) - 20 * field(i / 14, 7));
      if (h < 180) {
        b.line(i, h, i, 180, [9, 38, 78]);
        b.dot(i, h, blue, 0.4);
      }
    }
    for (const s of [-1, 1])
      for (let n = 0; n < 9; n++) {
        const base = 205 + s * (135 + n * 7),
          height = 34 + hash(n, s) * 63;
        for (let i = 0; i < height; i++) {
          const u = base + sin(t * 0.7 + i * 0.07 + n) * i * 0.12,
            v = 228 + level * 1.6 - i;
          b.oval(u, v, 2, 1, [15, 85, 109]);
          if (i % 11 === 0) b.line(u, v, u + 6 * s, v - 7, [46, 158, 181]);
          if (i >= height - 1) b.glint(u, v, foam, 0.45);
        }
      }
  } else {
    for (let i = 0; i < 36; i++) {
      const u = hash(i, 15) * 400 + 5 * sin(i + t * 2),
        v = 200 - ((hash(i, 23) * 218 + t * (12 + (i % 9))) % 218);
      if (v < level + 7) continue;
      const r = 1 + (i % 3);
      b.oval(u, v, r, r, foam, 0.45);
      b.oval(u, v, r - 1, Math.max(1, r - 1), [13, 90, 145], 0.7);
      b.dot(u, v - r, foam);
    }
    const impact = clamp(1 - abs(level - y) / 77);
    for (let i = 0; i < 400; i++) {
      const v = wave(i),
        d = abs(i - x);
      if (d < 97) b.line(i, v, i, v + 3, foam, 0.32 * impact);
      if (i % 7 === 0) b.line(i, v - 1, i + 5, v - 1, foam, 0.8 * fade * (d < 75 ? 0.3 : 1));
    }
    for (let i = 0; i < 65; i++) {
      const f = clamp((t - 4.44 - hash(i, 4) * 1.1) / 1.32);
      if (!f || f === 1) continue;
      const u = x + (i % 2 ? 1 : -1) * (26 + hash(i, 1) * 74 * f),
        v = level - 4 * f * (1 - f) * (14 + hash(i, 5) * 48);
      b.line(u, v, u + 1, v + 2, foam, fade);
      if (i % 8 === 0) b.glow(u, v, 5, foam, 0.65);
    }
  }
}
export function glacier(b: Brush, t: number, lift: number, x: number) {
  const floor = round(147 + lift * 102);
  for (let i = 0; i < 400; i++) {
    const v = round(49 + 14 * sin(i * 0.023 + t * 0.5) + 9 * sin(i * 0.068));
    for (let j = 0; j < v; j++) b.dot(i, v - j, [80, 255, 222], (0.25 + 0.26 * hash(i, 6)) * (1 - j / v) * (1 - lift));
    const h = round(floor - 4 - ((86 * abs(i - 190)) / 210) * field(i / 28, 4));
    b.line(i, h, i, floor, [49, 70, 126]);
    b.line(i, h, i, h + (floor - h) * 0.24, [163, 205, 252]);
  }
  b.box(0, floor, 400, 65, [53, 95, 156]);
  b.box(0, floor, 400, 4, [184, 230, 252]);
  for (let i = 0; i < 100; i++) {
    const u = hash(i, 2) * 400,
      v = floor + 5 + hash(i, 7) * 32;
    b.line(u, v, u + hash(i, 3) * 35, v, blue, 0.5);
    const f = (t * 0.29 + hash(i, 8)) % 1;
    b.dot(u + sin(t + i) * 4, f * 180, foam, (1 - lift) * 0.7);
  }
  b.oval(x, floor + 1, 51, 4, [19, 36, 81], 0.7 * (1 - lift));
  for (let i = 0; i < 30; i++) {
    const f = (hash(i, 4) + t * 0.65) % 1;
    b.line(
      x + (i % 2 ? 1 : -1) * (38 + i),
      floor - 85 * f,
      x + (i % 2 ? 1 : -1) * (38 + i),
      floor - 85 * f + 5,
      foam,
      clamp((t - 3) / 2) * sin(f * 3.14) * (1 - lift),
    );
  }
}

export function landScene(b: Brush, t: number, lift: number, x: number, region: number, seed: number) {
  const ground = round(147 + lift * 130);
  const green = region === 1 || region === 2;
  for (let k = 0; k < 2; k++)
    for (let u = 0; u < 400; u++) {
      const h = ground - 5 - (k ? 0 : 14) - (18 + abs(u - 184) * 0.52) * field(u / (region === 3 ? 17 : 45), seed + k);
      b.line(u, h, u, ground, k ? [54, 35, 73] : [101, 63, 109]);
      b.line(u, h, u, h + 2, [245, 146, 101], 0.5);
    }
  b.box(0, ground, 400, 40, [47, 29, 60]);
  for (let i = 0; i < 400; i++) {
    const h = field(i / 11, seed) * 12;
    b.line(i, ground, i, ground + h, [125, 58, 68]);
    b.line(i, ground, i, ground + h * 0.34, green ? [113, 193, 142] : [242, 147, 94]);
  }
  for (let s of [-1, 1])
    for (let n = 0; n < 11; n++) {
      const u = 200 + s * (126 + hash(n, s) * 72),
        h = 10 + hash(n, seed) * 38;
      if (green) {
        const a = u + 4 * sin(t + n);
        b.line(u, ground, a, ground - h, [105, 198, 150]);
        for (let j = 0; j < 4; j++) b.oval(a + (j % 2 ? 4 : -4), ground - h + j * 4, 4, 2, [47, 116, 111]);
        b.oval(a, ground - h, region === 2 ? 10 : 4, 3, [247, 132, 110]);
        b.dot(a, ground - h - 2, [255, 246, 150]);
      } else
        for (let j = 0; j < h; j++) {
          const w = (h - j) * 0.28;
          b.line(u - w, ground - j, u + w, ground - j, [70, 39, 68]);
          b.line(u + w * 0.6, ground - j, u + w, ground - j, [194, 86, 71]);
        }
    }
  b.oval(x, ground + 1, 48, 3, [22, 14, 41], 0.8 * (1 - lift));
  for (let i = 0; i < 48; i++) {
    const f = (t * 0.37 + hash(i, 8)) % 1;
    b.dot(
      x + sin(i * 4.1) * (36 + f * 62),
      ground - f * 103,
      [255, 208, 109],
      sin(f * 3.14) * clamp((t - 2) * 0.5) * (1 - lift),
    );
  }
}
export function fissure(b: Brush, t: number, level: number, x: number) {
  const width = 42 + 95 * clamp((t - 1.6) / 2);
  for (let i = 0; i < 400; i++) {
    const d = abs(i - x) - width + 8 * sin(i * 0.21);
    if (d < 0) continue;
    const low = level + 12 + 20 * field(i / 17, 4) + 7 * sin(i * 0.29);
    const top = level - 10 - 12 * field(i / 11, 1);
    b.line(i, top, i, low, [40, 90, 166]);
    b.line(i, top, i, top + 9, [190, 248, 255]);
    b.line(i, top + 9, i, low - 4, d < 8 ? [133, 225, 249] : [81, 147, 201], 0.76);
    b.dot(i, low, [117, 224, 255]);
  }
}
export function planet(b: Brush, globe: ReturnType<Brush['globe']>, kind: string, x: number, y: number, t: number) {
  globe(x, y, t, false);
  if (kind === 'rocky') return;
  for (let v = Math.max(0, Math.floor(y - 151)); v < 180; v++)
    for (let u = 0; u <= x + 151; u++) {
      const r = Math.hypot(u - x, v - y);
      if (r > 151) continue;
      const h = v - 0.0027 * (u - x) ** 2;
      const band = sin(h * 0.38 + sin(u * 0.039 + t) + sin(h * 0.81) * 0.4);
      const col =
        kind === 'giant'
          ? blend([120, 56, 120], [255, 182, 117], 0.5 + 0.45 * band)
          : blend([47, 94, 165], [173, 234, 255], 0.52 + 0.3 * band);
      b.dot(u, v, col, kind === 'giant' ? 0.91 : 0.64);
      if (r > 148) b.dot(u, v, [180, 247, 255], (r - 148) * 0.28);
    }
}
