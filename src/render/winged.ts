import type { Specialization } from '../morphology';
import { pixelBrush, type SpecimenState } from './specimen';

export function drawSpecialist(
  c: CanvasRenderingContext2D,
  p: SpecimenState,
  t: number,
  form: Specialization,
) {
  const { sin, PI } = Math;
  const { box, oval, dot } = pixelBrush(c);
  const beetle = form === 'Панцирник',
    dragon = form === 'Четырёхкрыл';
  const insect = dragon || beetle || form === 'Шестиног';
  const swimmer = form === 'Ластокрыл',
    soaring = form === 'Планер';
  const [shade, base, light, tip] =
    p.home.kind === 'icy'
      ? ['#343472', '#6969c9', '#91edfc', '#e5ffff']
      : p.home.kind === 'giant'
        ? ['#622340', '#d15462', '#ffae6c', '#fff0a4']
        : ['#133659', '#187b8d', '#60e6cf', '#dcfff4'];
  const accent = p.chemistry[15] === 1 ? '#ffd367' : '#ff884f';
  const ink = '#060f24';
  function line(x: number, y: number, u: number, v: number, r: number, color: string) {
    const n = Math.ceil(Math.hypot(u - x, v - y));
    for (let i = 0; i <= n; i++) {
      const f = i / (n || 1);
      dot(x + (u - x) * f, y + (v - y) * f, r, color);
    }
  }
  c.translate(0, Math.round(sin(t * (insect ? 3 : 2)) * (dragon ? 5 : insect ? 1 : 4)));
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
  dot(0, -10, 4, shade);
  dot(0, -10, 2, accent);
}
