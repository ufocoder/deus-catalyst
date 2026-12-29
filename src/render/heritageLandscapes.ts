import type { Medium } from '../game/settlements.ts';
import { atmosphere, habitatCity, platform, fronds } from './epilogueHabitat.ts';
import { hash, noise } from './noise.ts';
import { ease } from './hazardLight.ts';
import { aqua, blend, cool, dark, mix, warm, white, type Color, type PixelScene } from './pixelScene.ts';
import { water } from './legacyLandscapes.ts';
import { dish } from './contactSignals.ts';

type Brush = Parameters<PixelScene>[0];
const { sin, cos, abs, round, PI } = Math;
const jade = [87, 206, 132],
  amber = [255, 197, 118],
  violet = [133, 87, 167];
function valley(b: Brush, seed: number, marine = false) {
  b.space(seed, marine ? [28, 99, 145] : [110, 63, 151]);
  b.glow(211, 110, 256, marine ? cool : [255, 130, 113], 1.5, 125);
  if (!marine) {
    b.oval(254, 79, 32, 32, [255, 204, 139]);
    b.glow(255, 76, 80, warm, 0.65);
  }
  for (let j = 0; j < 3; j++) {
    const hue = marine ? [16, 108, 121] : violet;
    b.mountain(94 + j * 14, 70 - j * 13, seed + j, [
      blend(hue, dark, 0.4 + j * 0.27),
      blend(hue, dark, j * 0.31),
      marine ? aqua : amber,
    ]);
  }
}

function spire(b: Brush, x: number, y: number, h: number, width: number, hue: Color, lamps: number) {
  for (let j = 0; j < h; j++) {
    const f = j / h,
      w = round(width * (0.64 + 0.35 * (1 - f) ** 4) * Math.min(1, (1 - f) * 9));
    const k = j % 8;
    b.line(x - w, y - j, x + w, y - j, dark);
    b.line(x - w, y - j, x - w * 0.4, y - j, hue, k === 1 ? 0.9 : 0.39);
    b.line(x - w * 0.4, y - j, x + w * 0.52, y - j, hue, k === 1 ? 0.58 : 0.19);
    if (k === 2) b.line(x - w - 2, y - j, x + w + 2, y - j, hue, 0.45);
    if (k === 5 || k === 6)
      for (let u = -w + 2; u < w; u += 3) if (hash(x + u, Math.floor(j / 8)) < lamps) b.dot(x + u, y - j, amber);
  }
  if (h > 14 && lamps > 0.1) {
    b.line(x, y - h, x, y - h - 5, hue);
    b.glint(x, y - h - 5, hue, 0.84);
  }
}

function canopy(b: Brush, x: number, y: number, size: number, seed: number) {
  for (let j = 0; j < 13; j++) {
    const u = x + (hash(j, seed) - 0.5) * size * 1.6;
    const v = y - size * (0.45 + 0.7 * hash(seed, j));
    b.line(x, y, u, v, [11, 40, 47]);
    for (let i = 0; i < 42; i++) {
      const px = u + size * 0.5 * (hash(j, i) - 0.5),
        py = v + size * 0.34 * (hash(i, j) - 0.5) + abs(px - u) * 0.54;
      const col = blend([7, 47, 51], jade, ease(0.56 + ((v - py) * 4) / size));
      b.line(px - 1, py, px + 2, py, col);
      if (i % 9 === 1) b.dot(px, py - 1, amber, 0.72);
    }
  }
}

