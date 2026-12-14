import type { Horizon } from '../game/horizons';
import type { System } from '../world';
import { pixelBrush, tau } from './specimen';
import { scenery } from './scenery';
import { hash } from './noise';

const { sin, cos, abs, round, PI } = Math;
const gold = '#ffb657',
  pearl = '#fff6cc',
  cyan = '#94faff',
  blue = '#428edf',
  ink = '#10142f';

// The sky and textured planets are painted once. Only the foreground moves.
export function animateHorizon(c: CanvasRenderingContext2D, route: Exclude<Horizon, 'flight'>, w: System) {
  const { sky, globe, halo, mist, mountain } = scenery(c, w.terrainSeed);
  const { box, oval, dot } = pixelBrush(c);
  const tint = w.kind === 'icy' ? 'glacier' : w.kind === 'giant' ? 'ember' : 'sea';
  const rand = (i: number) => hash(i, w.terrainSeed);
  function stroke(x: number, y: number, u: number, v: number, color: string) {
    const n = Math.ceil(Math.hypot(u - x, v - y)) || 1;
    for (let j = 0; j <= n; j++) box(x + ((u - x) * j) / n, y + ((v - y) * j) / n, 1, 1, color);
  }
  sky(route === 'digital' ? 'violet' : 'sea');
  if (route === 'contact') {
    globe(85, 100, 46, tint);
    globe(317, 72, 35, 'violet');
    halo(283, 77, 65, '#ff997944');
  } else if (route === 'digital') {
    halo(200, 80, 119, '#8e56ff85');
    mist(141, 'violet', 26);
    mountain(149, [ink, '#32225b', '#6852a5', '#ff99cb'], 42);
    for (let i = 0; i < 90; i++) {
      const x = 20 + i * 4,
        h = round(10 + rand(i) * 32 + abs(x - 200) * 0.13);
      box(x, 166 - h, 6, h, ink);
      box(x, 165 - h, 4, 1, blue);
      for (let k = 3; k < h; k += 4) if (rand(i * 51 + k) > 0.4) box(x + 1, 166 - h + k, 2, 1, '#93e4ff');
    }
  } else if (route === 'ark') {
    halo(149, 90, 110, '#5599ff90');
    globe(207, 89, 57, tint);
  } else {
    globe(76, 158, 95, tint);
    halo(160, 83, 68, '#70dbff55');
    if (route === 'seeds') globe(320, 52, 23, 'ember');
  }
  const background = document.createElement('canvas');
  background.width = 400;
  background.height = 180;
  background.getContext('2d')!.drawImage(c.canvas, 0, 0);
  function beacon(x: number, y: number, r: number, color: string) {
    halo(x, y, r, color + 'ac');
    box(x - 2, y, 5, 1, color);
    box(x, y - 2, 1, 5, color);
    dot(x, y, 1, pearl);
  }
  function sail(x: number, y: number, s: number, t: number) {
    c.save();
    c.translate(round(x), round(y));
    c.scale(s, s);
    halo(0, 0, 55, '#16d2ff55');
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 38; j++) {
        const f = j / 38,
          bend = sin(t * 1.7 - f * 2.7);
        const u = 15 - f * 48 + 9 * bend * f;
        const v = sign * (3 + j * (0.74 + 0.28 * bend));
        const width = 3 + sin(PI * f) * 34;
        box(u - width, v, width, 2, '#22468b');
        box(u - width * 0.74, v, width * 0.74, 2, '#177eaf');
        box(u - width * 0.35, v, width * 0.35, 2, '#48cbbf');
        box(u, v, 2, 2, cyan);
        if (j % 7 === 1) box(u - width, v, width, 1, '#b3ffed99');
      }
      for (let j = 0; j < 57; j++)
        dot(-j, sign * (4 + j * 0.13 + sin(t * 2 - j * 0.15) * j * 0.09), j < 20 ? 2 : 1, gold);
    }
    oval(2, 0, 23, 7, ink);
    oval(4, -1, 20, 5, '#207296');
    oval(8, -3, 15, 2, cyan);
    for (let i = 0; i < 5; i++) dot(14 - 6 * i, 0, 2, i === 0 ? pearl : gold);
    c.restore();
  }
  return (t: number) => {
    c.drawImage(background, 0, 0);
    for (let i = 0; i < 70; i++) {
      const x = (rand(i) * 400 - t * (route === 'ark' ? 19 : 3) + 40000) % 400,
        y = rand(201 + i) * 180;
      if (route === 'ark' && Math.hypot(x - 207, y - 89) < 60) continue;
      box(x, y, route === 'ark' ? 4 : 1, 1, i % 4 ? '#a4deff88' : pearl);
    }
    switch (route) {
      case 'wanderers':
        for (const [x, y, size] of [
          [169, 48, 0.43],
          [284, 121, 0.49],
          [311, 56, 0.32],
          [181, 132, 0.36],
          [231, 84, 1],
        ]) {
          sail(x + sin(t * 0.6 + y) * 9, y + cos(t * 0.8 + x) * 5, size, t + y);
        }
        break;
      case 'seeds':
        for (let i = 0; i < 32; i++) {
          const f = (t * 0.105 + rand(i)) % 1;
          const x = 117 + f * 240,
            y = 105 + (rand(94 + i) - 0.54) * f * 159 - 32 * sin(f * PI);
          const size = i % 5 ? 2 : 4;
          c.globalAlpha = Math.min(1, (1 - f) * 7);
          for (let j = 1; j <= 16; j++)
            box(x - j * 1.5, y + j * (0.36 - f * 0.55), 2, 1, j < 6 ? gold : '#ffb57166');
          halo(x, y, size * 5, '#ff9944a0');
          oval(x, y, size * 1.65, size, '#bf5c39');
          oval(x + 1, y - 1, size * 1.3, size * 0.7, pearl);
          dot(x + 1, y - 1, size * 0.5, '#45e5ab');
          c.globalAlpha = 1;
        }
        beacon(117, 105, 24 + sin(t * 4) * 6, gold);
        break;
      case 'digital': {
        const y = 76 + sin(t * 1.2) * 4;
        for (let i = 0; i < 13; i++) {
          const x = 62 + i * 23,
            h = 144 - rand(i) * 16;
          stroke(x, h, 200, y, '#b477ff88');
          const f = (t * 0.38 + i * 0.37) % 1;
          beacon(x + (200 - x) * f, h + (y - h) * f, 8, cyan);
        }
        halo(200, y, 66, '#8363ffa0');
        const nodes = Array.from({ length: 8 }, (_, i) => {
          const a = t * 0.56 + (i * tau) / 8;
          return [200 + 45 * cos(a), y + 14 * sin(a)];
        });
        for (const [i, [x, v]] of nodes.entries()) {
          for (const d of [-1, 1]) stroke(x, v, 200, y + d * 44, d === 1 ? '#bd79ff' : cyan);
          const [u, z] = nodes[(i + 3) % 8];
          stroke(x, v, u, z, '#acdfffbb');
          beacon(x, v, 12, i % 2 ? cyan : '#f9aaff');
        }
        beacon(200, y, 28 + sin(t * 3) * 9, pearl);
        break;
      }
      case 'contact':
        for (const d of [-1, 1]) {
          const x = d === 1 ? 128 : 285,
            y = d === 1 ? 88 : 77,
            color = d === 1 ? cyan : gold;
          const phase = (t * 0.27 + (d === 1 ? 0 : 1)) % 2;
          beacon(x, y, phase < 1 ? 32 : 12, color);
          for (let j = 0; j < 4; j++) {
            const f = phase - j * 0.085;
            if (f <= 0 || f >= 1) continue;
            const r = 4 + sin(f * PI) * 25;
            for (let k = -35; k <= 35; k++) {
              const a = k * 0.024;
              box(x + d * (157 * f - r * (1 - cos(a))), y - d * f * 11 + r * sin(a), 2, 1, color);
            }
          }
        }
        break;
      case 'ark':
        for (let i = 0; i < 5; i++) {
          const y = 51 + i * 19,
            x = round(148 + abs(i - 2) ** 2 * 4);
          const length = 75 + sin(t * 6 + i) * 8;
          halo(x - 13, y, 31, '#4abaffbd');
          for (let j = -6; j <= 6; j++) {
            const l = length * (1 - abs(j) / 7);
            box(x - l, y + j, l, 1, abs(j) < 2 ? cyan : '#327ddfa0');
          }
          box(x - 2, y - 7, 10, 14, ink);
          box(x, y - 6, 3, 12, pearl);
          box(x + 6, y - 4, 9, 8, '#7c85a7');
        }
        for (let j = 0; j <= 220; j++) {
          const a = (j * PI) / 220,
            x = 207 + 74 * cos(a),
            y = 89 + 24 * sin(a) - 15 * cos(a);
          box(x, y, 2, 5, ink);
          box(x, y, 2, 1, cyan);
          if ((j + Math.floor(t * 22)) % 22 === 0) beacon(x, y + 2, 9, gold);
        }
        break;
    }
  };
}
