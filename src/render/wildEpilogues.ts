import { hash, noise } from './noise.ts';
import { ease } from './hazardLight.ts';
import { aqua, blend, cool, dark, field, mix, warm, white, type Color, type PixelScene, type Point } from './pixelScene.ts';

type Brush = Parameters<PixelScene>[0];
const { sin, cos, exp, sqrt, abs, PI } = Math;
const coral = [255, 115, 126], jade = [55, 203, 151], violet = [181, 130, 255];

// Angled shafts of light and suspended particles give the close-ups a common scale.
function shallows(b: Brush, tint: Color, seed: number) {
  const { dot, glow, line } = b;
  for (let x = 0; x < 400; x++) {
    for (let y = 0; y < 180; y++) {
      const beam = x + y * .48 + 3 * sin(y * .08);
      const haze = field(x / 54, y / 30 + seed) * .32;
      const rays = (.4 + noise(beam / 19, seed) * .5 + noise(beam / 4, seed) * .22) * (1 - y / 180);
      dot(x, y, blend(dark, tint, (.23 + haze) * rays + .05));
    }
  }
  for (let j = 0; j < 220; j++) {
    const x = hash(j, seed) * 400, y = 170 - 42 * hash(j, 2) - abs(x - 200) * .28;
    const r = 3 + hash(3, j) * 19;
    b.oval(x, y, r, r, dark, .24);
    line(x - r * .3, y - r, x + r * .3, y - r, tint, .09);
  }
  return (t: number) => {
    for (let j = 0; j < 100; j++) {
      const x = hash(j, seed) * 400 + 4 * sin(t * .5 + j);
      const y = 180 - (hash(j, 9) * 180 + t * (1 + j % 4)) % 180;
      dot(x, y, white, .28 + .24 * sin(t + j));
      if (j % 7 === 0) glow(x, y, 5, tint, .58);
    }
  };
}

// A ribbed petal, lit along the fold. The tips unfold first, the bases stay fixed.
function petal(b: Brush, x: number, y: number, dx: number, dy: number, width: number, tint: Color, bend: number) {
  const length = Math.hypot(dx, dy);
  for (let j = 0; j <= 224; j++) {
    const u = j / 224, f = sin(PI * u), v = f * bend;
    const cx = x + dx * u - dy * v, cy = y + dy * u + dx * v;
    const w = width * f ** .7 * (.6 + .6 * u);
    const wx = -dy / length * w, wy = dx / length * w;
    const col = blend([17, 24, 57], tint, .22 + u * .76);
    b.line(cx - wx, cy - wy, cx, cy, col);
    b.line(cx, cy, cx + wx, cy + wy, blend(col, dark, .39));
    if (j % 15 === 0) b.line(cx - wx, cy - wy, cx + wx, cy + wy, white, .12);
    b.dot(cx + wx, cy + wy, tint, .86);
    b.dot(cx, cy, white, .28 + .52 * u);
  }
}

export const rareBloom: PixelScene = b => {
  const drift = shallows(b, jade, 72);
  for (let i = 0; i < 27; i++) {
    const x = 55 + hash(i, 2) * 290;
    petal(b, x, 178, (x - 200) * .48, -32 - hash(i, 8) * 58, 12, blend(dark, jade, hash(i, 5) * .85), .28);
  }
  return t => {
    drift(t);
    const open = ease((t - 1) / 6), light = ease((t - 5) / 3);
    const x = 200 + sin(t * .58) * 3, y = 126 - ease(t / 4) * 36;
    for (let k = -3; k <= 3; k++) b.line(198 + k, 180, x + k, y, blend(dark, jade, (k + 4) / 8));
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4, tilt = sin(a);
      const dx = (16 + 71 * open) * tilt;
      const dy = -51 + open * (26 + 51 * cos(a));
      petal(b, x, y, dx, dy, 13, j % 2 ? coral : violet, .17 * tilt);
    }
    for (let j = 0; j < 17; j++) {
      const a = j * 2.4;
      const u = x + sin(a) * open * 23, v = y - 14 + 12 * cos(a) * open;
      b.line(x, y, u, v, warm);
      b.oval(u, v, 2, 1, white);
      if (light) b.glow(u, v, 11, warm, light);
    }
    b.glow(x, y - 7, 62, warm, .4 + .68 * light);
    for (let j = 0; j < 40; j++) {
      const p = (t - 5 - hash(j, 44) * 5) / 6;
      if (p > 0) b.dot(x + sin(j) * (18 + 63 * p), y - 16 - p * 80, white, 1 - ease(p));
    }
  };
};

