import { ease } from './hazardLight.ts';
import { hash, noise } from './noise.ts';
import { aqua, blend, clamp, cool, dark, field, mix, warm, white, type Color, type PixelScene, type Point } from './pixelScene.ts';

type Brush = Parameters<PixelScene>[0];
const { abs, sin, cos, sqrt, floor, round, PI } = Math;
const jade = [61, 220, 159], rose = [255, 112, 149], dusk = [104, 57, 123];

// Each ripple samples the finished landscape, including the moving lights.
export function water({ data }: Brush, level: number, tint: Color) {
  const phase = Array.from({ length: 180 - level }, (_, j) =>
    Array.from({ length: 100 }, (_, i) => noise(i / 10, j * 2) * 13 + j * 2));
  return (t: number) => {
    for (let j = 0; j < phase.length; j++) {
      for (let k = 0; k < 100; k++) {
        const wave = sin(phase[j][k] + t * 1.65);
        const dx = round((1 + j * 0.21) * wave);
        const y = level - 1 - round(j * (1.16 + 0.19 * wave));
        for (let x = k * 4; x < k * 4 + 4; x++) {
          const i = (y * 400 + Math.max(0, Math.min(399, x + dx))) * 4;
          const dest = ((level + j) * 400 + x) * 4;
          for (let c = 0; c < 3; c++) data[dest + c] = mix(tint[c], data[i + c], 0.46 + wave * 0.17);
        }
      }
    }
  };
}

function grove(b: Brush, x: number, y: number, r: number, seed: number) {
  const { dot, line, oval } = b;
  oval(x, y, r, r * 0.17, [8, 24, 40]);
  for (let i = -r; i <= r; i++) {
    const span = sqrt(1 - (i / r) ** 2);
    const h = r * span * (0.12 + 0.18 * noise(i / 5, seed));
    const u = x + i, v = y - h;
    line(u, v, u, y + h * 0.37, blend([5, 23, 38], [21, 86, 87], noise(i / 6, seed)));
    line(u, v - 1, u, v + 3, blend(jade, [202, 241, 105], hash(seed, i)));
    if (hash(i, seed) < 0.28) line(u, v + 3, u - 1, y + span * r * 0.15, jade, 0.33);
    if (i % 3 === 0) dot(u, y + span * r * 0.16, aqua, 0.64);
  }
  for (let n = 0; n < 21; n++) {
    const u = x + (hash(seed, n) - 0.5) * 1.72 * r;
    const h = r * (0.23 + hash(n, seed + 2) * 0.54) * (1 - 0.55 * abs(u - x) / r);
    const v = y - h, lean = (u - x) * 0.21;
    line(u - lean, y - 5, u, v, [8, 60, 59]);
    for (let j = 0; j < 42; j++) {
      const dx = (hash(n, j) - 0.5) * r * 0.36;
      const dy = (hash(j, n) - 0.5) * r * 0.2 + abs(dx) * 0.42;
      const light = clamp(0.52 - dy / r * 4 + dx / r);
      const leaf = blend([7, 67, 71], n % 3 ? jade : [175, 226, 85], light);
      line(u + dx, v + dy, u + dx + 2, v + dy, leaf);
      if (j % 9 === 0) dot(u + dx, v + dy - 1, [216, 248, 145], light);
    }
  }
  for (let i = 0; i < r * 2; i++) {
    const dx = (hash(i, seed) - 0.5) * 1.86;
    const u = x + dx * r, v = y + (hash(seed, i) - 0.71) * r * 0.29 * sqrt(1 - dx * dx);
    oval(u, v, 3.5, 1.6, [10, 59, 57]);
    line(u - 3, v - 1, u + 2, v - 1, i % 4 ? jade : aqua, 0.6);
    if (i % 7 === 0) dot(u, v - 2, rose);
  }
}

