import { pixelBrush, tau } from './specimen.ts';
import { hash } from './noise.ts';
import { ease, light } from './hazardLight.ts';
const { cos, sin, abs } = Math;

export function drawImpurities(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  edge: (a: number) => number,
  t: number,
) {
  const { box, dot } = pixelBrush(c);
  c.save();
  for (let i = 0; i < 9; i++) {
    const v = (t / 5 + hash(i, 10)) % 1,
      a = (tau * (i + 0.22 * sin(t * 0.9 + i))) / 9;
    const d = edge(a) + 4 + 52 * (1 - ease(v * 1.35)) ** 0.9;
    const px = x + cos(a) * d,
      py = y + sin(a) * d;
    c.globalAlpha = ease(v * 6) * (1 - ease((v - 0.86) * 7.2));
    light(c, px, py, 15, '#fc1e8f', 0.42 + 0.2 * sin(t * 4 + i));
    for (let j = 0; j < 3; j++) {
      const b = t * 0.9 + i + (j * tau) / 3;
      dot(px + cos(b) * 3, py + sin(b) * 3, 2, '#ac3879');
      box(px + cos(b) * 3, py + sin(b) * 3, 1, 1, '#ffcee7');
    }
    dot(px, py, 2, '#ff60b9');
    box(px - 1, py - 1, 2, 1, '#ffe9b8');
    if (v > 0.66) {
      const u = ease((v - 0.66) * 4);
      for (let j = -13; j <= 13; j++) {
        const b = a + j * 0.02 * u;
        dot(x + edge(b) * cos(b), y + edge(b) * sin(b), 1, abs(j) > 10 ? '#ffc9ca' : '#fb518f');
      }
      light(c, px - 6 * cos(a), py - 6 * sin(a), 23, '#ff2378', 0.72 * u);
    }
  }
  c.restore();
}

// Pull one outer cell away from its neighbours, stretching the bonds until they snap.
export function pullCell(c: CanvasRenderingContext2D, x: number, y: number, r: number, t: number) {
  const { box, dot } = pixelBrush(c);
  const v = (t / 7 + 0.05) % 1,
    u = ease((v - 0.04) * 3) * (1 - ease((v - 0.78) * 4.6));
  const shift = Math.round(u * 25),
    dr = Math.round(u * (-18 + 5 * sin(2 * t)));
  c.save();
  light(c, x - 4, y, 31, '#fa744c', u * 0.56);
  for (let j = 0; j < 7; j++) {
    const edge = x - r - abs(j - 3),
      yy = y + 4 * (j - 3);
    const torn = u > 0.27 + j * 0.075;
    for (let i = 0; i < shift + 2; i++) {
      const p = i / (shift + 2);
      if (torn && p > 0.08 + 0.13 * hash(j, 3) && p < 0.92 - 0.1 * hash(j, 41)) continue;
      box(
        edge + i,
        yy + dr * p + sin(p * Math.PI) * (torn ? 6 * sin(3 * t + j) : 2 * cos(3 * t + j)),
        1,
        1,
        torn ? '#ff8b66' : '#ffce94',
      );
    }
  }
  for (let i = 0; i < 23; i++) {
    const p = (t * 0.47 + hash(i, 3)) % 1;
    c.globalAlpha = sin(p * Math.PI) * u;
    dot(
      x - r + p * 28,
      y + sin(i) * 10 + (hash(i, 4) - 0.5) * p * 82,
      i % 4 ? 1 : 2,
      i % 3 ? '#ffc572' : '#ff7782',
    );
  }
  c.restore();
  return [x + shift, y + dr];
}
