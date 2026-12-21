import { hash, noise } from './noise.ts';
import { aqua, blend, clamp, dark, field, mix, warm, white, type PixelScene, type Point } from './pixelScene.ts';

type Brush = Parameters<PixelScene>[0];
const { sin, cos, abs, exp, max, min, round, PI, sqrt } = Math;
const coral = [255, 131, 109], gold = [255, 218, 136], jade = [34, 178, 155];
const lake = 129, sunX = 217;

// One illuminated keel and two curved membranes. The ribs follow the camber of each sail.
export function sail(b: Brush, x: number, y: number, r: number, roll: number, camber = 1) {
  for (const side of [-1, 1]) {
    const point = (u: number, v: number): Point => {
      const curve = sin(PI * u);
      const h = (0.26 + side * roll) * curve * (0.14 + v);
      return [x + r * (u - 0.46 - 0.16 * v * curve), y + r * (0.26 * (0.48 - u) + h * side * camber)];
    };
    for (let j = 0; j <= 2 * r; j++) {
      const u = j / (2 * r);
      const col = side < 0 ? blend([14, 64, 119], aqua, u) : blend([100, 46, 106], gold, u);
      b.line(...point(u, 0), ...point(u, 1), col, 0.84);
      b.line(...point(u, 0), ...point(u, 0.43), dark, 0.37);
      b.dot(...point(u, 0), gold);
      b.dot(...point(u, 1), side < 0 ? aqua : gold);
    }
    for (const f of [0.24, 0.45, 0.65, 0.82])
      b.line(...point(f - 0.14, 0), ...point(f, 1), white, 0.68);
  }
  b.line(x - r * 0.46, y + r * 0.125, x + r * 0.54, y - r * 0.135, white);
  b.oval(x, y, r * 0.12, r * 0.055, dark);
  b.glint(x, y, gold, r / 21);
}

