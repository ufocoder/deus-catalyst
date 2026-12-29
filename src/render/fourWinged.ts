import { pixelBrush, tau } from './specimen.ts';

const ink = '#170f2b', dark = '#632039', red = '#b43831', orange = '#ef6836';
const gold = '#ffb74c', cream = '#fff0a7', mint = '#b4faaf', jade = '#39caba';
const { round, sin, cos, PI } = Math;

export function drawFourWinged(c: CanvasRenderingContext2D, seconds: number, growth: number, age: number) {
  const { box, oval } = pixelBrush(c);
  // Six wing beats and two sweeps of the abdomen per five-second loop.
  const t = (seconds % 5) * tau / 5;
  function line(x: number, y: number, endX: number, endY: number, r: number, color: string) {
    const steps = Math.ceil(Math.hypot(endX - x, endY - y)) || 1;
    for (let i = 0; i <= steps; i++) {
      box(x + (endX - x) * i / steps - r, y + (endY - y) * i / steps - r, 2 * r + 1, 2 * r + 1, color);
    }
  }

  function wing(side: number, lower: boolean) {
    const phase = 6 * t - (lower ? 1.14 : 0);
    const beat = sin(phase);
    const span = round((lower ? 51 : 62) * (.87 + .13 * cos(phase)) * (.5 + .5 * growth));
    const drop = (lower ? 28 : -32) + beat * (lower ? 13 : 17);
    for (let i = 0; i <= span; i++) {
      const u = i / span;
      const x = side * (4 + i);
      const y = (lower ? 1 : -8) + drop * u - (lower ? 4 : 9) * sin(PI * u) + 4 * u * u * sin(phase - u * 1.1);
      const w = round(2 + (lower ? 14 : 20) * sin(PI * u) ** .69 * (1 + .12 * beat));
      box(x, y, 1, w + 1, ink);
      if (w < 4) continue;
      box(x, y + 1, 1, w - 2, red);
      box(x, y + 1, 1, w * .69, orange);
      box(x, y + 1, 1, w * .38, gold);
      box(x, y + 1, 1, 1, cream);
      if (u > .24 && u < .91) box(x, y + w * .65, 1, 1, dark);
      if (u > .2 && u < .7 && round(u * 36) % 7 === 0) line(x, y + 2, x - 3 * side, y + w * .64, 0, red);

      // The eyespot follows the local width of the moving membrane.
      const d = (u - .77) / .13;
      if (Math.abs(d) >= 1) continue;
      const r = round(w * .41 * Math.sqrt(1 - d * d)), middle = y + w * .48;
      box(x, middle - r, 1, 2 * r + 1, dark);
      if (r >= 2) box(x, middle - r + 1, 1, 2 * r - 1, jade);
      if (r > 3) box(x, middle - r + 2, 1, r - 1, cream);
    }
  }

  c.translate(round(3 * sin(t)), round(3 * sin(2 * t) + sin(6 * t)));
  const segments = 8 + round(4 * age);
  for (let j = segments; j > 0; j--) {
    const u = j / segments;
    const x = round(14 * u * u * sin(2 * t - 2 * u));
    const y = 5 + j * 4 - round(3 * u * u * cos(2 * t - 2 * u));
    const w = round(5 - 3 * u);
    if (j === segments) {
      for (const side of [-1, 1]) {
        line(x, y, x + side * 5, y + 7, 2, ink);
        line(x, y, x + side * 5, y + 7, 1, gold);
        oval(x + side * 5, y + 7, 2, 2, mint);
      }
    }
    oval(x, y, w + 1, 4, ink);
    oval(x, y, w, 3, red);
    oval(x, y - 1, w, 2, orange);
    box(x - 1, y - 2, 3, 2, j % 3 ? gold : mint);
  }

  for (const side of [-1, 1]) {
    wing(side, true);
    wing(side, false);
    const sway = round(3 * sin(2 * t + side));
    for (const color of [ink, gold]) {
      const r = color === ink ? 2 : 1;
      line(5 * side, -4, 18 * side, 5 + sway, r, color);
      line(18 * side, 5 + sway, 12 * side, 18 + sway, r, color);
    }
    oval(12 * side, 18 + sway, 3, 3, ink);
    oval(12 * side, 18 + sway, 2, 2, orange);
    for (const d of [-1, 1]) line(12 * side, 19 + sway, 12 * side + 3 * d, 23 + sway, 0, cream);
    const x = side * (16 + round(2 * sin(t * 2)));
    line(5 * side, -22, x, -36, 1, ink);
    line(5 * side, -22, x, -36, 0, gold);
    oval(x, -36, 2, 3, mint);
  }

  oval(0, -3, 10, 16, ink);
  oval(0, -4, 8, 14, red);
  oval(0, -6, 7, 11, orange);
  for (let i = 0; i < 3; i++) {
    for (const side of [-1, 1]) line(0, 4 - 4 * i, 5 * side, 1 - 4 * i, 0, i === 2 ? cream : gold);
  }
  oval(0, -19, 14, 10, ink);
  oval(0, -20, 12, 8, orange);
  oval(0, -23, 6, 4, gold);
  for (const side of [-1, 1]) {
    const x = 9 * side;
    oval(x, -20, 6, 7, ink);
    oval(x, -20, 5, 6, gold);
    if (cos(t + .5) > .988) box(x - 4, -20, 9, 2, ink);
    else {
      oval(x, -20, 4, 5, ink);
      oval(x, -18, 3, 2, jade);
      box(x - 2, -23, 3, 3, cream);
    }
  }
  oval(0, -15, 4, 4, dark);
  oval(0, -16, 3, 2, mint);
}
