import { atmosphere, livingShelf, projection } from './epilogueHabitat.ts';
import type { Medium } from '../game/settlements.ts';
import { hash, noise } from './noise.ts';
import { ease } from './hazardLight.ts';
import { water } from './legacyLandscapes.ts';
import { aqua, blend, cool, dark, field, warm, white, type Color, type PixelScene } from './pixelScene.ts';

type Brush = Parameters<PixelScene>[0];
const { sin, cos, exp, PI, abs } = Math;
const ice = [132, 200, 247], blue = [54, 100, 177], violet = [102, 66, 135], jade = [53, 206, 154];

function peaks(b: Brush, tint: Color, seed: number, frost = false) {
  b.glow(199, 101, 236, tint, .9, 97);
  b.mountain(92, 82, seed, [blend(dark, tint, .37), blend(tint, ice, .38), frost ? white : warm]);
  b.glow(197, 107, 233, tint, .82, 38);
  b.mountain(117, 56, seed + 3, [[13, 30, 66], blend(blue, tint, .41), frost ? ice : aqua]);
  b.glow(194, 129, 184, blue, .57, 22);
}

export const awakening = (medium: Medium): PixelScene => b => {
  const drift = medium === 'land' ? undefined : atmosphere(b, medium);
  if (!drift) {
    b.space(54, blue);
    b.pebble(264, 48, 19, -1, true);
    peaks(b, [103, 116, 187], 41, true);
  }
  const lamps: { x: number; y: number; r: number }[] = [];
  for (let j = 0; j < 5; j++) {
    if (medium === 'air') {
      const x = 52 + 68 * j, y = 124 - 24 * Math.abs(j - 2);
      livingShelf(b, true, x, y, 34);
      for (let i = -4; i <= 4; i++) lamps.push({ x: x + i * 6, y: y - 2, r: 2 });
      continue;
    }
    for (let x = 0; x < 400; x++) {
      const y = 116 + 12 * j + 15 * sin(x * .018 + j * 2) + 10 * noise(x / 39, j);
      const snow = blend(ice, blue, j / 5);
      b.line(x, y, x, 180, blend(dark, blue, .43 - .08 * j));
      b.line(x, y, x, y + 3 + 2 * cos(x * .13), snow, .53);
      b.dot(x, y, snow);
      if (hash(x, j) > .88) lamps.push({ x, y: y + 4, r: 1 + j * .35 });
    }
  }
  return t => {
    drift?.(t);
    const dawn = ease(t / 7);
    b.glow(151, 87, 148, warm, dawn * .9, 78);
    b.glow(151, 87, 55, white, dawn * .6, 9);
    for (const { x, y, r } of lamps) {
      const delay = 1.8 + abs(x - 189) * .043 + .05 * (y - 115);
      const power = ease((t - delay) / 1.7) * (.79 + .18 * sin(t * 3 - delay));
      b.oval(x, y, r * 1.6, r, dark);
      b.line(x - r, y, x + r, y, warm, power);
      b.glow(x, y, 7 * r, warm, power * .7);
    }
    b.glint(187, 123, warm, 1.4 + .44 * cos(t * 3));
    for (let i = 0; i < 105; i++)
      b.dot((hash(i, 7) * 400 + t * 5) % 400, (hash(i, 8) * 180 + t * (4 + i % 4)) % 180, white, .53 - dawn * .34);
  };
};

// The moving world crosses the mark left by the observers before it arrives.
function nightSky(b: Brush) {
  b.space(42, [117, 52, 141]);
  b.sun(100, 53, .69);
  b.glow(211, 117, 213, violet, .9, 67);
  b.mountain(126, 48, 93, [[26, 22, 61], violet, cool]);
  return water(b, 132, [7, 20, 49]);
}

export const prediction = (medium: Medium): PixelScene => b => {
  const reflect = medium === 'land' ? nightSky(b) : atmosphere(b, medium);
  const planet = b.globe(27, -.81, -.41, -.43, .23);
  const path = (u: number) => 83 - sin(u * PI) * 36 + u * 15;
  return t => {
    const mark = .68, target = 74 + mark * 252, v = path(mark);
    const trace = ease(t / 3), meet = ease((t - 7) / 1.8);
    for (let j = 0; j < 252 * trace; j++) {
      const y = path(j / 252);
      if (j % 6 < 3) b.dot(74 + j, y, cool, .76);
      if (j % 36 === 0) b.glint(74 + j, y, aqua, .56);
    }
    const u = .14 + t * .065;
    planet(74 + 252 * u, path(u), t * 2, false);
    if (medium === 'water' || medium === 'ice') projection(b, 74 + 252 * u, path(u), 27, t);
    for (let j = 0; j < 210; j++) {
      const a = j * .03;
      if (j % 13 < 9) b.dot(target + 32 * cos(a), v + 32 * sin(a), meet ? warm : cool, trace);
    }
    b.glow(target, v, 74, warm, .72 * exp(-((u - mark) ** 2) * 155));
    if (trace) b.glint(target, v + 32, warm, trace * (1 + meet * .56));
    reflect(t);
  };
};

