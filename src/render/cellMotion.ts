import { encounterSize as size, shellColor } from './cellBody.ts';
import { ease, light } from './hazardLight.ts';
import { pixelBrush } from './specimen.ts';

const { abs, cos, exp, max, round } = Math;
export type Point = [number, number];
export const step = (t: number, start: number, end: number) => ease((t - start) / (end - start));
export const mix = (a: number, b: number, f: number) => a + (b - a) * f;
export const bell = (offset: number, width: number) => exp(-((offset / width) ** 2));
export const gate = (t: number, a: number, b: number, c: number, d: number) => step(t, a, b) - step(t, c, d);
export const union = (a: number, b: number, k = 10) => max(a, b) + max(0, k - abs(a - b)) ** 2 / (4 * k);

// Signed distances allow the membrane to fold over itself and split in two.
// Reuse the scratch buffer across frames. The gradient gives the rim its lighting.
const depth = new Float32Array(size * size);
export function contour(
  c: CanvasRenderingContext2D,
  palette: string[],
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  phase: number,
  distance: (x: number, y: number) => number,
  thickness = 1.2,
  extentX = rx,
  extentY = ry,
) {
  const x0 = max(0, Math.floor(cx - extentX - 4)),
    x1 = Math.min(size - 1, Math.ceil(cx + extentX + 4));
  const y0 = max(0, Math.floor(cy - extentY - 4)),
    y1 = Math.min(size - 1, Math.ceil(cy + extentY + 4));
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) depth[y * size + x] = distance(x - cx, y - cy);
  for (let y = y0 + 1; y < y1; y++) {
    let from = x0 + 1,
      previous = -1;
    for (let x = x0 + 1; x <= x1; x++) {
      const i = y * size + x,
        d = depth[i];
      let color = -1;
      if (d >= -1.65 && x < x1) {
        const u = (x - cx) / rx,
          v = (y - cy) / ry;
        const lit = (0.55 * (depth[i + 1] - depth[i - 1]) + 0.83 * (depth[i + size] - depth[i - size])) * 0.5;
        color = shellColor(
          d / thickness,
          lit,
          u,
          v,
          0.066 * cos(u * 9 + v * 7 + phase) + ((x + y) & 1 ? 1 : -1) * 0.025,
        );
      }
      if (color !== previous) {
        if (previous >= 0) {
          c.fillStyle = palette[previous];
          c.fillRect(from, y, x - from, 1);
        }
        from = x;
        previous = color;
      }
    }
  }
}

export function motionBrush(c: CanvasRenderingContext2D) {
  const { dot, box } = pixelBrush(c);
  function line([x, y]: Point, [u, v]: Point, color: string, r = 0, alpha = 1) {
    const n = max(1, Math.ceil(max(abs(u - x), abs(v - y))));
    const opacity = c.globalAlpha;
    c.globalAlpha *= alpha;
    for (let i = 0; i <= n; i++) dot(mix(x, u, i / n), mix(y, v, i / n), r, color);
    c.globalAlpha = opacity;
  }
  function link(a: Point, b: Point, p: string[], width = 3) {
    line(a, b, p[0], width + 1);
    line(a, b, p[7], max(0, width - 0.5));
    line(a, b, p[9], max(0, width - 2));
  }
  function mote(x: number, y: number, r: number, alpha: number) {
    if (alpha <= 0) return;
    c.save();
    c.globalAlpha *= alpha;
    light(c, x, y, r * 4.4, '#ff9418', 0.37);
    light(c, x, y, r * 2.6, '#ffad25', 0.41);
    dot(x, y, r, '#e77821');
    dot(x, y - 0.4, r * 0.83, '#ffc539');
    dot(x - 0.65, y - 1, r * 0.55, '#fff5a3');
    box(x - 1, y - 1.6, 1, 1, '#ffffff');
    c.restore();
  }
  function vesicle([x, y]: Point, r: number, p: string[]) {
    dot(x, y, r + 0.86, p[0]);
    dot(x, y, r, p[7]);
    dot(x - 0.63, y - 0.68, r * 0.61, p[9]);
    box(round(x) - 1, round(y) - 1, 1, 1, p[10]);
  }
  return { line, link, mote, vesicle, dot, box };
}
