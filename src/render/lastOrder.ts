import type { Medium } from '../game/settlements.ts';
import { atmosphere, habitatCity, platform } from './epilogueHabitat.ts';
import { arch, gold, motes, ridge, skyline, type Brush, type PerformanceScene } from './epilogueStage.ts';
import { ease } from './hazardLight.ts';
import { hash, noise } from './noise.ts';
import { blend, cool, dark, field, mix, white, type PixelScene } from './pixelScene.ts';

const { abs, sin, cos, sqrt, floor, round, PI } = Math;
const red = [255, 54, 46], steel = [119, 142, 187], ember = [255, 141, 80];

// Both orbital shots use the same lit hemisphere. Cache the relief once,
// then sample it at the changing camera distance without regenerating noise.
function hemisphere(medium: Medium, seed: number) {
  const size = 320, half = size / 2;
  const pixels = new Uint8ClampedArray(size * size * 3);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = (i - half) / half, y = (j - half) / half;
    const z = sqrt(Math.max(0, 1 - x*x - y*y));
    const u = 4 * Math.atan2(x, z) + seed % 16;
    const v = 4 * Math.asin(y);
    const relief = field(u, v + .45 * noise(u, v));
    const clouds = field(u + 13, v * (medium === 'air' ? 5 : 1.8) + .4 * relief);
    const ice = medium === 'ice';
    const land = medium === 'air' ? clouds > .5 : relief > (medium === 'water' ? .62 : .47);
    const surface = medium === 'air' ? (land ? [255, 158, 111] : [153, 94, 146]) :
      ice ? (land ? white : [112, 165, 211]) : land ? [94, 180, 161] : [38, 89, 180];
    const sun = -.54 * x - .78 * y - .56 * z;
    const daylight = ease((sun + .1) * 2.4);
    const albedo = blend(surface, white, ease((clouds - .49) * 5));
    const lights = land && hash(i, j) > .84 ? 155 * noise(u * 5, v * 6) ** 2 : 0;
    for (let k = 0; k < 3; k++) {
      pixels[(j * size + i) * 3 + k] = dark[k] + (daylight * (.48 + .45 * relief) + .08 * clouds) * albedo[k]
        + (1 - daylight) * lights * gold[k] / 255 + cool[k] * (.16 + daylight) * Math.exp(-z * 6);
    }
  }
  return (b: Brush, cy: number, r: number) => {
    b.glow(200, cy, r * 1.28, cool, .95);
    for (let y = Math.max(0, Math.ceil(cy - r)); y < Math.min(180, cy + r); y++) {
      const v = (y - cy) / r;
      const w = floor(r * sqrt(1 - v*v));
      const row = Math.min(size - 1, round(half * (1 + v))) * size;
      for (let x = -w; x <= w; x++) {
        const sample = 3 * (row + Math.min(size - 1, round(half * (1 + x / r))));
        const at = (y * 400 + 200 + x) * 4;
        for (let k = 0; k < 3; k++) b.data[at + k] = pixels[sample + k];
      }
    }
  };
}

// A pulse branches from one relay to the next along the curved surface.
function network(b: Brush, cy: number, radius: number, t: number) {
  function node(j: number) {
    const a = j * 2.4, r = sqrt(j / 42) * .93;
    return [200 + radius * r * cos(a), cy + radius * r * sin(a)];
  }
  for (let j = 1; j < 42; j++) {
    const [x,y] = node(j), [u,v] = node(Math.max(0, j - (j < 11 ? 5 : j < 24 ? 8 : 13)));
    const age = t - j * .128;
    if (age <= 0) continue;
    const f = ease(age / .66), pulse = .65 + .28 * sin(t * 3 - j);
    const px = mix(u, x, f), py = mix(v, y, f);
    b.line(u, v, px, py, red, .52 + .25 * pulse);
    b.glow(px, py, 11, red, pulse);
    if (f < 1) b.glint(px, py, ember, .85);
    else b.dot(x, y, ember);
  }
}