function bloom(b: Brush, x: number, y: number, size: number, t: number) {
  const { line, dot, glow, glint } = b;
  const open = ease(t / 3.2);
  const cx = x + 1.6 * sin(t * 0.72), cy = y - size * (0.4 + open * 0.32);
  line(x, y, cx, cy, jade);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, tilt = sin(a) * open;
    const length = size * (0.86 + cos(a) * 0.18);
    for (let j = 0; j <= 32; j++) {
      const u = j / 32;
      const dx = length * tilt * u ** 1.5;
      const dy = length * (u * (1 - 0.68 * abs(tilt)) - 0.25 * open * u * cos(a));
      const w = size * 0.18 * sin(PI * u);
      const petal = blend([155, 32, 99], i % 2 ? rose : [255, 186, 139], 0.18 + u * 0.8);
      line(cx + dx - w, cy - dy, cx + dx + w, cy - dy, petal);
      dot(cx + dx + w, cy - dy, white, u * 0.91);
    }
  }
  glow(cx, cy - 3, 26, rose, 0.63 * open);
  glint(cx, cy - 3, warm, 0.35 + open * 1.1);
}

export const lagoon: PixelScene = b => {
  const { dot, glow, glint, space, mountain, line, sun } = b;
  space(64, [42, 114, 137]);
  for (let y = 0; y < 122; y++) {
    for (let x = 0; x < 400; x++) {
      const cloud = field(x / 68, y / 12);
      dot(x, y, blend([26, 113, 140], [249, 191, 131], ease(y / 123)), clamp(y / 95 + cloud * 0.23));
      if (cloud > 0.58) dot(x, y, white, 0.2 + (cloud - 0.58) * 1.5);
    }
  }
  glow(259, 64, 125, warm, 0.8);
  sun(259, 63, 1.17);
  mountain(87, 58, 61, [[69, 119, 134], [128, 170, 161], [254, 211, 157]]);
  glow(230, 94, 144, [251, 191, 143], 0.75, 38);
  mountain(102, 47, 19, [[19, 79, 91], [60, 129, 128], [180, 214, 169]]);
  glow(235, 103, 226, [129, 223, 208], 0.85, 30);
  const reflect = water(b, 107, [8, 45, 70]);
  const gardens = [[287, 115, 32, 0], [101, 125, 38, 5], [196, 143, 52, 2.5]];
  return t => {
    for (let i = 0; i < 7; i++) {
      const x = 295 - t * 6 + i * 7, y = 71 - i * 2 + sin(t + i);
      const wing = cos(t * 4 + i * 2) * 2;
      for (const d of [-1, 1]) line(x, y, x + d * 2, y - wing, dark, 0.7);
    }
    reflect(t);
    for (const [x, y, r, delay] of gardens) {
      const cy = y + round(sin(t * 1.3 + x));
      const pulse = ease((t - delay) / 2.5);
      glow(x, cy + 6, r * 1.8, aqua, pulse, 16);
      for (let i = 0; i < 22; i++) {
        const u = x + (hash(i, x) - 0.55) * r * 2 + 5 * sin(i + t);
        line(u, cy + 7 + i % 12, u + 8, cy + 7 + i % 12, i % 3 ? jade : rose, 0.32 * pulse);
      }
      grove(b, x, cy, r, x);
      bloom(b, x, cy - 0.44 * r, r * 0.57, t - delay);
      for (let i = 0; i < 19; i++) {
        const u = x + r * (hash(x, i) - 0.5) * 1.7 + 4 * sin(t + i);
        const v = cy - 15 - (hash(i, x) * 44 + t * 3) % 44;
        if (pulse > 0.3) glint(u, v, warm, pulse * (0.42 + 0.25 * sin(t * 2 + i)));
      }
    }
  };
};