export const hatching: PixelScene = b => {
  const drift = shallows(b, [56, 156, 239], 18);
  return t => {
    drift(t);
    for (const [x, y, r, delay] of [[91, 83, 21, 4], [298, 101, 28, 2.4], [193, 91, 49, 0]]) {
      const open = ease((t - delay - 1) / 4), cy = y + 3 * sin(t * .75 + x);
      for (let j = -5; j <= 5; j++) {
        const a = j * .3, dx = r * sin(a) * (.17 + .81 * open);
        const dy = -r * (.15 + (.68 + .11 * sin(t * 2 + j)) * open * cos(a));
        const x1 = x + dx, y1 = cy + dy;
        petal(b, x, cy + r * .41, dx, dy - r * .41, r * .085, j % 2 ? jade : aqua, .11 * sin(t + j));
        for (let k = -2; k <= 2; k++) {
          const u = x1 + k * r * .056, v = y1 - r * .14 * cos(k * .66 + t * .3);
          b.line(x1, y1, u, v, aqua, .77);
          b.dot(u, v, warm);
        }
        b.oval(x + dx, cy + dy, r * .047, r * .059, aqua);
        const beat = ease((t - delay - 4) / 2) * (.55 + .45 * cos(t * 3 - j * .4));
        b.glow(x + dx, cy + dy, .36 * r, warm, beat * .67);
      }
      b.oval(x, cy + r * .39, r * .31, r * .13, jade);
      for (const d of [-1, 1]) {
        for (let j = -180; j <= 180; j++) {
          const a = j * PI / 360, dy = sin(a);
          const edge = x + d * r * open * (.56 - .43 * dy), u = edge + d * r * cos(a), v = cy + r * dy;
          b.line(edge, v, u, v, cool, .033);
          b.line(mix(edge, u, .83), v, u, v, aqua, .09);
          b.dot(mix(edge, u, .67), v, cool, .41);
          b.dot(u, v, aqua, .84);
          b.dot(edge, v, white, .28 + .35 * open);
          if (j < -36 && j > -98) b.dot(mix(edge, u, .89), v, white, .7);
        }
      }
      b.glint(x, cy + r * .33, warm, 1 + .6 * sin(t * 3));
    }
  };
};

export const nursery: PixelScene = b => {
  const drift = shallows(b, violet, 71);
  for (const d of [-1, 1]) {
    const tint = d < 0 ? aqua : warm;
    for (let j = 0; j < 9; j++) {
      const x = 200 + d * (30 + j * 14);
      petal(b, x, 172, d * (80 - j * 13), -42 - j * 11, 12, blend(dark, tint, .83 - j * .066), d * .26);
    }
  }
  return t => {
    drift(t);
    for (const d of [-1, 1]) {
      const tint = d < 0 ? aqua : warm;
      const p = ease((t - (d < 0 ? .4 : 2.8)) / 3.2);
      for (let j = 0; j < 110; j++) {
        const u = j / 110;
        const x = 200 + d * (123 - 116 * u), y = 50 + u * 36 + 26 * sin(PI * u) + sin(u * 9 + t) * 4;
        b.dot(x, y, tint, .48);
        b.glow(x, y, 8, tint, .62 * exp(-((u - p) ** 2) * 190));
      }
    }
    for (let j = -2; j <= 2; j++) {
      const awake = ease((t - 5.6 - abs(j) * .72) / 2.1);
      const x = 200 + j * 33, y = 113 + 6 * abs(j) - awake * (47 - abs(j) * 12 + sin(t * 2 + j) * 3);
      const col = j % 2 ? warm : aqua;
      for (let k = -3; k <= 3; k++)
        petal(b, x, 144, k * (3 + awake * 4), -36 + abs(k) * 6, 4, col, k * .06);
      for (let i = -3; i <= 3; i++) {
        for (let k = 0; k < 18; k++)
          b.dot(x + i * 2 + sin(k * .28 + t + i) * 2, y + k + 1, col, .63 - k * .023);
      }
      b.oval(x, y, 12, 12, col, .26);
      b.oval(x - 2, y - 4, 8, 8, col, .58);
      for (let k = -12; k <= 12; k++) {
        const h = sqrt(1 - (k / 12) ** 2);
        b.line(x + k, y, x + k, y - h * 13, col, .13 + .19 * sin(1.7 * k) ** 2);
        b.dot(x + k, y - h * 13, white);
      }
      b.glow(x, y, 26, col, .18 + awake * .29);
      b.glint(x - 3, y - 6, white, .75);
    }
  };
};

export const dream: PixelScene = b => {
  b.space(73, [73, 52, 126]);
  b.glow(200, 86, 190, [90, 43, 149], .74);
  const spirals: Point[] = [];
  for (let i = 0; i < 320; i++) {
    const a = i * 2.4, r = sqrt(i / 320);
    spirals.push([r * cos(a) * 163, r * sin(a) * 59]);
  }
  return t => {
    const join = ease((t - 1) / 5);
    for (const [i, [dx, dy]] of spirals.entries()) {
      const wave = cos(t * 2.6 - (1 - join) * (i % 19) * .32);
      const x = 200 + dx, y = 90 + dy + 6 * wave;
      const tint = i % 2 ? aqua : violet;
      b.glow(x, y, 9 + 2 * wave, tint, .5 + .35 * wave);
      b.dot(x, y, white, .69 + .3 * wave);
    }
    // A single luminous ribbon takes shape out of two independent rhythms.
    for (let j = 0; j < 280; j++) {
      const u = j / 279, f = sin(u * PI);
      for (let k = 0; k < 25; k++) {
        const y = 87 + f * (24 * sin(6 * u + t * .66 + k * .06) + (k - 12) * (1.3 + .8 * cos(u * 11 + t)));
        const col = blend(aqua, coral, k / 24);
        b.line(j + 60, y, j + 60, y + 2, col, join * f * (k % 6 ? .12 : .74));
        if (j % 4 === 0 && k % 12 === 0) b.glow(j + 60, y, 16, col, .18 * join * f);
      }
    }
  };
};
