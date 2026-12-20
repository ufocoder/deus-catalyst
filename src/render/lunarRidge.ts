import { hash, noise } from './noise.ts';
import { ease } from './hazardLight.ts';
import {
  aqua,
  blend,
  clamp,
  cool,
  dark,
  warm,
  white,
  type Color,
  type PixelScene,
  type Point,
} from './pixelScene.ts';

const { sin, cos, sqrt, round, abs } = Math;
const ink = [9, 11, 30],
  steel = [60, 69, 106],
  enamel = [150, 178, 202],
  copper = [212, 93, 42];
type Brush = Parameters<PixelScene>[0];

function explorer(b: Brush, x: number, y: number, scale: number, t: number, scout: boolean) {
  const { oval, box, dot, line, glint, glow } = b;
  const point = (u: number, v: number): Point => [x + scale * u, y + scale * v];
  const plate = (u: number, v: number, w: number, h: number, color: Color) =>
    box(...point(u, v), scale * w, scale * h, color);
  const joint = (u: number, v: number, r: number) => {
    oval(...point(u, v), r * scale, r * scale, ink);
    oval(...point(u, v), r * 0.76 * scale, r * 0.76 * scale, steel);
    oval(...point(u, v), r * 0.47 * scale, r * 0.47 * scale, dark);
    line(...point(u - 1, v - r * 0.68), ...point(u + 1, v - r * 0.68), enamel);
    dot(...point(u + 1, v), warm);
  };
  // Pairs of pistons run under the armour. The blue edge faces the planet.
  const link = (u: number, v: number, a: number, d: number, r: number) => {
    const angle = Math.atan2(d - v, a - u);
    for (let i = -r; i <= r; i += 0.55) {
      const offset = sin(angle) * i,
        drop = -cos(angle) * i;
      const col = abs(i) > r - 0.6 ? ink : i < -0.6 ? steel : i < 1 ? enamel : white;
      line(...point(u + offset, v + drop), ...point(a + offset, d + drop), col);
    }
  };
  const accent = scout ? copper : enamel;
  const raise = scout ? ease((t - 1.6) / 2) * (1 - ease((t - 6.3) / 1.7)) : 0;
  // Rear arm rotates at the shoulder and elbow to point at the rising world.
  const elbow: Point = [10 + 6 * raise, -24 - 8 * raise];
  const wrist: Point = [14 + 12 * raise, -15 - 28 * raise];
  link(7, -34, ...elbow, 3);
  link(...elbow, ...wrist, 3);
  joint(...elbow, 3);
  joint(...wrist, 2.4);
  line(...point(...wrist), ...point(wrist[0] + 2 + 3 * raise, wrist[1] + 3 - 7 * raise), white);
  for (const sign of [1, -1]) {
    const hip = sign * 5,
      knee = sign * 6 + 2,
      foot = sign * 8;
    link(hip, -22, knee, -13, 4);
    link(knee, -12, foot, -4, 4);
    plate(foot - 3, -11, 5, 6, accent);
    plate(foot - 3, -10, 2, 6, steel);
    joint(knee, -13, 3.8);
    plate(foot - 4, -4, 12, 4, ink);
    plate(foot - 3, -4, 8, 2, steel);
    plate(foot + 4, -3, 3, 1, warm);
  }
  plate(-8, -27, 15, 7, ink);
  for (let j = 0; j < 3; j++) plate(-5, -27 + j * 2, 11, 1, steel);
  plate(-14, -38, 7, 15, ink);
  plate(-13, -37, 4, 11, steel);
  for (let i = 0; i < 4; i++) plate(-13, -35 + 2 * i, 3, 1, i < 3 ? cool : copper);
  for (let i = 0; i < 14; i++) {
    const width = round(8 + 2 * sin(i * 0.27));
    plate(-width, -41 + i, width * 2, 1, ink);
    plate(-width + 1, -41 + i, width * 2 - 3, 1, i < 3 ? enamel : i < 10 ? steel : ink);
    plate(width - 4, -41 + i, 3, 1, i < 9 ? accent : steel);
  }
  plate(-2, -37, 9, 6, dark);
  plate(-1, -36, 7, 2, scout ? aqua : warm);
  for (let i = 0; i < 3; i++) plate(i * 2 - 1, -32, 1, 2, steel);
  link(-8, -35, -10, -26, 3.6);
  link(-10, -26, -6, -17, 3.4);
  joint(-10, -26, 3.2);
  joint(-8, -36, 5);
  plate(-12, -40, 8, 3, accent);
  plate(-7, -18, 4, 4, ink);
  for (let j = 0; j < 3; j++) plate(-7 + j * 2, -16, 1, 3, enamel);
  // Pivot the optical housing around its neck without moving the feet.
  const look = ease((t - (scout ? 0.25 : 1.4)) / 2.2);
  const angle = -0.07 - 0.29 * look + 0.035 * sin(2 * t);
  const head = (u: number, v: number): Point =>
    point(1 + cos(angle) * u - sin(angle) * v, -51 + sin(angle) * u + cos(angle) * v);
  line(...head(-8, -6), ...head(-12, -18), enamel);
  glint(...head(-12, -18), warm, 0.84 + 0.2 * sin(t * 4));
  for (let j = -13; j <= 13; j += 0.55) {
    const f = j / 13,
      width = 15 * sqrt(1 - abs(f) ** 2.7);
    for (let i = -width; i <= width; i += 0.55) {
      const k = i / (width + 0.01);
      const light = clamp(0.42 - 0.46 * f + 0.32 * k + 0.18 * cos(f * 3));
      let col = blend(steel, enamel, light);
      if (f > 0.55 || k < -0.88) col = ink;
      if (f < -0.76 || k > 0.9) col = white;
      if (f > -0.71 && f < -0.51) col = scout ? copper : steel;
      if (k > -0.18 + 0.19 * f * f && f > -0.46 && f < 0.45) {
        col = blend(dark, [41, 94, 135], clamp(0.5 - f * 1.6 + k * 0.32));
        if (f > 0.14) col = dark;
      }
      dot(...head(i, j), col);
    }
  }
  const blink = 1 - ease(abs(t - (scout ? 4.8 : 5.7)) / 0.22);
  for (const u of [4, 11]) {
    oval(...head(u, -0.5), scale * 1.5, scale * (2.5 - blink * 2), aqua);
    glow(...head(u, 0), scale * 6, cool, 0.65);
  }
  const [a, d] = head(-8, 1);
  oval(a, d, 6 * scale, 6 * scale, ink);
  oval(a, d, 5 * scale, 5 * scale, steel);
  oval(a, d, 3 * scale, 3 * scale, accent);
  glint(a, d, scout ? warm : cool, 0.54);
  line(...head(-3, 6), ...head(10, 6), enamel);
  for (let j = 0; j < 4; j++) line(...head(3 + j * 2, 8), ...head(3 + j * 2, 10), steel);
}

