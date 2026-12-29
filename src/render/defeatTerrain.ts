import { hash, noise } from './noise.ts';
import { pixelBrush } from './specimen.ts';
import { scenery } from './scenery.ts';

const { abs, sin, round, exp } = Math;

// Painted once into the scene backdrop, below the moving cells and fragments.
export function liquidLight(c: CanvasRenderingContext2D, seed: number, warm = false) {
  const { box, oval } = pixelBrush(c);
  const { halo } = scenery(c, seed);
  const light = warm ? '#ff9960' : '#59f1ee';
  halo(131, 12, 146, light + '36');
  halo(295, 154, 110, warm ? '#fb3a612d' : '#6963fc32');
  // Broad shafts break up into small glints near the surface.
  for (let i = 0; i < 24; i++) {
    const x = hash(i, seed) * 465, width = 3 + hash(i, 8) * 27;
    const length = 28 + hash(i, 6) * 127;
    for (let y = 0; y < length; y += 2) {
      box(x - .48 * y, y, (width + y * .09) * (1 - y / length), 2, light + '08');
    }
  }
  for (let i = 0; i < 150; i++) {
    const x = hash(i, 47) * 400, y = hash(i, seed + 8) * 180;
    if (i % 6 === 0) {
      const r = 3 + hash(i, 73) * 13;
      oval(x, y, r, r, light + '08');
      oval(x - r * .34, y - r * .7, r * .32, 1, light + '1a');
    } else box(x, y, 1 + i % 3, 1, light + '44');
  }
}

const stone = {
  ash: ['#100c20','#22112a','#401931','#69233b','#a94242','#fb8650','#ffd07c'],
  ice: ['#08152f','#11294a','#214572','#336399','#478db4','#7ed5ec','#ddffff'],
  reef: ['#040d21','#091932','#0d2a42','#14435a','#236374','#378b91','#73c6bb'],
  violet: ['#0f0b22','#21122e','#392043','#612e56','#98466e','#e48e93','#ffd09d'],
};

// Stepped ledges, with a bright lip on the side that faces the light source.
export function ledges(c: CanvasRenderingContext2D, seed: number, kind: keyof typeof stone, horizon: number, source = 200) {
  const { box } = pixelBrush(c);
  const { shade } = scenery(c, seed);
  const colors = stone[kind];
  for (let layer = 0; layer < 3; layer++) {
    const scale = (kind === 'reef' ? 8 : kind === 'ice' ? 19 : 12) + layer * 8;
    const phase = seed + layer + horizon * .37;
    const profile = (x: number) => noise(x / scale, phase) * 11 +
      noise(x / 5, phase + 12) * 3 + abs(x - 200) * (.04 + layer * .05);
    for (let x = 0; x < 400; x++) {
      const relief = profile(x);
      const top = round(horizon + layer * 13 + 7 - relief);
      const facing = (profile(x - Math.sign(source - x) * 3) - relief) * .44;
      const light = exp(-(((x - source) / 115) ** 2));
      for (let y = top; y < 180; y++) {
        const d = y - top;
        const seam = noise((x + d * .6) / 9, (y + relief * .62) / 3 + seed);
        const rim = d < 1 + seam * 2 ? 1.1 + light * .6 : 0;
        const value = 2.4 - layer * .8 + facing + (seam - .5) * 3 + light + rim - d * .17;
        box(x, y, 1, 1, d > 35 ? colors[0] : shade(x, y, colors, value));
      }
    }
  }
}

// Perspective bands of wind-blown haze catching light above a distant ridge.
export function horizonDust(c: CanvasRenderingContext2D, seed: number, y: number, color: string) {
  const { box } = pixelBrush(c);
  const { halo } = scenery(c, seed);
  halo(205, y, 110, color + '42');
  for (let i = 0; i < 95; i++) {
    const x = hash(i, seed) * 410 - 18;
    const v = y + sin(x / 58) * 4 + hash(i, 92) * 32 - 16;
    box(x, v, 2 + hash(i, 22) * 32, 1, color + (i % 6 ? '19' : '41'));
  }
}