function orbitalRing(b: Brush, cy: number, r: number, time: number, near: boolean) {
  const count = 540, extent = ease((time - 2) / 5.4);
  for (let i = 0; i <= count * extent; i++) {
    const a = i / count * PI + (near ? 0 : PI) + time * .043;
    const x = 200 + r * cos(a), y = cy + r * (.27 * sin(a) - .21 * cos(a));
    const panel = i % 36 < 8, h = panel ? 4 : 2;
    b.line(x, y - h, x, y + h, dark);
    b.dot(x, y - h, i % 9 ? steel : white);
    b.dot(x, y + h, [58, 60, 98]);
    if (i % 9 < 7) b.dot(x, y, red);
    if (i % 36 === 4) {
      b.line(x, y - 7, x, y - 3, steel);
      b.glint(x, y, red, .83);
    }
  }
}

export function controlledWorld(medium: Medium, seed: number, retreat: boolean): PixelScene {
  return b => {
    b.space(73, [92, 48, 115]);
    b.glow(120, 45, 136, [118, 91, 225], .6);
    const globe = hemisphere(medium, seed);
    return t => {
      const zoom = retreat ? ease(t / 7.6) : 0;
      const r = retreat ? mix(104, 55, zoom) : 153;
      const cy = retreat ? mix(104, 89, zoom) : 170;
      const ring = r * 2.17;
      b.glow(200 - r * .6, cy - r * .81, 57, cool, .76 + .11 * sin(t));
      if (retreat) orbitalRing(b, cy, ring, t, false);
      globe(b, cy, r);
      network(b, cy, r, retreat ? t + 7 : t);
      if (retreat) orbitalRing(b, cy, ring, t, true);
    };
  };
}

function district(b: Brush, medium: Medium) {
  if (medium !== 'land') return atmosphere(b, medium, 280);
  b.space(53, [65, 50, 119]);
  b.glow(190, 118, 231, [248, 98, 91], .91, 107);
  b.mountain(116, 67, 25, [[34, 24, 58], [69, 46, 83], ember]);
  skyline(b, 132, 32, steel);
  return (t: number) => motes(b, t, gold, 32, 29);
}

// The same red lens appears over the districts and on the workshop lock.
function watcher(b: Brush, x: number, y: number, scale: number, power: number) {
  const w = round(24 * scale);
  for (let j = -w; j <= w; j++) {
    const f = abs(j / w), h = (1 - f) * scale * 10, dy = y - f * f * 9 * scale;
    b.line(x + j, dy - h, x + j, dy + h, dark);
    b.line(x + j, dy - h, x + j, dy - h * .49, j % 6 ? steel : dark);
    b.dot(x + j, dy + h * .76, red, power);
  }
  b.oval(x, y, 7 * scale, 7 * scale, steel);
  b.oval(x, y, 6 * scale, 6 * scale, dark);
  b.oval(x, y, 4 * scale, 2 * scale, red, power);
  b.glow(x, y, 21 * scale, red, power);
  b.dot(x, y, white, power);
}

export const lockdown = (medium: Medium): PixelScene => b => {
  const drift = district(b, medium);
  const sky = medium === 'air';
  if (sky) platform(b, 200, 136, 166);
  else ridge(b, 134, 5, steel);
  for (let i = 0; i < 35; i++) habitatCity(b, medium, 27 + i * 10, 134, 13 + hash(i, 2) * 37, steel, .12);
  return t => {
    for (let j = 0; j < 3; j++) {
      const x = 200 + (j - 1) * 95 + sin(t + j) * 7;
      const y = 44 + abs(j - 1) * 12 - 68 * (1 - ease((t - j * .59) / 3)) + 2 * cos(t * 2 + j);
      const power = ease((t - 1.3 - j * .9) / 1.3);
      for (let k = -17; k <= 17; k++) b.line(x, y, x + k + sin(t * 1.4) * 18, 136, red, power * .046);
      watcher(b, x, y, j === 1 ? 1 : .68, power);
    }
    for (let i = 0; i < 19; i++) {
      const x = 47 + i * 17, h = round(29 + hash(i, 43) * 39), y = 138 + 8 * sin(i * 3);
      const age = t - i * .23 - .7;
      const off = ease(age / .65), on = ease((age - 1.5) / .86);
      const hue = blend(i % 2 ? cool : gold, red, off);
      const strength = 1 - off + on * (.92 + .08 * cos(t * 3));
      const metal = blend(dark, hue, .17 + .65 * strength);
      if (i % 3 === 1 || (medium === 'ice' && i % 2 === 0)) {
        habitatCity(b, medium, x, y, h, metal, 0);
        for (let k = 0; k < h * .76; k += 4) b.line(x - 1, y - k, x + 1, y - k, hue, strength);
      } else {
        const spire = i % 3 === 0;
        for (let k = 0; k < h; k++) {
          const width = spire ? round(9 * (1 - k / h) ** .7) : k < h * .66 ? 8 : k < h * .92 ? 6 : 3;
          b.line(x - width, y - k, x + width, y - k, dark);
          b.line(x - width, y - k, x - width * .4, y - k, metal, .55);
          b.dot(x + width, y - k, steel, .62);
          if (k % 4 === 1)
            for (let n = 1 - width; n < width; n += 3)
              b.dot(x + n, y - k, hue, strength * (.42 + .58 * hash(n, k)));
        }
        b.line(x, y - h, x, y - h - 4, steel);
        b.glow(x, y - h - 4, 6, hue, strength);
        b.dot(x, y - h - 4, white, strength);
      }
      b.glow(x, y - h * .72, 26, hue, strength * .68);
      if (sky) platform(b, x, y, 11, strength);
    }
    if (!sky) ridge(b, 146, 12, [81, 68, 109]);
    drift(t);
  };
};