export function settlementMemory(kind: 'growth' | 'monument' | 'ruins' | 'rewild' | 'peers' | 'sunset', medium: Medium = 'land'): PixelScene {
  return (b) => {
    const twin = kind === 'peers',
      wild = kind === 'rewild' || kind === 'ruins';
    if (medium === 'land') valley(b, twin ? 12 : 18);
    const motion = medium === 'land' ? water(b, 139, [9, 15, 37]) : atmosphere(b, medium);
    if (medium !== 'land' && (kind === 'ruins' || kind === 'sunset')) {
      const hue = medium === 'air' ? amber : medium === 'ice' ? cool : aqua;
      b.glow(200, 125, 172, hue, .32, 45);
      if (medium !== 'air') {
        b.mountain(152, 33, 22, [dark, blend(dark, hue, .21), hue]);
      }
    }
    const towers = Array.from({ length: 44 }, (_, i) => {
      const x = 44 + i * 7,
        delta = twin ? Math.min(abs(x - 113), abs(x - 286)) : abs(x - 200);
      return {
        x,
        y: 125 + round(10 * hash(i, 8)),
        height: (18 + 66 * hash(i, 24)) * Math.exp(-delta * 0.015),
        delta,
      };
    });
    return (t) => {
      const progress = ease(t / 5.8),
        green = wild ? (kind === 'ruins' ? 0.52 + 0.44 * progress : progress) : 0;
      const power = kind === 'sunset' || kind === 'ruins' ? 1 - progress : 1 - green;
      if (medium === 'air') {
        for (const cx of [112, 288]) platform(b, cx, 135, 80, power);
        if (!twin) platform(b, 200, 136, 65, power);
      }
      for (const [i, { x, y, height, delta }] of towers.entries()) {
        const rise = kind === 'growth' ? ease((t - delta * 0.022) / 2.4) : 1;
        const h = height * rise * (kind === 'monument' ? 0.36 : 1);
        if (medium !== 'land') {
          if (i % 3 === 0 && h > 1) {
            const hue = twin && x > 200 ? warm : cool;
            habitatCity(b, medium, x, medium === 'air' ? 135 : 144, h, hue, power);
          }
          continue;
        }
        spire(b, x, y, h, 7, x < 200 ? cool : twin ? warm : [180, 150, 224], 0.74 * (1 - green));
        if (twin && x > 200 && h > 12) {
          b.oval(x, y - h, 8, 5, [118, 62, 54]);
          b.oval(x - 1, y - h - 2, 6, 3, amber);
        }
      }
      if (kind === 'monument') {
        // Lay alternating courses, then suspend the crystal between the two arches.
        for (let i = 0; i < 32 * progress; i++)
          for (const side of [-1, 1]) {
            const y = 135 - 3 * i,
              x = 201 + side * (30 - 11 * sin(i * 0.158) - i * 0.33);
            const w = round(13 - i * 0.25);
            b.box(x - w, y, w * 2, 3, dark);
            b.box(x - w, y, w * 1.4, 2, [160, 88, 60]);
            b.line(x - w, y, x + w, y, amber);
            b.line(x - w, y, x - w, y + 2, white);
          }
        const lift = ease((t - 3.5) / 2);
        b.pebble(201, 123 - 46 * lift, 9, -1, true);
        b.glow(201, 123 - 46 * lift, 40, aqua, 1.3 * lift);
      }
      if (twin)
        for (const side of [-1, 1]) {
          const u = (t * 0.26 + (side < 0 ? 0.5 : 0)) % 1;
          const x = 200 + side * (u - 0.5) * 157,
            y = 93 - 45 * sin(u * PI);
          for (let k = 1; k < 18; k++)
            b.dot(x - side * k, y + k * cos(u * PI) * 0.88, side > 0 ? cool : warm, 1 - k / 18);
          b.glint(x, y, side > 0 ? cool : warm, 1.7);
        }
      if (green > 0)
        for (let j = 0; j < 22; j++) {
          const x = 52 + 14 * j;
          if (medium !== 'land') {
            const hanging = medium === 'air';
            fronds(b, x, hanging ? 137 : 152, (16 + 47 * hash(j, 7)) * green, t, hanging);
            if (hanging) fronds(b, x, 136, 29 * green, t, false);
            continue;
          }
          canopy(b, x, 136, (9 + 36 * hash(j, 7)) * green, j + 2);
          for (let i = 0; i < 50 * green; i++) b.dot(x + sin(i * 0.33) * 2, 118 - i, jade, 0.64);
        }
      if (medium === 'land')
        for (let j = 0; j < 96; j++) b.dot(48 + 3 * j, 136 + hash(j, 1) * 2, wild ? jade : cool, hash(j, 5));
      motion(t);
      if (kind === 'sunset') b.box(0, 0, 400, 180, dark, .87 * progress);
    };
  };
}

export function observatory(kind: 'oldSun' | 'deepSignal' | 'observers'): PixelScene {
  return (b) => {
    b.space(9, [71, 96, 194]);
    const sun = kind === 'oldSun',
      globe = !sun && b.globe(32, -0.78, -0.31, 0.38, 0.28);
    b.glow(220, 100, 170, sun ? warm : violet, 0.66);
    b.mountain(143, 43, 9, [[14, 14, 38], [51, 44, 77], violet]);
    b.mountain(164, 57, 15, [dark, [30, 33, 69], cool]);
    if (!sun) {
      for (let x = 112; x <= 144; x++) {
        const h = round(49 - abs(x - 128) * 2);
        b.line(x, 149, x, 149 - h, dark);
        if (x % 4 === 0) b.line(x, 149, x, 149 - h, cool, 0.45);
      }
      b.line(104, 146, 153, 146, warm);
    }
    return (t) => {
      if (sun) {
        const f = ease(t / 6.5),
          r = 32 - 21 * f,
          power = 1 - 0.65 * f + 0.16 * sin(t * 5);
        for (let ring = 0; ring < 4; ring++)
          for (let i = 0; i < 850; i++) {
            const a = (i / 850) * 2 * PI,
              d = (39 + ring * 6 + 19 * f) * (1 + 0.12 * sin(5 * a + ring) + 0.06 * cos(8 * a + t * 0.43));
            b.dot(206 + cos(a) * d, 81 + sin(a) * d * 0.74, ring % 2 ? warm : violet, 0.12 + 0.38 * hash(i, ring));
          }
        b.glow(206, 81, 119, warm, power);
        for (let y = -r; y <= r; y++)
          for (let x = -r; x <= r; x++) {
            const l = (x * x + y * y) / (r * r);
            if (l <= 1)
              b.dot(
                206 + x,
                81 + y,
                blend([243, 76, 45], white, 0.31 + noise(x / 7 + t * 0.7, y / 7) * 0.72 - l * 0.24),
              );
          }
        b.sun(206, 81, power * 1.3, power);
      } else {
        const x = 265 - t * 2,
          y = 67 + 4 * sin(t * 0.4);
        globe && globe(x, y, t * 3, false);
        b.glow(x - 18, y - 19, 40, cool, 0.5);
        dish(b, 128, 100, 0.88, 2.7 + 0.12 * cos(t * 0.85), 0.8);
        const code = kind === 'deepSignal';
        for (let j = 0; j < 46; j++) {
          const a = ((j + t * 9) % 46) / 46,
            px = mix(x - 30, 147, a),
            py = mix(y, 90, a);
          b.dot(px, py + (code ? sin(j * 3) * ((j % 5) + 2) : 0), aqua, sin(PI * a) * 0.9);
        }
        if (code)
          for (let i = 0; i < 320 * ease((t - 1) / 3); i++) {
            const a = (i * PI) / 160;
            b.dot(x + 60 * cos(a), y + 18 * sin(a) - 22 * cos(a), amber, 0.79);
            if (i % 80 === 1) b.glint(x + 60 * cos(a), y + 18 * sin(a) - 22 * cos(a), warm, 1);
          }
      }
    };
  };
}
