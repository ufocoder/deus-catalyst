import type { Appearance } from './appearance';
import { deep, pixelBrush } from './specimen';

const { sin, cos, PI, round } = Math;

// A swept blade with a flexible spine and a contrasting leading edge.
export function blade(c: CanvasRenderingContext2D, look: Appearance, x: number, y: number,
  dx: number, dy: number, width: number, bend: number) {
  const { dot } = pixelBrush(c);
  const { colors: [shade, base, skin, light, tip], pigment } = look;
  const steps = Math.ceil(Math.hypot(dx, dy) + Math.abs(bend) * PI);
  if (!steps) return;
  for (let pass = 0; pass < 3; pass++) {
    for (let j = 0; j <= steps; j++) {
      const u = j / steps, a = x + u * dx, b = y + dy * u + bend * sin(PI * u);
      const r = round(width * sin(PI * u) * (1.3 - .6 * u));
      if (!pass) dot(a, b, r + 1, shade);
      else if (pass === 1) dot(a, b, r, u > .86 ? tip : base);
      else {
        dot(a, b - r * .24, r * .7, u > .85 ? tip : skin);
        dot(a, b - r * .4, r > 5 ? 1 : 0, u > .72 ? pigment : light);
      }
    }
  }
}

export function drawRibbon(c: CanvasRenderingContext2D, look: Appearance, t: number, age: number,
  maturity: number, nerve: boolean, senses: boolean, sense: number, progress: number) {
  const { box, dot, oval } = pixelBrush(c);
  const { colors: [shade, base, skin, light, tip], pigment } = look;
  const span = round(43 + 15 * age);
  const axis = (x: number) => round((8 + 8 * age) * sin(4.5 * x / span + t * 2));
  const fin = maturity * progress;
  for (const side of [-1, 1]) {
    blade(c, look, -span + 4, axis(-span), -5 - 17 * fin, side * (4 + 17 * fin) + 4 * sin(t * 2), 2 + 5 * fin, side * 3);
    for (const pos of [-.42, .48]) {
      const x = round(pos * span);
      const sweep = sin(t * 2 + pos * 3);
      blade(c, look, x, axis(x), -fin * (23 + sweep * 5), side * (9 + fin * (24 + 6 * sweep)),
        2 + 7 * fin, side * 5 * fin);
    }
  }
  for (let x = -span; x <= span; x++) {
    const u = (x + span) / (2 * span), y = axis(x);
    const r = round(progress * (4 + 8 * Math.sqrt(u) + 2 * sin(u * PI)));
    const sail = round(fin * (9 + 3 * cos(u * 35)) * sin(PI * u));
    box(x, y - r - sail - 1, 1, 2 * r + sail + 4, shade);
    box(x, y - r - sail, 1, sail, x % 6 ? base : skin);
    box(x, y - r - sail, 1, 2, light);
    box(x, y - r, 1, 2 * r + 1, base);
    box(x, y - r, 1, r + 3, skin);
    box(x, y - r, 1, 2, light);
    box(x, y + 3, 1, 2, nerve ? pigment : light);
    if (x % 9 === 0 && progress > .36) dot(x, y - r * .5, 2, tip);
  }
  const x = span - 3, y = axis(span);
  const head = Math.min(1, progress * 1.4);
  oval(x, y, head * (13 + 5 * age), head * (13 + 3 * age), shade);
  oval(x, y - 1, head * (12 + 5 * age), head * (11 + 3 * age), skin);
  if (head < .55) return;
  oval(x - 2, y - 7 - 3 * age, 8, 2, light);
  oval(x + 7, y + 6, 6 + 4 * age, 1, shade);
  if (senses) {
    dot(x + 2, y - 1, 5 + 2 * age, pigment);
    dot(x + 2, y - 1, 4 + 2 * age, sense === 0 ? deep : base);
    dot(x + 3, y - 3, 2, tip);
    if (sense !== 0) blade(c, look, x, y - 9, -15, -12 * maturity, 2, -3);
  }
}