export const stormMemory: PixelScene = b => {
  b.space(35, [29, 86, 109]);
  for (let x = 0; x < 400; x++) {
    for (let y = 0; y < 94; y++) {
      const cloud = field(x / 59 + 8, y / 22);
      b.dot(x, y, blend([23, 24, 58], [158, 177, 201], cloud ** 2), ease((cloud - y * .005) * 4));
    }
  }
  peaks(b, violet, 11);
  const reflect = water(b, 124, [13, 36, 61]);
  // The same branching pattern travels through the colony and appears in the sky.
  function fork(x: number, y: number, scale: number, power: number, tint: Color) {
    for (let j = 0; j < 62; j++) {
      const dx = (noise(j / 6, 22) - .5) * 17 + 6 * sin(j * .17) - j * .22;
      const v = y + j * scale;
      b.line(x + dx * scale, v, x + (dx + 1) * scale, v + scale, tint, power);
      if (j > 23 && j < 47) b.dot(x + (dx + (j - 23) * 1.1) * scale, v, tint, power * .7);
    }
  }
  return t => {
    const recall = ease((t - 3) / 3) * (1 - ease((t - 8) / 3));
    b.glow(212, 53, 98, violet, recall * 1.3);
    fork(218, 26, 1, recall, white);
    reflect(t);
    for (let j = 0; j < 22; j++) {
      const x = 94 + j * 10, y = 146 + sin(j * 7) * 6;
      const h = 14 + 31 * hash(j, 52), dx = 5 * sin(t * .67 + j);
      const power = ease((t - j * .16) / 1.3);
      for (let k = -2; k <= 2; k++) {
        b.line(x + k, y, x + dx, y - h, blend(dark, jade, .61 + .15 * k));
        b.line(x + k * 5, y - h * .38, x, y, jade, .64);
      }
      b.oval(x + dx, y - h, 5, 8, [15, 77, 95]);
      b.oval(x + dx - 1, y - h - 2, 4, 5, cool, .32);
      b.glow(x + dx, y - h, 17, aqua, .65 * power);
      fork(x + dx, y - h - 5, .15, power, white);
    }
  };
};

function burntValley(b: Brush) {
  b.space(11, [66, 53, 101]);
  peaks(b, [180, 90, 101], 69);
  for (let x = 0; x < 400; x++) {
    for (let y = 115; y < 180; y++) {
      const n = noise(x / 6, y / 2);
      b.dot(x, y, blend([12, 21, 33], [87, 53, 71], n * .74));
    }
  }
  for (let i = 0; i < 34; i++) {
    const x = hash(i, 3) * 400, y = 126 + 36 * hash(i, 8), h = 14 + 57 * hash(i, 7);
    b.line(x, y, x - 11, y - h, dark);
    b.line(x - 6, y - h * .54, x + 7, y - h * .75, dark);
    b.line(x - 10, y - h, x - 8, y - h + 12, warm, .26);
  }
}

export const recovery = (medium: Medium): PixelScene => b => {
  const drift = medium === 'land' ? burntValley(b) : atmosphere(b, medium);
  if (drift) livingShelf(b, medium === 'air', 200, 145, 172);
  return t => {
    drift?.(t);
    const calm = ease(t / 5);
    b.glow(229, 83, 171, warm, calm * .82, 80);
    for (let j = 0; j < 150 && calm < 1; j++) {
      const x = (hash(j, 8) * 400 + 400 - t * 54) % 400, y = (hash(j, 1) * 180 + t * 104) % 180;
      if (drift) b.line(x, y, x - 8, y + 2, aqua, (1 - calm) * .55);
      else b.line(x, y, x - 4, y + 9, cool, (1 - calm) * .55);
    }
    for (let j = 0; j < 175; j++) {
      const x = 28 + hash(j, 2) * 344, y = drift ? 142 + j * .04 : 115 + j * .32;
      const f = ease((t - 1.7 - (175 - abs(x - 200)) / 34) / 4);
      const h = f * (7 + hash(j, 4) * 39) * (.6 + (y - 115) / 52);
      if (h < 1) continue;
      const stem = blend(jade, [227, 247, 126], hash(j, 8)), dx = sin(t + j) * h * .09;
      b.line(x, y, x + dx, y - h, stem);
      for (let k = 1; k < 7; k++) {
        const d = k % 2 ? 1 : -1;
        const u = x + dx * k / 7, v = y - h * k / 7, w = h * (.31 - k * .023);
        for (let p = 0; p < w; p++) {
          const r = sin(PI * p / w) * w * .23;
          b.line(u + d * p, v - p * .55 - r, u + d * p, v - p * .55 + r, blend(dark, stem, .32 + p / w * .68));
        }
      }
      if (j % 4 === 1 && f > .81) b.glint(x + dx, y - h, warm, f * .79);
    }
  };
};

export const coastline: PixelScene = b => {
  b.space(78, [57, 91, 131]);
  b.glow(262, 58, 122, cool, .33);
  b.pebble(262, 58, 29, -1);
  peaks(b, [46, 143, 164], 35);
  const reflect = water(b, 118, [10, 31, 56]);
  return t => {
    reflect(t);
    const sync = ease((t - 2) / 5);
    for (let j = 0; j < 7; j++) {
      const row = j / 6, tint = blend(jade, cool, row);
      for (let i = 0; i < 255; i++) {
        const x = 72 + i, y = 150 - 69 * row + 12 * sin(i * .037 + row * 4) + 3 * cos(i * .11 + t);
        const beat = t * 2.45 + (1 - sync) * (i * .035 + row * 13);
        const p = .5 + .5 * cos(beat);
        b.dot(x, y, tint, .16 + p * .44);
        if (i % 9 === 0) {
          b.glow(x, y, 13, tint, .16 + .76 * p);
          b.dot(x, y, white, p);
        }
      }
    }
  };
};
