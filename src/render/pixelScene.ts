import { hash, noise } from './noise.ts';
import { ease } from './hazardLight.ts';
import { tau } from './specimen.ts';

export type Point = [number, number];
export type Color = readonly number[];
export type PixelScene = (brush: ReturnType<typeof pixelScene>) => (seconds: number) => void;
const { floor, round, cos, sin, abs, PI, sqrt, min, max, exp, atan2, asin } = Math;
const width = 400,
  height = 180;
export const clamp = (v: number) => min(1, max(0, v));
export const mix = (a: number, b: number, f: number) => a + (b - a) * f;
export const field = (x: number, y: number) =>
  0.48 * noise(x, y) +
  0.26 * noise(x * 2.15, y * 2.15) +
  0.15 * noise(x * 4.3, y * 4.3) +
  0.075 * noise(x * 9, y * 9) +
  0.035 * noise(x * 22, y * 22);
export const white = [255, 251, 222],
  warm = [255, 163, 74],
  cool = [112, 214, 255],
  blue = [78, 144, 236],
  aqua = [134, 255, 219],
  dark = [6, 11, 26];
export const blend = (a: Color, b: Color, f: number) => [
  mix(a[0], b[0], f),
  mix(a[1], b[1], f),
  mix(a[2], b[2], f),
];
// A single rotating terrain and city map keeps the same world recognisable at every distance.
const tw = 400,
  th = 200;
let surface: Uint8ClampedArray | undefined;
function terrain() {
  if (surface) return surface;
  const map = new Uint8ClampedArray(tw * th * 5);
  for (let y = 0; y < th; y++)
    for (let x = 0; x < tw; x++) {
      const lon = (x / tw - 0.5) * tau,
        lat = (y / th - 0.5) * PI,
        a = lon * 2.4 + 7,
        b = lat * 2.85 + 1;
      const e = field(a + field(a, b) * 1.4, b + field(b, a) * 0.75),
        land = e > 0.488;
      const u = lon * 2,
        v = 5 * lat + sin(lon * 4) * 0.37;
      const cloud = ease((field(u + 22 + field(u, v) * 0.56, v + field(u + 9, v) * 2.1) - 0.487) * 6.6);
      let col = land
        ? blend([183, 154, 103], [42, 119, 89], ease((e - 0.489) * 10))
        : e > 0.47
          ? [31, 149, 164]
          : [13, 84, 157];
      if (abs(lat) > 1.12 + 0.4 * e) col = [193, 224, 237];
      const hub = land ? ease((field(8 * a, 10 * b) - 0.47) * 6.3) * ease((0.63 - e) * 13) : 0;
      const i = 5 * (x + y * tw);
      for (let j = 0; j < 3; j++) map[i + j] = mix(col[j], 248, cloud * 0.94);
      map[i + 3] = hub * (43 + max(0, hash(x, y) - 0.67) * 950);
      map[i + 4] = cloud * 18 + (land ? 7 : 0);
    }
  return (surface = map);
}