export const gardenLandscape = (orbital: boolean): PixelScene => (b) => {
  const { space, glow, mountain, dot, line, data, glint } = b;
  space(18, [105, 78, 159]);
  glow(sunX, 96, 263, coral, 1.05, 105);
  glow(sunX, 87, 104, warm, 0.92);
  for (let y = 16; y < 112; y++) {
    for (let x = 0; x < 400; x++) {
      const d = ((x - sunX) ** 2 + (y - 86) ** 2) / 31 ** 2;
      if (d < 1) dot(x, y, blend(white, gold, clamp(0.55 * d + (y - 75) / 39)));
      const cloud = field(x / 60 + 12, y / 6 + sin(x / 46) * 0.38);
      if (cloud > 0.52)
        dot(x, y, d < 1 ? coral : [255, 174, 147], clamp((cloud - 0.52) * 3.2) * (y / 138));
    }
  }
  mountain(98, 62, 6, [[105, 70, 114], [181, 99, 132], gold]);
  glow(sunX, 100, 135, coral, 0.94, 39);
  mountain(111, 42, 4, [[44, 44, 87], [98, 68, 115], coral]);
  glow(sunX, 113, 174, coral, 0.82, 24);

  const flowers: { x: number; y: number; phase: number; size: number }[] = [];
  function tree(x: number, y: number, h: number, seed: number, back: boolean) {
    const side = x < sunX ? 1 : -1;
    const trunk = back ? [31, 44, 75] : [11, 16, 43];
    const bark = back ? [77, 72, 109] : [55, 55, 85];
    const spine = (f: number): Point => [
      x + side * h * (0.21 * f + 0.068 * sin(f * 7 + seed)), y - h * f,
    ];
    // Tapered, twisting trunks, with roots fanning out into the shallows.
    for (let i = 0; i <= h * 2; i++) {
      const f = i / (h * 2), [u, v] = spine(f);
      const r = h * (0.018 + 0.043 * (1 - f) + 0.08 * exp(-i / 5));
      line(u - r, v, u + r, v, trunk);
      line(u + side * r * 0.45, v, u + side * r, v, bark);
      dot(u + side * r, v, coral, back ? 0.09 : 0.39);
      dot(u + r * sin(f * 11), v, jade, back ? 0.08 : 0.29);
    }
    const crown = (u: number, v: number, r: number, n: number) => {
      // Ragged layers of small overlapping leaf clusters, with a warm sun-facing edge.
      for (let dx = -round(r); dx <= r; dx++) {
        const half = sqrt(max(0, 1 - (dx / r) ** 2));
        const top = round(-0.49 * r * half + (noise(dx / 4, n) - 0.5) * r * 0.31);
        const low = round(0.12 * r * half + hash(dx, n) * r * 0.13);
        for (let dy = top; dy <= low; dy++) {
          const detail = noise(dx / 3.1 + n, dy / 2.4) + 0.17 * hash(dx, dy);
          const light = clamp(detail + 0.34 * side * dx / r - 0.86 * (dy - top) / (low - top + 1));
          const color = back ? blend([19, 51, 72], [49, 121, 119], light)
            : blend([6, 32, 54], jade, light * light);
          dot(u + dx, v + dy, color);
          if (dy === top) dot(u + dx, v + dy, side * dx > r * 0.26 ? gold : aqua, light * (back ? 0.2 : 0.7));
        }
        if (hash(dx, n + 4) < 0.12) {
          const length = r * (0.2 + 0.65 * hash(n, dx));
          line(u + dx, v + low, u + dx, v + low + length, jade, back ? 0.12 : 0.52);
          dot(u + dx, v + low + length, aqua, back ? 0.22 : 0.8);
        }
      }
      if (back) return;
      for (let i = 0; i < 4; i++) {
        const dx = (hash(n, i) - 0.5) * r * 1.7;
        flowers.push({ x: u + dx, y: v - r * hash(i, n) * 0.29, phase: hash(n + i, 5) * 4, size: r / 19 });
      }
    };
    for (let j = 0; j < 7; j++) {
      const f = 0.28 + j * 0.105, [ax, ay] = spine(f);
      const dx = (j % 2 ? -1 : 1) * h * (0.52 - f * 0.31) * (0.8 + hash(j, seed) * 0.48);
      const dy = h * (0.19 + 0.13 * hash(seed, j));
      const [u, v] = j === 6 ? spine(1) : [ax + dx, ay - dy];
      for (let i = 0; i <= h; i++) {
        const k = i / h, px = mix(ax, u, k), py = mix(ay, v, k) + h * 0.056 * sin(PI * k);
        line(px, py, px, py + h * 0.04 * (1 - k), trunk);
        dot(px, py, bark);
      }
      crown(u, v, h * (j === 6 ? 0.36 : 0.17 + hash(14, j) * 0.13), seed * 8 + j);
    }
  }
  for (let i = 0; i < 52; i++) {
    const x = hash(i, 3) * 400;
    tree(x, lake - 3, round(7 + min(1, abs(x - sunX) / 106) * 39 * hash(i, 9)), i, true);
  }
  glow(sunX, 121, 168, warm, 0.69, 16);
  mountain(125, 10, 4, [dark, [22, 76, 80], jade]);
  for (const [x, h] of [[43, 48], [355, 59], [124, 34], [268, 28], [76, 68], [323, 56]])
    tree(x, lake - 1, h, x, false);

  const ripples = Array.from({ length: 180 - lake }, (_, j) => {
    const strips = Array.from({ length: 400 }, (_, x) => hash(x >> 3, j));
    return { strips, depth: j + 1, fade: 0.6 - j * 0.008 };
  });
  return t => {
    // The orbital gardens pass high over the gap between the crowns.
    if (orbital) for (let i = -1; i <= 1; i++) {
      const phase = t * 0.12 + i * 0.09 - 0.68;
      sail(b, 194 + 34 * i + 33 * sin(phase), 33 - i * 6 + 6 * cos(phase), i ? 20 : 37,
        0.09 * sin(t * 0.44 + i));
    }
    const dusk = 0.5 + 0.5 * sin(t * 0.43 - 1.2);
    for (const { x, y, phase, size } of flowers) {
      const bloom = clamp(1.6 * dusk - phase * 0.25);
      const r = (0.22 + 0.53 * bloom + 0.11 * sin(t * 1.5 + phase)) * size;
      glint(x, y, phase < 1.5 ? gold : aqua, r);
      if (r > 0.6) glow(x, y, r * 15, jade, r * 0.36);
    }
    for (let i = 0; i < (orbital ? 38 : 10); i++) {
      const x = 45 + hash(i, 6) * 310 + 4 * sin(i + t * 0.51);
      const y = 84 + hash(i, 17) * 41 + 4 * cos(i + t * 0.77);
      glint(x, y, warm, 0.49 + 0.32 * sin(t * 1.3 + i));
    }
    // Compress the horizon and break the reflected trees into horizontal wavelets.
    for (const { depth, strips, fade } of ripples) {
      const wave = sin(depth * 2.7 + 1.62 * t);
      for (let x = 0; x < 400; x++) {
        const grain = strips[x];
        const offset = wave + sin(x * 0.09 + depth + t) + grain - 0.5;
        const u = min(399, max(0, x + round(offset * (0.8 + depth * 0.11))));
        const v = lake - max(1, round(depth * 1.42 + offset * 1.3));
        const src = 4 * (v * 400 + u), dst = 4 * ((lake + depth - 1) * 400 + x);
        const ray = max(0, 1 - abs(x - sunX + offset * 11) / (12 + depth * 0.62));
        const light = ray * (0.22 + 0.71 * grain ** 3);
        for (let k = 0; k < 3; k++) data[dst + k] = dark[k] + data[src + k] * fade + gold[k] * light;
        if (grain > 0.93) dot(x, lake + depth - 1, aqua, 0.09 + 0.07 * wave);
      }
    }
  };
};

export const garden = gardenLandscape(true);
