import {
  arch,
  ridge,
  motes,
  skyline,
  gold,
  rose,
  violet,
  jade,
  type Brush,
  type PerformanceScene,
} from './epilogueStage.ts';
import { atmosphere, platform, fronds, livingShelf, projection } from './epilogueHabitat.ts';
import { hash } from './noise.ts';
import { ease } from './hazardLight.ts';
import { aqua, blend, cool, dark, field, mix, warm, white } from './pixelScene.ts';
import { water } from './legacyLandscapes.ts';
import { dish } from './contactSignals.ts';

const { sin, cos, PI, abs, round, exp } = Math;

function fern(b: Brush, x: number, y: number, h: number, lean: number, bright: number) {
  for (let i = 0; i < h; i++) {
    const f = i / h,
      u = x + lean * f * f;
    b.dot(u, y - i, blend(dark, jade, 0.22 + 0.48 * bright));
    if (i % 4) continue;
    for (const s of [-1, 1]) {
      const w = (h * 0.135 + 3) * sin(PI * f) ** 0.57;
      for (let j = 0; j < w; j++) {
        const a = u + j * s,
          v = y - i - j * 0.66 - 1.6 * sin((j / w) * PI);
        b.line(a, v, a, v + 2, blend(dark, [19, 134, 115], bright * 0.6));
        b.dot(a, v, blend(dark, j % 4 ? jade : gold, bright * (0.33 + 0.65 * f)));
      }
    }
  }
}
function fringe(b: Brush, y: number) {
  for (let i = 0; i < 80; i++) {
    const s = i % 2 ? 1 : -1,
      x = 200 + s * (75 + hash(i, 6) * 122);
    fern(
      b,
      x,
      y + hash(i, 2) * 16,
      (20 + 47 * hash(6, i)) * Math.min(1, abs(x - 200) / 156),
      18 * sin(i),
      hash(i, 5) * 0.8,
    );
  }
}
function moonlitLagoon(b: Brush) {
  b.space(11, [78, 57, 147]);
  b.glow(244, 91, 254, [22, 152, 196], 0.99);
  b.pebble(149, 47, 19, 1, true);
  for (let i = 0; i < 9; i++) {
    const y = 25 + hash(i, 6) * 51;
    b.glow(120 + 28 * i, y, 69, [77, 213, 197], 0.18, 7);
  }
  b.mountain(94, 57, 61, [[15, 43, 82], [39, 71, 136], cool]);
  b.mountain(109, 42, 44, [[6, 23, 49], [11, 68, 91], jade]);
  return water(b, 111, [6, 37, 61]);
}

export const wardens: PerformanceScene = (cast, _, medium = 'land') => (b) => {
  const family = cast(b);
  const sky = medium === 'air';
  const drift = medium === 'land' ? moonlitLagoon(b) : atmosphere(b, medium, 187);
  const colonies = [[241, 130, 26], [292, 125, 18], [264, 108, 16]];
  if (medium !== 'land') {
    for (const [x, y, r] of [...colonies].reverse()) livingShelf(b, sky, x, y, r);
    livingShelf(b, sky, 120, 151, 70);
    b.glow(232, 99, 146, jade, .35);
  }
  return (t) => {
    drift(t);
    for (let n = 0; n < 3; n++) {
      const [x, y, r] = colonies[n];
      const time = t - n * 1.15;
      const call = Math.max(0, cos((time - 1) * 1.72)) ** 6 * ease(time / 0.78);
      const col = n === 0 ? aqua : n === 1 ? rose : gold;
      b.glow(x, y, 54, col, 0.5 + call, 11);
      b.oval(x, y, r, 4, [8, 40, 61]);
      for (let i = 0; i < 24; i++) {
        const bend = (hash(i, 3) - 0.5) * r * 1.8;
        const h = (0.41 + hash(i, n) * 0.76) * r + call * 5;
        for (let j = 0; j < h; j++) {
          const f = j / h;
          const u = x + bend * (0.32 + 0.68 * f) + sin(f * 3 + t + i * 0.3) * 3 * f,
            v = y - j;
          b.dot(u, v, blend([14, 71, 87], col, f * 0.7));
          if (j >= h - 1) {
            b.oval(u, v, 2, 2, blend(col, white, call * 0.82));
            b.glow(u, v, 7, col, 0.1 + 0.45 * call);
          }
        }
      }
      if (medium === 'land') for (let i = 0; i < 16; i++) {
        const a = hash(i, n) * r * 2 - r;
        b.line(x + a, y + 3 + i, x + a + hash(n, i) * 9, y + 3 + i, col, (1 - i / 16) * (0.31 + call * 0.56));
      }
    }
    for (let i = 0; i < 3; i++) {
      const f = (t - 1.1 - i * 3.65) / 1.15;
      if (f > 0 && f < 1) b.glint(241 + 51 * f, 102 - 27 * sin(f * PI), gold, 1.2);
    }
    if (medium === 'land') {
      ridge(b, 151, 3, jade);
      for (let i = 0; i < 15; i++) fern(b, 47 + i * 3, 164, 37 + hash(i, 7) * 39, sin(i) * 12, 0.63);
    } else {
      for (const x of [55, 66, 75, 181, 304]) fronds(b, x, x > 300 ? 129 : 152, sky ? 31 : 48, t, sky);
    }
    family(t, 117, 146, 101, { light: cool });
    family(t + 0.48, 168, 149, 62, { light: aqua });
    motes(b, t, cool, 9);
  };
};