export const barredWorkshop: PerformanceScene = (cast, _, medium = 'land') => b => {
  const actor = cast(b), drift = district(b, medium);
  if (medium === 'air') platform(b, 200, 146, 153);
  else ridge(b, 146, 66, steel);
  const cx = 252;
  for (let x = -51; x <= 51; x++) {
    const top = 88 - 52 * sqrt(1 - (x / 52) ** 2);
    b.line(cx + x, top, cx + x, 146, dark);
    for (let j = 0; j < 6; j++) {
      const px = cx + x, y = top + j * 18;
      if (y < 146) b.dot(px, y, gold, .7);
    }
  }
  arch(b, cx, 143, 50, 103, 10, steel);
  for (const x of [190, 310]) {
    b.box(x - 5, 85, 11, 61, dark);
    for (let j = 0; j < 7; j++) b.line(x - 4, 90 + j * 8, x + 3, 90 + j * 8, steel, .68);
  }
  return t => {
    const scan = ease((t - 2.6) / 2.1), denied = ease((t - 4.8) / .77);
    const x = mix(74, 144, ease(t / 3.3)) - 19 * ease((t - 6) / 1.6);
    const hue = blend(cool, red, denied);
    b.glow(cx, 111, 63, gold, .89);
    for (const side of [-1, 1]) {
      const edge = cx + side * round(19 * (1 - denied));
      for (let j = 0; j < 49; j++) {
        const px = edge + side * j;
        if (abs(px - cx) > 48) break;
        const top = 140 - 94 * sqrt(1 - ((px - cx) / 49) ** 2);
        b.line(px, top, px, 145, j % 12 < 2 ? dark : [32, 39, 67]);
        b.dot(px, top, steel);
        b.dot(px, top + 8, hue);
        if (j % 12 === 3) b.line(px, top + 2, px, 139, steel, .38);
      }
      b.line(edge, 55, edge, 144, hue);
      if (denied > .5) b.line(cx, 101, cx + side * 37, 127, red, denied);
    }
    watcher(b, cx, 70, .83, denied);
    actor(t, round(x), 145, 110, { target: [190, 101], light: hue });
    if (scan > 0 && scan < 1) {
      const y = 59 + 78 * scan;
      for (let i = -3; i <= 3; i++) b.line(190, 101, x - 38, y + i, cool, .2);
      b.glow(x, y, 49, cool, .9, 6);
    }
    b.glow(190, 101, 24, hue, .92);
    b.oval(190, 101, 6, 6, dark);
    for (const s of [-1, 1]) b.line(187, 101 + s * 3 * denied, 193, 101 - s * 3 * denied, hue);
    b.glow(cx, 108, 61, red, denied * (.45 + .1 * sin(t * 3)));
    b.line(75, 145, 312, 145, steel);
    drift(t);
  };
};