function pixelScene(data: Uint8ClampedArray) {
  function dot(x: number, y: number, c: Color, p = 1) {
    x = round(x);
    y = round(y);
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    let i = (y * width + x) * 4;
    for (let k = 0; k < 3; k++) data[i + k] = mix(data[i + k], c[k], p);
  }
  function box(x: number, y: number, w: number, h: number, c: Color, p = 1) {
    for (let j = 0; j < round(h); j++) for (let i = 0; i < round(w); i++) dot(x + i, y + j, c, p);
  }
  function line(x: number, y: number, a: number, b: number, c: Color, p = 1) {
    const steps = max(1, Math.ceil(max(abs(a - x), abs(b - y))));
    for (let j = 0; j <= steps; j++) dot(mix(x, a, j / steps), mix(y, b, j / steps), c, p);
  }
  function oval(x: number, y: number, r: number, h: number, c: Color, opacity = 1) {
    for (let j = -floor(h); j <= h; j++) {
      const w = round(r * sqrt(max(0, 1 - (j / h) ** 2)));
      line(x - w, y + j, x + w, y + j, c, opacity);
    }
  }
  function glow(x: number, y: number, r: number, c: Color, p: number, ry = r) {
    for (let j = max(0, floor(y - ry)); j <= min(height - 1, y + ry); j++)
      for (let i = max(0, floor(x - r)); i <= min(width - 1, x + r); i++) {
        let d = ((i - x) / r) ** 2 + ((j - y) / ry) ** 2;
        if (d >= 1) continue;
        const o = (i + j * width) * 4,
          f = p * (1 - sqrt(d)) ** 2.6;
        for (let k = 0; k < 3; k++) data[o + k] += f * c[k];
      }
  }
  function glint(x: number, y: number, col: Color, s = 1) {
    glow(x, y, 9 * s, col, 0.56);
    glow(x, y, 5 * s, col, 1, 1.3);
    glow(x, y, 1.3, col, 0.72, 3 * s);
    dot(x, y, white);
  }
  function sun(x: number, y: number, s: number, p = 1) {
    glow(x, y, 84 * s, warm, 0.59 * p);
    glow(x, y, 32 * s, warm, 0.98 * p);
    glow(x, y, 12 * s, white, 1.25 * p);
    glow(x, y, 38 * s, [255, 213, 147], 0.84 * p, 1.6);
    glow(x, y, 2, white, 0.66 * p, 9 * s);
  }
  function space(seed: number, hue: Color) {
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const h = field(x / 79 + seed, y / 29 + x * 0.009 + seed),
          d = (y + x * 0.28 - 144 + sin(x * 0.022) * 19 + (h - 0.45) * 55) / 31;
        const a = floor(19 * exp(-d * d) * h) / 19;
        const i = (x + y * width) * 4;
        data[i] = 5 + a * hue[0];
        data[i + 1] = 8 + a * hue[1];
        data[i + 2] = 20 + a * hue[2];
        data[i + 3] = 255;
        if (hash(x, y + seed) > 0.998 - a * 0.012)
          dot(x, y, hash(y, x) < 0.2 ? [250, 194, 163] : [191, 211, 255], 0.2 + 0.65 * hash(x + 1, y) ** 3);
      }
  }
  function globe(radius: number, lx: number, ly: number, lz: number, tilt: number) {
    const map = terrain();
    const r = radius,
      points: number[][] = [],
      rot = cos(tilt),
      sl = sin(tilt);
    for (let y = -r; y <= min(r, 180 - r); y++) {
      for (let x = -r; x <= r; x++) {
        const a = x / r,
          b = y / r,
          d = a * a + b * b;
        if (d > 1) continue;
        const z = sqrt(1 - d),
          u = atan2(a * rot + b * sl, z),
          v = asin(max(-1, min(1, b * rot - a * sl)));
        const light = lx * a + ly * b + lz * z,
          day = ease((light + 0.08) * 4) * (0.41 + 0.59 * sqrt(max(0, light)));
        const rim =
          (0.15 + max(0, light)) * exp(-z * 5) * 1.64 + (z < 0.176 ? clamp(light * 1.6 + 0.1) * 0.86 : 0);
        points.push([
          x,
          y,
          (u / tau + 0.5) * tw,
          min(th - 1, floor((v / PI + 0.5) * th)) * tw,
          day,
          rim,
          ease(-light * 3.5) * ease((z - 0.08) * 6),
        ]);
      }
    }
    return (cx: number, cy: number, time: number, cityLights = true) => {
      cx = round(cx);
      cy = round(cy);
      const offset = time * tw * 0.0037;
      for (let x = max(-radius, -cx); x <= min(radius, 399 - cx); x++) {
        const y = sqrt(max(0, r * r - x * x));
        for (const sign of [-1, 1]) {
          const edge = cy + sign * y;
          if (edge > 193 || edge < -14) continue;
          const light = clamp(0.17 + (lx * x) / r + (ly * sign * y) / r);
          const k = round((y / r) * 9);
          for (let j = 0; j <= k; j++)
            dot(cx + x, edge + sign * j, blue, (0.12 + 0.72 * light) * exp((-j * 2.9) / max(1, k)));
        }
      }
      for (const [x, y, u, row, day, rim, night] of points) {
        let px = cx + x,
          py = cy + y;
        if (px < 0 || px >= 400 || py < 0 || py >= 180) continue;
        const idx = (px + py * 400) * 4,
          i = (row + (((floor(u - offset) % tw) + tw) % tw)) * 5;
        const fog = map[i + 4],
          town = cityLights ? map[i + 3] * night : 0;
        data[idx] = 6 + fog * 0.79 + day * map[i] + rim * 72 + town;
        data[idx + 1] = 13 + fog + day * map[i + 1] + rim * 154 + town * 0.66;
        data[idx + 2] = 29 + fog * 1.22 + day * map[i + 2] + rim * 249 + town * 0.28;
      }
    };
  }
  function mountain(y: number, h: number, k: number, colors: Color[]) {
    let prev = 0;
    for (let x = 0; x < 400; x++) {
      const top = round(y + h * (field(x / 47, k) - 0.5)),
        side = top <= prev;
      box(x, top, 1, 180 - top, colors[0]);
      for (let j = 0; j < h * 0.44; j++)
        if (side && noise((x + j * 0.48) / 4, j / 8 + k) > 0.36 + j / h) dot(x, top + j, colors[1]);
      if (top < prev) dot(x, top, colors[2]);
      prev = top;
    }
  }
  function pebble(x: number, y: number, r: number, side: number, icy = false) {
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) {
        const z = 1 - (i * i + j * j) / (r * r);
        if (z < 0) continue;
        dot(
          x + i,
          y + j,
          blend(
            [14, 18, 35],
            icy ? [179, 230, 255] : [241, 211, 169],
            clamp(0.18 + (i / r) * side * 0.84 - (j / r) * 0.32 + sqrt(z) * 0.21 + hash(i, j) * 0.19),
          ),
        );
      }
  }

  return { data, dot, box, line, oval, glow, glint, sun, space, globe, mountain, pebble };
}

// Cache the backdrop separately. One frame buffer belongs to one canvas.
export function renderPixels(c: CanvasRenderingContext2D, init: PixelScene) {
  const frame = c.createImageData(width, height);
  frame.data.fill(255);
  const paint = init(pixelScene(frame.data));
  const base = frame.data.slice();
  return (t: number) => {
    frame.data.set(base);
    paint(t);
    c.putImageData(frame, 0, 0);
  };
}
