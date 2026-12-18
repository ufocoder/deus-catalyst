import { ease } from './hazardLight.ts';
import { hash } from './noise.ts';
import {
  type Color,
  type PixelScene,
  type Point,
  blend,
  clamp,
  white,
  warm,
  dark,
  field,
} from './pixelScene.ts';

const { sin, cos, round, floor, PI, max, min, exp, hypot } = Math;
const ink = [3, 6, 16],
  steel = [65, 94, 130],
  iron = [25, 38, 61],
  brass = [197, 95, 41],
  ice = [80, 211, 255];
function pod(
  b: Parameters<PixelScene>[0],
  x: number,
  y: number,
  r: number,
  a: number,
  f: number,
  t: number,
  litColor: Color,
) {
  const { line, dot, glow, glint, oval } = b;
  const p = (u: number, v: number): Point => [
    x + r * (u * cos(a) - v * sin(a)),
    y + r * (v * cos(a) + u * sin(a)),
  ];
  for (let k = 0; k < 6; k++) {
    const angle = (2 * PI * k) / 6 + 0.1 + 0.034 * t;
    const leaf = (u: number, v: number): Point => {
      const width =
        (u < 0.22 ? 1.5 : 6 + min(1, (u - 0.22) * 3) * 5 - max(0, u - 0.88) * 27) * (0.33 + 0.67 * f);
      const d = 10 + u * (8 + 21 * f);
      const q = angle + 0.19 * (1 - f) * u;
      return p((d * cos(q) - v * width * sin(q)) * 0.84, d * sin(q) + v * width * cos(q));
    };
    for (let i = 0; i <= 85; i++) {
      const u = i / 85;
      line(...leaf(u, -1), ...leaf(u, 1), ink);
      line(
        ...leaf(u, -0.84),
        ...leaf(u, 0.87),
        i % 13 < 2 ? steel : blend([21, 31, 67], litColor, 0.08 + 0.26 * u + 0.17 * cos(angle * 2)),
      );
      dot(...leaf(u, -1), white, 0.82);
      dot(...leaf(u, 1), litColor);
      dot(...leaf(u, 0), litColor, 0.79);
    }
    for (let m of [-1, 1]) {
      line(...leaf(1, m), ...leaf(1, 0), steel);
      line(...leaf(0.24, m), ...leaf(0.24, 0), brass);
      dot(...leaf(1, m), white);
    }
    glow(...leaf(0.99, 0), 7 * r, litColor, 0.42 * f);
  }
  for (let [w, c] of [
    [14, ink],
    [13, steel],
    [11, iron],
    [9, ink],
    [7, litColor],
    [5, ink],
  ] as const)
    oval(x, y, w * r * 0.84, w * r, c);
  for (let i = 0; i < 8; i++) dot(...p(8 * cos((i * PI) / 4), 10 * sin((i * PI) / 4)), warm);
  glow(x, y, 22 * r, litColor, f * 0.9);
  glint(x, y, litColor, r * f * 1.42 + 0.1);
}
export const nextGeneration: PixelScene = (b) => {
  const { space, sun, dot, line, glow, oval } = b;
  space(5, [115, 48, 105]);
  sun(169, 40, 0.87, 0.82);
  // A thin eclipsed rim behind an asteroid foundry.
  for (let y = -66; y < 67; y++)
    for (let x = -66; x < 67; x++) {
      const d = hypot(x, y);
      if (d <= 66)
        dot(
          254 + x,
          47 + y,
          blend([12, 12, 32], [86, 42, 76], clamp(0.24 - (x + y) * 0.006 + field(x / 46, y / 18) * 0.5)),
        );
      if (d > 64.6 && d < 66.4) dot(254 + x, 47 + y, warm, clamp(-x / 66));
    }
  glow(189, 44, 74, warm, 0.69);
  for (let i = 0; i < 400; i++) {
    const h = round(126 + (i - 221) ** 2 * 0.001 + 28 * (field(i / 37, 4) - 0.51));
    for (let j = h; j < 180; j++) {
      let f = field(i / 19, j / 15);
      const p = clamp(0.72 * f + 0.19 * hash(i, j) - 0.018 * (j - h));
      dot(i, j, blend(ink, [161, 77, 91], floor(9 * p) / 9));
    }
    dot(i, h, warm, 0.89);
  }
  for (let x = 123; x < 285; x++) {
    const h = 4 + floor(13 * hash(floor(x / 7), 4));
    line(x, 123 - h, x, 137, ink);
    dot(x, 123 - h, steel);
    if (x % 6 < 3) dot(x, 120, warm);
  }
  return (t) => {
    const wake = ease((t - 2) / 2.5),
      open = ease((t - 4) / 5),
      lift = ease((t - 3) / 6),
      drift = ease((t - 9) / 6);
    const x = 239 + 44 * drift,
      y = 101 - 23 * lift - 22 * drift;
    for (let s of [-1, 1]) {
      const elbow = 239 + s * (37 + open * 10),
        h = 93 + open * 23,
        tip = 239 + s * (17 + open * 34),
        ty = 98 + 3 * sin(t) + open * 18;
      for (let i = -3; i <= 3; i++) {
        line(239 + s * 23 + i, 125, elbow + i, h, i === 2 ? warm : iron);
        line(elbow, h + i, tip, ty + i, i === -3 ? white : steel);
      }
      oval(elbow, h, 5, 5, dark);
      oval(elbow, h, 3, 3, brass);
      dot(elbow, h, white);
      glow(tip, ty, 16, ice, (1 - wake) * (0.91 + 0.15 * cos(t * 4)));
    }
    pod(b, 127 + 7 * sin(t * 0.24), 81 - 10 * drift, 1.22, -0.13, 1, t, ice);
    pod(b, x, y, 0.81 + 0.09 * open, -0.33 * lift, open, t + 2, warm);
    glow(x, y, 45, warm, wake * (1 - 0.5 * open));
    glow(x, y, 94, white, exp(-(((t - 4) / 0.85) ** 2)), 1.6);
    for (let i = 0; i < 5; i++) {
      const u = i / 4;
      glow(152 + u * 61, 120, 7, warm, 0.76 * exp(-(((t - 1.6 - u * 1.2) / 0.39) ** 2)));
    }
  };
};
