import { hash } from './noise.ts';
import { ease } from './hazardLight.ts';
import { tau } from './specimen.ts';
import {
  type PixelScene,
  type Point,
  blend,
  field,
  mix,
  clamp,
  white,
  cool,
  dark,
  aqua,
} from './pixelScene.ts';

const { sin, cos, floor, round, max, min, sqrt, abs, PI } = Math;
const ice = [83, 221, 255],
  honey = [255, 161, 75],
  pearl = [252, 239, 205];
const knots: Point[] = [
  [154, 96],
  [181, 76],
  [203, 91],
  [221, 62],
  [205, 49],
  [181, 76],
  [183, 109],
  [203, 91],
];
const water = [4, 14, 37];

export const firstWord: PixelScene = ({
  data,
  space,
  dot,
  box,
  line,
  oval,
  glow,
  glint,
  mountain,
  pebble,
}) => {
  space(16, [115, 67, 156]);
  for (let y = 0; y < 136; y++) {
    const v = ease(y / 145);
    for (let x = 0; x < 400; x++) {
      const m = field(x / 79, y / 11 + x * 0.008);
      dot(x, y, blend([40, 65, 112], [205, 91, 93], v), v * (0.33 + m));
    }
  }
  glow(246, 129, 223, [243, 115, 74], 0.69, 75);
  pebble(161, 49, 17, 1);
  glow(175, 46, 15, [255, 168, 112], 0.47);
  mountain(119, 74, 11, [
    [84, 43, 78],
    [141, 67, 87],
    [243, 151, 108],
  ]);
  mountain(129, 63, 5, [
    [33, 24, 57],
    [68, 47, 83],
    [157, 81, 104],
  ]);
  return (t) => {
    const u = t % 18,
      travel = 0.5 - 0.5 * cos((t * tau) / 18),
      pulse = ease((u - 8.9) / 1.6) * (1 - ease((u - 14) / 3));
    const x = round(278 + travel * 11),
      y = round(76 - 6 * travel + 2 * sin(t * 0.8));
    // abs gold projection takes shape over the lake.
    glow(x, y, 99, [255, 116, 43], 0.64);
    const rad = 42 + travel * 5 + 1.4 * sin(t * 0.74);
    for (let j = 0; j < 6; j++) {
      const a = (j * tau) / 6 + 0.19 + 0.14 * sin(t * 0.42),
        l = rad + 2 * sin(t + j);
      const pt = (d: number, v: number): Point => [x + d * cos(a) - v * sin(a), y + d * sin(a) + v * cos(a)];
      for (let i = 4; i <= l; i++) {
        const f = i / l,
          h = (6 + f * 7) * sin(f * PI) ** 0.7;
        line(...pt(i, -h), ...pt(i, h), [83, 30, 58], 0.93);
        line(...pt(i, -h), ...pt(i, -h * 0.34), [199, 65, 50], 0.92);
        line(...pt(i, h * 0.77), ...pt(i, h), [230, 87, 46]);
        dot(...pt(i, -h), [255, 226, 154]);
        dot(...pt(i, h), honey);
        if (i % 3 === 0) dot(...pt(i, -h * 0.6), [255, 171, 74]);
      }
      const eye = pt(l * 0.71, 0);
      oval(...eye, 6, 6, [38, 17, 48]);
      oval(...eye, 4, 4, [244, 101, 43]);
      oval(eye[0] - 1, eye[1], 2, 3, pearl);
      dot(eye[0] - 2, eye[1], dark);
      glow(...eye, 14, honey, 0.34 + pulse * 0.45);
    }
    oval(x, y, 13, 13, [255, 147, 59]);
    oval(x, y, 11, 11, [87, 28, 54]);
    oval(x, y, 7, 7, [255, 88, 44]);
    oval(x, y, 4, 5, white);
    glow(x, y, 24, honey, 0.98);
    for (let j = 0; j < rad * 2 + 8; j += 3) {
      const w = sqrt(max(0, (rad + 3) ** 2 - (j - rad - 3) ** 2));
      line(x - w, y - rad - 3 + j, x + w, y - rad - 3 + j, [255, 196, 94], 0.14);
    }
    for (let i = 0; i < 38; i++) {
      const a = tau * hash(i, 3),
        r = rad + 5 + hash(i, 4) * 10;
      dot(x + r * cos(a), y + r * sin(a), honey, 0.38 + 0.36 * cos(t * 1.6 + i));
    }
    // Both species take turns tracing the same constellation.
    const alpha = 1 - ease((u - 15) / 2.8);
    for (let j = 0; j < knots.length - 1; j++) {
      const a = knots[j],
        b = knots[j + 1],
        f = ease((u - 0.35 - j * 1.28) / 1.18),
        c = j % 2 ? honey : ice;
      dot(...a, pearl, 0.65);
      if (f <= 0) continue;
      const tip: Point = [mix(a[0], b[0], f), mix(a[1], b[1], f)];
      line(...a, ...tip, blend(c, white, pulse * 0.68), alpha * 0.85);
      glow(...a, 14, c, 0.71 * alpha);
      glow(...a, 3, white, alpha);
      glow(...tip, 12, c, alpha);
      glow(...tip, 3, white, alpha);
      if (f < 1) {
        const start: Point = j % 2 ? [x - 24, y] : [144, 105];
        line(...start, ...tip, c, 0.24 * sin(PI * f));
        glow(...tip, 8, white, 0.71);
      }
    }
    const light = [255, 229, 182];
    glow(181, 76, 52, light, 0.46 * pulse);
    glow(181, 76, 16, light, 1.18 * pulse);
    glow(181, 76, 54, light, 1.16 * pulse, 1.5);
    glow(181, 76, 1.6, white, 0.91 * pulse, 6.7);
    glow(181, 76, 4.8, white, 0.91 * pulse);
    // Reflection follows the stars and the projected visitor.
    for (let j = 0; j < 48; j++) {
      const brightness = 0.31 + 0.15 * sin(j * 1.65 + t);
      const shift = round(sin(j * 2.73 + t * 1.56) * (1 + j * 0.16) + sin(j * 0.6 - t) * 2);
      for (let i = 0; i < 400; i++) {
        const src = (min(399, max(0, i + shift)) + (131 - round(j * 1.65)) * 400) * 4;
        const dst = (i + (132 + j) * 400) * 4;
        for (let k = 0; k < 3; k++) data[dst + k] = water[k] + data[src + k] * brightness;
      }
      const w = round(hash(j, 3) * 18);
      line(x + shift - w, 132 + j, x + shift + w, 132 + j, honey, 0.15 + 0.14 * sin(t + j * 2));
    }
    for (let i = 0; i < 205; i++) {
      const h = floor(143 + 0.0016 * (i - 73) ** 2 + 9 * field(i / 37, 4));
      box(i, h, 1, 181 - h, dark);
      line(i, h, i, h + 1, [45, 73, 91]);
      dot(i, h, cool, 0.6 * hash(i, 0));
      for (let j = 2; j < 13; j++)
        if (field(i / 13, j / 6) > 0.41 + j * 0.03) dot(i, h + j, [27, 48, 74], 0.8);
    }
    const cx = round(97 - 12 * travel),
      cy = round(86 + 3 * sin(t * 0.69)),
      r = 35 + 6 * travel;
    glow(cx + 19, cy, 81, ice, 0.25);
    // abs foreground observer reaches out as the distant figure answers.
    function arm(i: number) {
      const reach = i === 7,
        f = (i - 3) / 3;
      for (let j = 0; j <= 70; j++) {
        const q = j / 70,
          dx = reach ? mix(cx + 16, 146, q) : cx + f * (14 + q * 43) + q * 8 * sin(q * 6 + t + i * 2);
        const dy = reach
          ? mix(cy + 16, 101, q) + 21 * sin(q * PI) - 5 * q * travel
          : mix(cy + 18, 158 - 4 * abs(f) + 3 * sin(i + t * 0.57), q) +
            3 * sin(q * 5 + i + t * 0.57) * (1 - q);
        const w = 1.1 + 7 * (1 - q) ** 1.17;
        oval(dx, dy, w + 1, w + 1, [4, 13, 31]);
        oval(dx, dy, w, w, [9, 52, 75]);
        oval(dx + w * 0.32, dy - w * 0.3, w * 0.62, w * 0.61, [18, 112, 130]);
        dot(dx + w * 0.68, dy - w * 0.54, ice, 0.7);
        if (j % 3 === 0) dot(dx + w * 0.87, dy - w * 0.25, ice, 0.88);
        if (j % 7 === 0) dot(dx + w * 0.1, dy - 1, aqua);
      }
    }
    for (let i = 0; i < 8; i++) arm(i);
    for (let j = -round(r); j <= r; j++)
      for (let i = -round(r * 1.08); i <= r * 1.08; i++) {
        const a = i / (r * 1.08),
          b = j / r,
          d = a * a + b * b;
        if (d > 1) continue;
        const z = sqrt(1 - d),
          light = clamp(0.24 + a * 0.38 - b * 0.42 + z * 0.13);
        const edge = clamp((0.36 - z) * 3.2) * clamp(0.26 + a * 0.6 - b * 0.54);
        const v = floor((light + 0.08 * hash(i, j)) * 10) / 10;
        const col = blend([5, 14, 36], [23, 154, 169], v);
        dot(cx + i, cy + j, blend(col, [163, 255, 220], edge));
      }
    for (let i = 0; i < 15; i++) {
      const a = PI * 0.56 + i * 0.13;
      oval(
        cx + r * 0.81 * cos(a),
        cy + r * 0.89 * sin(a),
        1.2,
        1.2,
        ice,
        0.58 + 0.33 * cos(t * 0.78 + i * 0.34),
      );
    }
    oval(cx + r * 0.86, cy + 6, 8, 9, [2, 22, 44]);
    oval(cx + r * 0.91, cy + 5, 5, 6, aqua);
    line(cx + r * 0.86, cy + 5, cx + r + 2, cy + 4, dark);
    dot(cx + r * 0.94, cy + 2, white);
    glow(cx + r * 0.91, cy + 4, 11, aqua, 0.45);
    glint(146, 101 - 5 * travel, ice, 0.65 + 0.34 * sin(t * 1.45));
  };
};