export const heirs: PixelScene = (b) => {
  const { space, globe, mountain, glow, sun, dot, line, oval } = b;
  space(47, [128, 57, 155]);
  const home = globe(47, 0.83, -0.47, 0.05, -0.3);
  glow(253, 69, 117, cool, 0.53);
  glow(198, 126, 207, [246, 81, 102], 0.92, 84);
  // Cache the broken basalt ledge and its illuminated facets.
  const rocks: [number, number, Color][] = [];
  for (let x = 0; x < 400; x++) {
    const y0 = round(142 + 8 * (noise(x / 26, 1) - 0.5) + 3 * noise(x / 6, 2) + 0.002 * (x - 140) ** 2);
    for (let y = y0; y < 180; y++) {
      const n = noise(x * 0.21 - y * 0.4, y * 0.63) + 0.25 * hash(x, y);
      const power = clamp((1 - (y - y0) / 26) * (n - 0.31) * 1.3);
      rocks.push([x, y, blend(ink, y === y0 ? [254, 180, 112] : [158, 95, 134], power)]);
    }
  }
  return (t) => {
    home(248, 66 - 11 * ease(t / 8), t);
    sun(195, 109, 0.84);
    mountain(116, 65, 8, [
      [58, 35, 74],
      [134, 70, 100],
      [251, 141, 118],
    ]);
    mountain(140, 46, 5, [[26, 22, 54], [70, 48, 84], warm]);
    for (const [x, y, col] of rocks) dot(x, y, col);
    for (let i = 0; i < 65; i++) {
      const x = 55 + hash(i, 6) * 197,
        y = 148 + hash(i, 7) * 26,
        r = hash(i, 15) * 4;
      oval(x, y, r, 1 + r * 0.45, ink);
      line(x, y - r * 0.4, x + r * 0.6, y - r * 0.5, steel);
    }
    oval(116, 148, 34, 4, ink, 0.84);
    oval(164, 150, 22, 3, ink, 0.84);
    explorer(b, 121, 147, 1.39, t, false);
    explorer(b, 173, 149, 0.94, t, true);
    glow(196, 106, 65, warm, 0.6, 12);
  };
};
