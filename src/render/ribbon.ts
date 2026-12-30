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
  maturity: number, nerve: boolean, senses: boolean, sense: number, progress: number, arms = false) {
  const { box, dot, oval } = pixelBrush(c);
  const { colors: [shade, base, skin, light, tip], pigment } = look;
  const span = round(43 + 15 * age);
  const axis = (x: number) => round((8 + 8 * age) * sin(4.5 * x / span + t * 2));
  const fin = maturity * progress;
  // Four pairs trail from the moving belly. The nearer tips curl back toward the head.
  if (arms) for (const far of [true, false]) {
    for (let i = 0; i < 4; i++) {
      const root = round(span * (-.27 + .29 * i)) + (far ? -5 : 0);
      const phase = t * 1.65 + i * .85 + (far ? 1.8 : 0);
      const length = fin * ((far ? 36 : 50) + 4 * sin(phase) + i * 2);
      for (let pass = 0; pass < 3; pass++) for (let j = 0; j <= 48; j++) {
        const u = j / 48;
        const curl = Math.max(0, (u - .73) / .27) ** 2;
        const x = root + length * (u * (.21 * i - .58) + .11 * u * sin(phase - u * 4) + .14 * curl);
        const y = axis(root) + 4 + length * (u - .18 * curl);
        const r = round(fin * (4 - 3 * u));
        if (!pass) dot(x, y, r + 1, shade);
        else if (pass === 1) dot(x, y, r, far ? base : skin);
        else if (!far) dot(x + r * .5, y, 0, u > .88 ? tip : light);
      }
    }
  }
  for (const side of [-1, 1]) {
    blade(c, look, -span + 4, axis(-span), -5 - 17 * fin, side * (4 + 17 * fin) + 4 * sin(t * 2), 2 + 5 * fin, side * 3);
    if (!arms || side < 0) for (const pos of [-.42, .48]) {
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
  // Follow the last bend of the neck. The jaw pivots below the eye socket.
  const x = span - 3, y = axis(span);
  const head = Math.min(1, progress * 1.4);
  const tilt = (axis(span) - axis(span - 10)) * .026;
  const length = Math.max(1, round((15 + 8 * age) * head));
  const height = round((12 + 4 * age) * head);
  const breath = .5 + .5 * sin(t * 2.8);
  const level = (i: number) => {
    const neck = Math.max(0, -i / length);
    return round((y + tilt * i) * (1 - neck) + axis(x + i) * neck);
  };
  for (let i = -length; i <= length; i++) {
    const u = i / length;
    const curve = Math.sqrt(Math.max(0, 1 - u * u));
    const top = level(i) - round(height * (u < 0 ? 1 - .15 * u * u : curve * (1 - .35 * u)));
    const chin = level(i) + round(height * (u < 0 ? .86 : curve * (.86 + .07 * u)));
    const jaw = level(i) + round((.39 - .26 * u) * height);
    const gap = u > .25 ? round(breath * 2 * u) : 0;
    box(x + i, top - 1, 1, chin - top + 3 + gap, shade);
    box(x + i, top, 1, chin - top + 1 + gap, base);
    box(x + i, top, 1, Math.min(jaw, chin) - top + 1, skin);
    box(x + i, top, 1, u < 0 ? 2 : Math.max(1, round(3 * curve)), light);
    if (u > .08 && chin > jaw) {
      box(x + i, jaw, 1, 1 + gap, deep);
      box(x + i, jaw + 1 + gap, 1, Math.min(2, chin - jaw), light);
    }
    if (u < -.42 && nerve) box(x + i, level(i) + 3, 1, 2, pigment);
  }
  if (head < .55) return;
  for (let j = 0; j < 2; j++) {
    const root = -round(length * (.64 - .2 * j));
    for (let n = -5; n <= 6; n++) {
      const i = root + round(n * n * .07 + n * .23 + breath);
      box(x + i, level(i) + n, 2, 1, base);
      box(x + i - 1, level(i) + n, 1, 1, light);
    }
  }
  if (senses) {
    const ex = x + 2, ey = level(2) - 4;
    const r = round(head * (4 + 2 * age));
    const h = Math.max(1, round(r * Math.min(1, (1 + cos(1.7 * t)) * 30)));
    oval(ex, ey, r + 2, h + 1, shade);
    oval(ex, ey, r + 1, h, pigment);
    oval(ex + 1, ey, r - 1, h, sense === 0 ? deep : base);
    if (h > 2) {
      dot(ex + 2, ey - 2, 1, tip);
      dot(ex - 1, ey + 2, 0, light);
    }
    const nose = round(length * .77);
    oval(x + nose, level(nose) - 2, 1, 1, shade);
    if (sense !== 0) blade(c, look, x, y - 9, -15, -12 * maturity, 2, -3);
  }
}