export const rewild: PerformanceScene = (cast, _, medium = 'land') => (b) => {
  const family = cast(b);
  const drift = medium === 'land' ? undefined : atmosphere(b, medium);
  const underwater = medium === 'water' || medium === 'ice';
  if (medium === 'land') {
    b.space(62, [37, 89, 113]);
    b.glow(205, 83, 283, [63, 211, 183], 1.27, 146);
    b.glow(243, 79, 158, gold, 1);
    b.sun(244, 76, 1);
    b.mountain(105, 60, 8, [[28, 90, 93], [74, 133, 107], gold]);
    skyline(b, 125, 2, jade);
  }
  arch(b, 202, 143, 122, 103, 17, [234, 186, 115]);
  for (let i = 0; i < 640; i++) {
    const a = hash(i, 6) * PI,
      r = 126 + hash(i, 8) * 14;
    const x = 202 + r * cos(a),
      y = 144 - (r - 19) * sin(a);
    const c = blend([7, 48, 58], jade, hash(7, i));
    b.oval(x, y, 3, 2, c);
    if (i % 8 === 0) {
      const h = 12 + hash(i, 1) * 37;
      for (let j = 0; j < h; j++) {
        const u = x + sin(j * 0.32 + i) * 2;
        b.dot(u, y + j, [18, 96, 79]);
        if (j % 4 === 0) b.line(u, y + j, u + sin(i + j) * 4, y + j + 2, c);
      }
    }
  }
  for (let i = 0; i < 120; i++) {
    const x = 56 + hash(i, 1) * 280;
    fern(b, x, 146, 17 + 41 * field(x / 15, i / 6), 15 * sin(i), hash(i, 4) * 0.69);
  }
  if (medium === 'air') platform(b, 200, 144, 148, .36);
  else {
    ridge(b, 144, 14, jade);
    fringe(b, 170);
  }
  return (t) => {
    drift?.(t);
    if (medium !== 'land') for (let i = 0; i < 13; i++)
      fronds(b, 58 + i * 23, 149, 23 + 16 * sin(i), t, !underwater);
    const pulse = 0.5 + 0.5 * cos(t * 2);
    b.glow(177, 111, 85, warm, 0.21 + 0.23 * pulse);
    family(t, 139, 145, 111);
    family(t + 1, 192, 149, 64, { target: [214, 111 + 4 * sin(t)] });
    for (let i = 0; i < 5; i++) {
      const f = ease(t / 5),
        cx = 304 - 79 * f + 19 * i + 6 * sin(1.33 * t + i),
        cy = 104 - 12 * i + 7 * cos(t + i);
      const size = i === 0 ? 1 : 0.64;
      if (underwater) {
        for (let j = -11; j <= 15; j++) {
          const u = j / 15;
          const y = cy + u * sin(5 * t + u * 4 + i) * 4;
          const r = size * (j > 9 ? (j - 9) * .86 : 5 * Math.sqrt(Math.max(0, 1 - u * u * 1.8)));
          b.line(cx + j, y - r, cx + j, y + r, blend(rose, gold, .5 + .4 * u));
          b.dot(cx + j, y - r, white, .8);
        }
        const eye = cy - 7 / 15 * sin(5 * t - 28 / 15 + i) * 4;
        b.dot(cx - 7, eye, dark);
        b.line(cx - 2, cy, cx + 3, cy + 3 * size, rose);
        continue;
      }
      for (const s of [-1, 1])
        for (let j = 0; j < 20; j++) {
          const u = j / 20;
          const x = cx + s * j * size,
            y = cy - u * size * (12 + 10 * sin(t * 6 + i)) + sin(u * PI) * 4;
          const w = sin(u * PI) * 5 * size;
          b.line(x, y - w, x, y + w, [140, 41, 71]);
          b.line(x, y - w, x, y + 0.5 * w, blend(rose, gold, u));
          b.dot(x, y - w, white);
          if (j % 5 === 0) b.dot(x, y, gold);
        }
      for (let j = 0; j < 12; j++) b.dot(cx + sin(t * 3 + j * 0.24), cy + j, j % 3 ? dark : gold);
      b.glow(cx, cy, 17, warm, 0.35 + 0.44 * pulse);
    }
    motes(b, t, gold, 4, 80);
  };
};