export const memoryDawn: PixelScene = b => {
  const { space, mountain, glow, sun, glint, dot, line, box } = b;
  space(89, [77, 41, 143]);
  glow(255, 117, 244, [241, 80, 107], 0.96, 129);
  mountain(122, 34, 30, [[45, 37, 83], dusk, rose]);
  const lamps: Point[] = [];
  for (let i = 0; i < 114; i++) {
    const x = 25 + i * 3, h = floor((4 + hash(i, 41) * 23) * (0.25 + 0.75 * sin(i * 0.1) ** 2));
    box(x, 134 - h, 4, h, dark);
    line(x, 133 - h, x + 3, 133 - h, dusk);
    for (let j = 0; j < h - 2; j += 3) {
      if (hash(i, j) < 0.52) lamps.push([x + 2, 132 - j]);
    }
  }
  const reflect = water(b, 136, [7, 12, 35]);
  const paths: { points: Point[]; depth: number; seed: number }[] = [];
  // Fork gently towards the light. Each memory travels along the branch that carries it.
  function branch(x: number, y: number, angle: number, length: number, depth: number, seed: number) {
    const points: Point[] = [];
    for (let j = 0; j < 20; j++) {
      const bend = angle + sin(seed * 3 + j * 0.21) * 0.32;
      x += cos(bend) * length / 20;
      y += sin(bend) * length / 20;
      points.push([x, y]);
      const w = 3.7 * 0.61 ** depth * (1 - 0.32 * j / 20);
      line(x - w, y, x + w, y, [30, 30, 78]);
      dot(x + w, y, cool, 0.6);
    }
    paths.push({ points, depth, seed });
    if (depth === 5) return;
    for (const sign of [-1, 1]) {
      const a = angle + sign * (0.36 + hash(seed, sign) * 0.64);
      branch(x, y, mix(a, -PI / 2, 0.13), length * (0.55 + hash(seed, depth) * 0.22), depth + 1, 2 * seed + Number(sign > 0));
    }
  }
  for (let i = -3; i <= 3; i++) {
    const slope = i * 0.33;
    branch(177 + i * 1.2, 98, -PI / 2 + slope, 28 + abs(i) * 3, 0, i + 10);
  }
  const gold = [255, 205, 132];
  return t => {
    const sunrise = ease((t - 5) / 7);
    glow(271, 116, 144, [255, 131, 70], sunrise, 82);
    sun(271, 123 - 30 * sunrise, 1.08, sunrise);
    for (const [x, y] of lamps) dot(x, y, x < 192 ? cool : warm, 0.3 + ease(t - abs(x - 192) / 32) * 0.7);
    for (const sign of [-1, 1]) {
      const col = sign > 0 ? gold : aqua;
      for (let j = 0; j < 128; j++) {
        const u = j / 128, x = 177 + sign * (1 - u) * 103;
        const y = 131 - 4 * sin(PI * u) * sin(9 * u + sign * 2);
        dot(x, y, col, 0.68);
        if (abs(t / 3 - u) < 0.009) glint(x, y, col, 1.2);
      }
      for (let j = 0; j < 36; j++) {
        const u = j / 35, x = 177 + sign * (6 + 17 * (1 - u) ** 5) * cos(u * 4.7) + 3 * sin(u * 3.1);
        const y = 132 - j;
        line(x - 4, y, x + 4, y, [20, 25, 55]);
        line(x - 2, y, x + 1, y, col, 0.38 + 0.42 * ease(t - 3));
        dot(x + 3, y, white);
      }
    }
    const front = (t - 2.8) * 1.1;
    for (const { points, seed, depth } of paths) {
      const col = seed % 3 === 0 ? gold : seed % 2 ? aqua : cool;
      for (let j = 1; j < points.length; j++) {
        const age = front - depth - j / 20;
        const a = ease(age * 5);
        const [x, y] = points[j];
        line(...points[j - 1], x, y, col, 0.18 + a * 0.74);
        if (age > 0 && age < 0.06) glint(x, y, col, 0.87);
      }
      if (depth !== 5) continue;
      const [x, y] = points[19];
      const f = ease(front - 5.2 + hash(seed, 8));
      const size = 0.23 + 0.3 * f + 0.16 * sin(seed + 1.6 * t);
      for (let i = 0; i < 14; i++) {
        const dx = (hash(seed, i) - 0.5) * 15, dy = hash(i, seed) * 7 - 5;
        dot(x + dx, y + dy, col, (0.25 + f * 0.65) * hash(i, 52));
      }
      if (seed % 3 === 0) line(x, y, x, y + 16 * f, col, 0.42);
      glint(x, y, col, size);
    }
    const birth = ease((t - 7) / 2);
    const tip: Point = [177 + 38 * birth, 100 - 8 * sin(PI * birth)];
    for (let j = 0; j < 38 * birth; j++) dot(177 + j, 100 - 8 * sin(PI * j / 38), gold);
    glow(...tip, 26, gold, 0.75 * birth);
    glint(...tip, gold, 0.3 + 1.8 * birth);
    reflect(t);
  };
};
