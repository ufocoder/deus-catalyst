import type { SettlementPlan } from '../game/settlements';
import { pixelBrush } from './specimen';
import { hash, noise } from './noise';

const { sin, cos, round } = Math;
// A shared 260 × 180 landscape for the portrait, group and village.
export function biome(c: CanvasRenderingContext2D, { medium, region, seed }: SettlementPlan) {
  const { box, oval, dot } = pixelBrush(c);
  const rand = (n: number) => hash(n, seed);
  const hues = {
    land: ['#e36028', '#49b796', '#8141c6', '#c8355c'],
    air: ['#ff942c', '#442b9e', '#139791', '#6266dc'],
    ice: ['#5490ff', '#9738de', '#148999', '#1653a6'],
    water: ['#18aabc', '#1aa366', '#262155', '#833cb3'],
  };
  const haze = c.createLinearGradient(0, 0, 0, 170);
  haze.addColorStop(0, '#09092755');
  haze.addColorStop(0.6, hues[medium][region] + '88');
  haze.addColorStop(1, '#080e28a8');
  c.fillStyle = haze;
  c.fillRect(0, 0, 260, 180);
  function vent(x: number, y: number, h: number) {
    for (let j = 0; j < h; j++) {
      const r = round(4 + 10 * (1 - j / h) ** 2 + noise(x, j / 6) * 3);
      box(x - r, y - j, r * 2, 1, '#13223c');
      box(x - r, y - j, 3, 1, '#445069');
      if (j > h - 9) box(x - r, y - j, r * 2, 1, j > h - 3 ? '#ffc376' : '#a14b47');
    }
    for (let j = 0; j < 20; j++) oval(x + sin(j * 0.37) * 5, y - h - j * 2, 5 + j * 0.5, 4, '#ffb87618');
  }
  for (const d of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const x = round(130 + d * (58 + rand(i + d * 10) * 68)),
        y = 126 + rand(i) * 19;
      const h = 32 + rand(i + d * 33) * 79;
      if (medium === 'land') {
        if (region === 1 || region === 2) {
          const forest = region === 1;
          const v = y - h;
          for (let j = 0; j < h; j++) box(x + sin(j * 0.08) * 3, y - j, 4, 1, '#241739');
          if (forest) {
            for (let j = 0; j < 6; j++)
              oval(x + sin(j * 3.4) * 12, v + cos(j * 4) * 6, 12, 9, j % 2 ? '#16414a' : '#286464');
          } else {
            oval(x, v, 14, 9, '#b755a9');
            oval(x, v + 4, 16, 5, '#4d245c');
            oval(x, v + 4, 12, 2, '#ffad8b');
            for (let j = 0; j < 5; j++) dot(x + j * 4 - 9, v - 3 + sin(j) * 2, 1, '#ffcacb');
          }
        } else {
          for (let j = 0; j < h; j++) {
            const r = round((region === 3 ? 2 + 16 * (1 - j / h) : 12 + sin(j * 0.19) * 2) + rand(j) * 2);
            box(x - r, y - j, r * 2, 1, j % 11 < 2 ? '#733151' : '#492042');
            box(x - r, y - j, r * 0.55, 1, j % 11 < 2 ? '#f89874' : '#b54a50');
          }
        }
      } else if (medium === 'air') {
        const v = 145 - h;
        if (region === 3) {
          for (let j = 0; j < 24; j++)
            box(x - 19 + j * 0.76, v + j, 38 - j * 1.52, 1, j % 5 ? '#392346' : '#623662');
          oval(x, v, 20, 5, '#247c80');
          oval(x, v - 2, 16, 3, '#77c49e');
        } else if (region < 2) {
          for (let j = 0; j < 6; j++) {
            oval(x + j * 6, v + sin(j) * 5, 19, 10, region ? '#9379c351' : '#ffce8459');
            oval(x + j * 6, v + 3 + sin(j) * 5, 19, 10, region ? '#21174598' : '#cc607460');
          }
        }
      } else if (region === 2) {
        if (i < 3) vent(x, y, h * 0.66);
      } else if (medium === 'ice') {
        for (let j = 0; j < h; j++) {
          const r = (1 - j / h) * 11,
            u = x + d * j * 0.18;
          const v = region === 3 ? j : y - j;
          box(u - r, v, 2 * r, 1, region === 1 ? '#514785' : '#164278');
          box(u - r, v, r * 0.75, 1, region === 1 ? '#ba9bff' : '#55b6da');
          box(u - r, v, 1, 1, '#d7faff');
        }
      } else if (region === 1) {
        for (let j = 0; j < h; j++) {
          const u = x + 6 * sin(j * 0.1 + i);
          box(u, y - j, 2, 2, '#11464b');
          if (j % 8 === 0) oval(u + (j % 16 ? 4 : -4), y - j, 5, 2, j % 16 ? '#39afa0' : '#218473');
        }
      }
    }
  }
  if (medium === 'water' && region === 3) {
    for (let x = 0; x < 260; x++) {
      for (let y = 0; y < 150; y++) {
        const ripple = noise(x / 28, y / 12 + seed) + 0.18 * noise(x / 9, y / 6);
        const edge = Math.abs(ripple - 0.6);
        if (edge < 0.07) box(x, y, 1, 1, edge < 0.018 ? '#8efaff40' : '#74dfff15');
      }
    }
  }
  if (medium === 'air' && region === 2)
    for (let x = 0; x < 260; x++) {
      const y = 43 + 16 * sin(x * 0.034) + 9 * sin(x * 0.081);
      const height = 18 + round(noise(x / 12, seed) * 38);
      for (let j = 0; j < height; j++) {
        c.globalAlpha = (1 - j / height) * (0.4 + 0.6 * rand(x));
        box(x, y - j, 1, 1, j < 3 ? '#b8ffdc' : j < 16 ? '#3fffbe' : '#5cffcc70');
      }
      c.globalAlpha = 1;
    }
  if (medium === 'air' && region === 1)
    for (const x of [62, 202]) {
      let u = x;
      for (let j = 0; j < 57; j++) {
        u += rand(x + j) * 3 - 1.6;
        box(u, 49 + j, 2, 1, '#d1cdff');
        if (j === 23) u += 4;
      }
    }
  if (medium === 'land' && region === 1)
    for (let j = 0; j < 62; j++) box(0, 104 + j, 260, 1, j % 4 ? '#287787' : '#76b5af');
}

const layers = new WeakMap<CanvasRenderingContext2D, { key: string; canvas: HTMLCanvasElement }>();
export function drawBiome(c: CanvasRenderingContext2D, plan: SettlementPlan) {
  const key = [plan.medium, plan.region, plan.seed].join('/');
  let layer = layers.get(c);
  if (layer?.key !== key) {
    const canvas = document.createElement('canvas');
    canvas.width = 260;
    canvas.height = 180;
    biome(canvas.getContext('2d')!, plan);
    layer = { key, canvas };
    layers.set(c, layer);
  }
  c.drawImage(layer.canvas, 0, 0, c.canvas.width, c.canvas.height);
}