function observatoryPeaks(b: Brush) {
  b.space(2, [80, 52, 155]);
  b.glow(241, 97, 228, violet, 1.1);
  b.glow(156, 115, 157, [227, 74, 114], 0.7);
  b.mountain(124, 48, 27, [[40, 30, 72], [75, 57, 111], rose]);
  b.mountain(139, 53, 35, [dark, [48, 41, 81], violet]);
}

export const observers: PerformanceScene = (cast, _, medium = 'land') => (b) => {
  const family = cast(b);
  const planet = b.globe(26, -0.77, -0.32, 0.21, 0.1);
  const submerged = medium === 'water' || medium === 'ice';
  const drift = medium === 'land' ? observatoryPeaks(b) : atmosphere(b, medium, 72);
  if (medium === 'air') platform(b, 185, 150, 128);
  else ridge(b, 151, 8, violet);
  for (let i = 0; i < 38; i++) {
    const x = 244 + i,
      h = 24 + Math.min(i, 38 - i) * 1.25;
    b.line(x, 149, x, 149 - h, dark);
    b.line(x, 147, x, 149 - h, i % 7 ? cool : white, i % 7 ? 0.15 : 0.7);
  }
  for (let i = 0; i < 5; i++)
    b.line(237 + i * 3, 147 - i * 6, 289 - i * 3, 147 - i * 6, i % 2 ? gold : violet);
  return (t) => {
    drift?.(t);
    if (submerged) {
      for (const x of [49, 64, 305, 321]) fronds(b, x, 156, 46, t, false);
    } else for (let i = 0; i < 240; i++) {
      const r = 10 + hash(i, 1) * 217,
        a = hash(i, 7) * PI * 2 + t * 0.049;
      const x = 202 + sin(a) * r,
        y = 10 + cos(a) * r;
      if (y < 90)
        b.line(x, y, x + cos(a) * r * 0.031, y - sin(a) * r * 0.031, white, 0.1 + 0.63 * hash(i, 6));
    }
    const f = ease((t - 2) / 6),
      a = 2.57 - 0.29 * f;
    planet(175 + 13 * f, 53 - 9 * f, t * 3, false);
    b.glow(158 + 13 * f, 42 - 9 * f, 31, cool, 0.74);
    const tip = dish(b, 263, 102, 1.14, 2 * PI - a, 0.77);
    if (submerged) {
      projection(b, 175 + 13 * f, 53 - 9 * f, 27, t);
      for (let i = -1; i <= 1; i++)
        b.line(...tip, 175 + 13 * f + i * 20, 53 - 9 * f - i * 13, aqua, .27);
    }
    b.glint(...tip, gold, 1);
    // One young observer grows to take the elder's place.
    family(t, 108, 147, 98, { alpha: 1 - f, light: cool });
    family(t + 0.5, mix(165, 128, f), 148, round(mix(52, 101, f)), { light: cool });
    family(t + 1, 181, 148, 54, { alpha: ease((t - 7) / 2), light: cool });
    for (let i = 0; i < 7; i++) {
      const p = exp(-(((t - i * 1.7) / 0.68) ** 2));
      b.glow(200, 111, 290, rose, 0.35 * p, 50);
    }
  };
};
