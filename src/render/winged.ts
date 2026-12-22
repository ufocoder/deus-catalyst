import { msg } from '../locales/index.ts';
import type { Appearance } from './appearance';
import type { Specialization } from '../morphology';
import { pixelBrush } from './specimen';

export function drawSpecialist(
  c: CanvasRenderingContext2D,
  t: number,
  form: Specialization,
  look: Appearance,
  grip?: number,
) {
  const { sin, PI } = Math;
  const { box, oval, dot } = pixelBrush(c);
  const beetle = form === msg.forms.armoured,
    dragon = form === msg.forms.fourWinged;
  const insect = dragon || beetle || form === msg.forms.sixLegged;
  const swimmer = form === msg.forms.flipper,
    soaring = form === msg.forms.glider;
  const { colors: [shade, , base, light, tip], pigment: accent } = look;
  const ink = '#060f24';
  function line(x: number, y: number, u: number, v: number, r: number, color: string) {
    const n = Math.ceil(Math.hypot(u - x, v - y));
    for (let i = 0; i <= n; i++) {
      const f = i / (n || 1);
      dot(x + (u - x) * f, y + (v - y) * f, r, color);
    }
  }
  c.translate(0, Math.round(sin(t * (insect ? 3 : 2)) * (dragon ? 5 : insect ? 1 : 4)));
  if (form === msg.forms.balloon) {
    for (let j = -4; j <= 4; j++) {
      const length = 62 - Math.abs(j) * 5;
      for (let i = 0; i < length; i++) {
        const x = j * 7 + sin(t * 2 + i * 0.13 + j) * i * 0.17;
        const curl = (grip ?? 0) * (i / length) ** 2;
        const u = x * (1 - .86 * curl), v = i - 16 * curl;
        dot(u, v, 1, i % 9 ? base : light);
        if (i === length - 1) dot(u, v, 2, accent);
      }
    }
    for (const side of [-1, 1, 0]) {
      const x = side * 29, y = side ? -12 : -23;
      const r = (side ? 22 : 27) + sin(t * 2 + side);
      oval(x, y, r, 35, shade);
      oval(x, y - 2, r - 2, 31, base);
      oval(x - 4, y - 8, r - 8, 24, light);
      oval(x - 8, y - 21, 5, 8, tip);
      for (let j = -2; j <= 2; j++) dot(x + 6 * j, y + 19 - j * j, 2, accent);
    }
    return;
  }
  if (form === msg.forms.lightTrap) {
    for (const side of [-1, 1]) {
      for (let i = 0; i <= 50; i++) {
        const x = side * (13 + i * 0.7 + 5 * sin(i * 0.12 + t));
        const y = -14 - i * 0.75;
        dot(x, y, 1, light);
        if (i === 50) {
          dot(x, y, 6 + sin(t * 4), accent);
          dot(x, y, 3, tip);
        }
      }
      oval(side * 33, 6 + sin(t * 3) * 6, 24, 10, base);
      oval(side * 31, 5 + sin(t * 3) * 6, 20, 4, light);
    }
    oval(0, 7, 36, 35, shade);
    oval(0, 4, 33, 32, base);
    oval(0, 10, 28, 16, light);
    oval(0, 10, 25, 10 + 3 * sin(t * 2), ink);
    for (const side of [-1, 1]) {
      dot(side * 17, -15, 7, ink);
      dot(side * 17, -16, 4, tip);
    }
    return;
  }
  if (form === msg.forms.sail) {
    for (let i = 0; i <= 88; i++) {
      const x = i - 44;
      const h = Math.round((1 - i / 88) * 54 * Math.min(1, i / 16) + 2 * sin(t + i / 8));
      box(x, -h, 1, h + 8, i % 11 < 2 ? light : base);
      box(x, -h, 1, 3, accent);
      for (const side of [-1, 1]) {
        const y = 12 + i * 0.45 + side * i * 0.13 + 4 * sin(t * 3 + i * 0.1);
        dot(7 + i * 0.6, y, i < 50 ? 3 : 2, side > 0 ? light : accent);
      }
    }
    oval(0, 8, 47, 13, shade);
    oval(-3, 5, 44, 9, base);
    oval(-10, 3, 31, 4, light);
    dot(-36, 5, 6, ink);
    dot(-37, 4, 3, tip);
    return;
  }
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    if (insect) {
      for (let j = 0; j < 3; j++) {
        const stride = sin(t * 5 + PI * j + (side * PI) / 2) * (dragon ? 2 : 6);
        const knee = 24 + (j === 1 ? 10 : 0),
          y = -9 + j * 10,
          dy = (j - 1) * 17;
        line(6, y, knee, y + dy, 2, shade);
        line(6, y - 1, knee, y + dy - 1, 1, base);
        line(knee, y + dy, knee + 10, y + dy + stride + (j === 0 ? -14 : 15), 1, light);
        dot(knee, y + dy, 3, accent);
        dot(knee + 10, y + dy + stride + (j === 0 ? -14 : 15), 2, tip);
      }
      const end = 24 + sin(t * 3) * 4;
      line(5, -23, 14, -39, 1, base);
      line(14, -39, end, -46, 1, light);
      dot(end, -46, 2, accent);
    }
    if (!insect || dragon) {
      // Each cross section follows the sweep, camber and taper of one wing.
      for (let pair = dragon ? 1 : 0; pair >= 0; pair--) {
        const beat = sin(t * (soaring ? 1.5 : swimmer ? 3 : dragon ? 10 : 7) + pair * 1.6);
        const span = (swimmer ? 48 : 64) * (soaring ? 1 + beat * 0.04 : 0.85 + 0.15 * beat);
        for (let x = 6; x <= span; x++) {
          const f = x / span;
          const lead = dragon
            ? (pair ? 0 : -14) + f * (pair ? 18 : -22)
            : swimmer
              ? -8 + f * 28
              : -16 - f * 26;
          const top = lead + beat * f * f * (soaring ? 4 : 14);
          const width =
            1 +
            Math.pow(sin(PI * f), 0.62) * (dragon ? 14 : swimmer ? 24 : soaring ? 32 : 42) * (1.2 - 0.5 * f);
          box(x, top, 1, width, shade);
          box(x, top + 1, 1, width * 0.83, base);
          box(x, top + 2, 1, width * 0.47, light);
          box(x, top, 1, 1, tip);
          box(x, top + width * 0.68, 1, 1, light);
          if (f > 0.79 && f < 0.91) box(x, top + 1, 1, width * 0.32, accent);
          if (x % 9 === 0) line(x, top + 2, x - 4, top + width * 0.85, 0, shade);
        }
      }
    }
    if (!insect) {
      line(0, 24, 17, 48, 3, base);
      line(0, 24, 18, 48, 1, light);
    }
    c.restore();
  }
  const segments = dragon ? 10 : 6;
  for (let j = segments; j > 0; j--) {
    const y = 5 + j * (dragon ? 5 : 6),
      r = dragon ? 5 - j * 0.2 : beetle ? 15 : 13 - j;
    oval(0, y, r + 1, 6, ink);
    oval(0, y, r, 5, base);
    oval(-1, y - 2, r * 0.76, 2, j % 3 ? light : accent);
  }
  oval(0, -5, 15, 18, ink);
  oval(0, -5, 13, 16, base);
  oval(-3, -8, 8, 12, light);
  for (const side of [-1, 1]) {
    if (beetle) {
      oval(side * 10, 17, 11, 26, ink);
      oval(side * 10, 16, 10, 25, accent);
      oval(side * 10, 11, 7, 18, shade);
      for (let i = 0; i < 3; i++) dot(side * 10, i * 10, 3, light);
    }
    if (!insect) line(0, -22, side * 6, -39, 2, accent);
  }
  oval(0, -23, 13, 11, shade);
  oval(0, -25, 11, 8, base);
  for (const s of [-1, 1]) {
    dot(s * 9, -26, dragon ? 7 : 5, light);
    dot(s * 9, -26, dragon ? 5 : 4, ink);
    dot(s * 9 - 1, -28, 2, tip);
  }
  if (insect && !dragon && grip !== undefined) {
    for (const side of [-1, 1]) {
      const jaw = side * (11 - grip * 6);
      line(side * 7, -19, jaw, -12, 3, shade);
      line(jaw, -12, jaw * .5, -8, 2, tip);
    }
  }
  dot(0, -10, 4, shade);
  dot(0, -10, 2, accent);
}
