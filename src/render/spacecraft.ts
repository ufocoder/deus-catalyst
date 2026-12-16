import { pixelBrush } from './specimen';
import { scenery } from './scenery';

const { sin, round, max, min, sqrt, PI } = Math;
const ink = '#070e25',
  navy = '#182848',
  steel = '#425779',
  pearl = '#fff5db',
  cyan = '#87fbff';
const metal = ['#182442', '#314668', '#627fa0', '#9ebdd0', '#d2e3e3', '#fff8e4'];
const copper = ['#572343', '#a33734', '#db5135', '#fc7840', '#ffae52', '#ffdf91'];

// Local origin at the base of the ship. Keep the same silhouette on the pad and in orbit.
function hull() {
  const sprite = document.createElement('canvas');
  sprite.width = 57;
  sprite.height = 72;
  const c = sprite.getContext('2d')!;
  c.translate(28, 71);
  const { box, oval } = pixelBrush(c);
  function panel(x: number, y: number, r: number, ramp: string[]) {
    box(x - r - 1, y, 2 * r + 3, 1, ink);
    box(x - r, y, 2 * r + 1, 1, ramp[0]);
    for (let i = 1; i < 6; i++) {
      const start = round(r * [-1, -0.83, -0.58, -0.28, 0.1, 0.42][i]);
      box(x + start, y, r - start + 1, 1, ramp[i]);
    }
    box(x + r - 1, y, 1, 1, ramp[4]);
    box(x - r, y, 1, 1, steel);
  }
  for (const d of [-1, 1]) {
    // Swept wings with a sunlit leading edge and dark trailing flaps.
    for (let i = 0; i < 20; i++) {
      const x = d * (6 + i),
        y = -35 + round(i * 1.25);
      const h = -6 - y;
      box(x, y, 1, h + 1, ink);
      box(x, y + 1, 1, h - 2, d > 0 ? '#99aec5' : steel);
      box(x, y + 1, 1, 2, d > 0 ? pearl : '#accee0');
      box(x, y + 4, 1, 2, d > 0 ? copper[4] : copper[2]);
      box(x, -10, 1, 3, i % 6 === 0 ? ink : navy);
    }
    box(d * 25 - 1, -14, 3, 11, ink);
    box(d * 25, -13, 1, 7, cyan);
    const x = d * 12;
    for (let j = 0; j < 34; j++) {
      const r = min(4, round(sqrt(j) * 1.25));
      panel(x, -39 + j, r, j < 5 || j === 13 || j >= 26 ? copper : metal);
    }
    box(x - 4, -20, 9, 2, navy);
    box(x - 2, -19, 5, 1, cyan);
    box(x - 4, -6, 9, 5, ink);
    box(x - 3, -5, 7, 2, steel);
    box(x - 3, -2, 7, 1, '#67c7eb');
  }
  for (let j = 0; j < 62; j++) {
    const r = min(9, round(sqrt(j * 3.1)), round((67 - j) * 0.82));
    const accent = j === 23 || j === 24 || j === 48 || j === 49 || j === 50;
    panel(0, j - 68, r, accent ? copper : metal);
  }
  // Wraparound glass, recessed window strip and a gold navigation star.
  for (let j = 0; j < 9; j++) {
    const r = min(7, 4 + j, 12 - j);
    box(-r, -55 + j, 2 * r + 1, 1, ink);
    if (j > 0 && j < 7) {
      box(1 - r, -55 + j, 2 * r - 1, 1, j < 3 ? '#3bc5e4' : '#195886');
      box(1 - r, -55 + j, 3, 1, navy);
      box(3, -55 + j, 1, 1, ink);
      box(-3, -55 + j, 1, 1, ink);
    }
  }
  box(-2, -54, 5, 1, pearl);
  box(4, -53, 2, 1, cyan);
  box(-5, -41, 6, 14, navy);
  for (let i = 0; i < 3; i++) {
    box(-4, -40 + i * 5, 4, 3, ink);
    box(-3, -40 + i * 5, 3, 2, i === 1 ? '#ffcd72' : cyan);
  }
  box(5, -41, 1, 15, '#abb8c7');
  box(5, -38, 1, 6, copper[2]);
  box(4, -36, 3, 2, copper[2]);
  box(-8, -23, 17, 1, steel);
  for (let i = -5; i <= 5; i += 2) box(i, -16, 1, 4, navy);
  for (let i = 0; i < 7; i++) {
    const r = 4 + round(i * 0.43);
    box(-r, -7 + i, 2 * r + 1, 1, ink);
    box(1 - r, -7 + i, r, 1, steel);
    box(1 - r, -7 + i, 1, 1, '#94aec4');
  }
  box(-6, -2, 13, 1, cyan);
  oval(0, -66, 1, 2, pearl);
  return sprite;
}

export function spacecraft(c: CanvasRenderingContext2D) {
  const sprite = hull();
  const { box } = pixelBrush(c);
  const { halo } = scenery(c, 0);
  return (x: number, y: number, t: number, thrust: number, orbit = false) => {
    c.save();
    c.translate(round(x), round(y));
    if (orbit) c.rotate(PI / 2);
    c.imageSmoothingEnabled = false;
    const flicker = 0.94 + 0.06 * sin(t * 24);
    if (thrust > 0) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = thrust;
      halo(0, 10, 49, orbit ? '#208aff9a' : '#fe6823ab');
      for (const u of [-12, 12, 0]) {
        const core = u === 0;
        const length = (core ? 54 : 29) * thrust * (flicker + 0.08 * sin(u + t * 15));
        const radius = core ? 6 : 3;
        halo(u, 2, 18, '#42dfffcc');
        for (let i = 0; i < length; i++) {
          const f = i / length;
          const r = max(0, round(radius * (1 - f) * (1 + 0.22 * sin(i * 0.4 - t * 14 + u))));
          const a = round(u * (1 - f * 0.17) + f * sin(i * 0.5 + t * 23));
          c.globalAlpha = thrust * (1 - f);
          box(a - r - 2, i - 1, r * 2 + 5, 1, orbit ? '#135dff' : '#fa5926');
          box(a - r, i - 1, r * 2 + 1, 1, orbit ? '#37caff' : '#ffb34e');
          if (f < 0.7) box(a - r / 2, i - 1, r + 1, 1, '#ddffff');
        }
      }
      c.restore();
    }
    c.drawImage(sprite, -28, -71);
    halo(1, -52, 11, '#22cfff68');
    const blink = (0.5 + 0.5 * sin(t * 3.5)) ** 5;
    for (const d of [-1, 1]) {
      const u = d * 25;
      halo(u, -13, 4 + blink * 6, d === 1 ? '#ff4825b0' : '#36ffedb0');
      box(u, -13, 1, 1, pearl);
    }
    if (thrust > 0) halo(0, 1, 23, orbit ? '#41daffa0' : '#ffb966ab');
    c.restore();
  };
}
