import type { Appearance } from './appearance.ts';
import { pixelBrush } from './specimen.ts';

// Transverse fins on the two sides of the body. The trailing edge lags the
// leading rib, so the membrane flexes all the way to its swept-back tip.
export function drawWingMembranes(c: CanvasRenderingContext2D, look: Appearance, t: number, age: number) {
  const { box, dot } = pixelBrush(c);
  const [ink, base, skin, light, tip] = look.colors;
  const { sin, cos, round, PI } = Math;
  const open = Math.min(1, age * 1.65);
  for (const side of [-1, 1]) {
    const beat = t * 2.15 + side * 0.14;
    const span = round(23 + 31 * open + 23 * age + open * 5 * sin(beat));
    for (let j = 0; j <= span; j++) {
      const u = j / span;
      const flex = u * u * (6 * sin(beat - 2 * u) - 33 * open);
      const front = round(20 - 10 * u + flex + 6 * sin(PI * u));
      const width = round((1 - u ** 1.6) ** 0.72 * (37 + 13 * open + 4 * sin(5 * PI * u)));
      const y = side * j;
      const back = front - width;
      box(back - 1, y, width + 3, 1, ink);
      box(back, y, width + 1, 1, base);
      box(front - width * 0.59, y, round(width * 0.59) + 1, 1, skin);
      box(front - width * 0.17, y, round(width * 0.17) + 1, 1, light);
      for (let rib = 1; rib <= 4; rib++) {
        const f = u / (0.22 + rib * 0.15);
        if (f > 1) continue;
        const x = front - round(width * (0.12 + 0.87 * f ** 1.65));
        box(x - 1, y, 2, 1, ink);
        box(x + 1, y, 1, 1, light);
        if (j === Math.floor(span * (0.22 + rib * 0.15))) dot(x, y, round(2 * open), tip);
      }
      if (u > 0.76) box(front - 1, y, 2, 1, tip);
    }
    // Two flexible streamers trail the base of each fin.
    for (let lobe = 0; lobe < 2; lobe++) {
      const length = (34 + 20 * age - 12 * lobe) * open;
      for (let j = 0; j < length; j++) {
        const u = j / length;
        const y = side * (9 + lobe * 9 + u * (4 + lobe * 16 + 6 * cos(beat - u * 4)));
        const r = (4 - 3 * u) * open;
        dot(-18 - j, y, r, skin);
        dot(-18 - j, y, r * 0.46, u > 0.83 ? tip : light);
      }
    }
  }
}
