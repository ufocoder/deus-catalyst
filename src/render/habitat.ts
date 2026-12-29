import type { Habitat } from '../morphology';
import { pixelBrush } from './specimen';
import { hash } from './noise';

// Measure only the isolated creature, before adding shadows or scenery.
export function silhouette(c: CanvasRenderingContext2D) {
  const { width, height } = c.canvas;
  const pixels = c.getImageData(0, 0, width, height).data;
  let top = height, bottom = height / 2,
    score = -Infinity,
    x = width / 2,
    y = height / 2;
  for (let j = height - 1; j >= 0; j--) {
    for (let i = width - 1; i >= 0; i--) {
      if (pixels[(j * width + i) * 4 + 3] < 128) continue;
      top = j;
      bottom = Math.max(bottom, j);
      const weight = i - Math.abs(j - height * 0.57) * 0.8;
      if (weight > score) {
        score = weight;
        x = i;
        y = j;
      }
      break;
    }
  }
  const tall = bottom - top > 98 && x - width / 2 < 48;
  return { bottom, x, y, headY: tall ? top + (bottom - top) * .17 : height / 2 };
}

export function foothold(c: CanvasRenderingContext2D, env: Habitat, x: number, y: number, r: number, snowy = false) {
  const { oval, box } = pixelBrush(c);
  if (env === 'air') {
    oval(x, y + 3, r, 6, '#673154');
    for (let i = -r + 3; i < r; i += 5) {
      const h = 3 + hash(i, x) * 3;
      oval(x + i, y + 2, 5, h, '#ae5370');
      oval(x + i - 1, y, 4, h * 0.5, '#ffb083');
    }
  } else {
    const ice = snowy || env === 'water';
    oval(x, y + 4, r, 7, ice ? '#326196' : '#54334b');
    oval(x, y + 1, r, 4, ice ? '#94def5' : '#b26f56');
    for (let i = -r; i < r; i += 3) box(x + i, y + hash(i, x) * 5, 2, 1, ice ? '#ccfcff' : '#e59768');
  }
  oval(x, y, r * 0.76, 2, '#14153388');
}

export function backdrop(c: CanvasRenderingContext2D, env: Habitat, icy: boolean, t: number) {
  const { box, oval } = pixelBrush(c);
  const water = env === 'water',
    air = env === 'air';
  const sky = c.createLinearGradient(0, 0, 0, 180);
  sky.addColorStop(0, water ? '#136687' : '#121333');
  sky.addColorStop(0.63, water ? '#073660' : air ? '#a95f89' : '#cc795c');
  sky.addColorStop(1, water ? '#05102b' : air ? '#402963' : '#29162f');
  c.fillStyle = sky;
  c.fillRect(0, 0, 180, 180);
  if (!water) oval(130, 53, 18, 18, '#ffcc89');
  for (let x = 0; x < 180; x++) {
    if (icy) box(x, 0, 1, 17 + 6 * Math.sin(x * 0.15) + hash(x, 4) * 5, '#8bd5f7');
    if (water) {
      for (let i = 0; i < 4; i++)
        box(22 + i * 50 - x * 0.34 + Math.sin(t + i) * 4, x, 7 + x * 0.07, 1, '#83ecff0b');
      const y = 170 - ((x * 13 + t * 6) % 152);
      if (x % 6 === 0) box(x + Math.sin(t + x) * 2, y, 1, 1, '#a4f6ff');
    }
    if (!air)
      for (let i = 0; i < 3; i++) {
        const y = 111 + i * 21 + Math.sin(x * 0.067 + i) * 10 + hash(x, i) * 4;
        box(x, y, 1, 80, water ? ['#104566', '#0c2e50', '#06172e'][i] : ['#873e54', '#4b2748', '#211831'][i]);
      }
  }
  if (air)
    for (let i = 0; i < 45; i++) {
      const x = ((i * 41 + t * (4 + (i % 5))) % 240) - 30,
        y = 82 + hash(i, 8) * 95;
      oval(x, y, 26, 6, '#eb95a648');
      oval(x - 4, y - 4, 17, 2, '#fed6ae55');
    }
}
