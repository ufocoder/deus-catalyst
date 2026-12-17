import { pixelBrush } from './specimen.ts';
import { hash } from './noise.ts';
import { ease, light } from './hazardLight.ts';
const { cos, sin, atan2, hypot, min } = Math;

// The ice caps advance once and stay in place until the event ends.
export function iceFront(elapsed: number) {
  return .98 - .52 * ease(elapsed / 4);
}

// Bend the stream around the star between the current positions of the two planets.
export function debrisPoint(
  cx: number,
  cy: number,
  giant: number[],
  home: number[],
  v: number,
  spread: number,
) {
  const a = atan2(giant[1] - cy, giant[0] - cx);
  const b = atan2(home[1] - cy, home[0] - cx);
  const turn = atan2(sin(b - a), cos(b - a));
  const r0 = hypot(giant[0] - cx, giant[1] - cy);
  const r1 = hypot(home[0] - cx, home[1] - cy);
  const bend = sin(v * Math.PI);
  const angle = a + turn * v + (spread * 0.22 + 0.36 * Math.exp(-turn * turn * 2)) * bend;
  const radius = r0 + (r1 - r0) * v + (22 + spread * 22) * bend;
  return [cx + radius * cos(angle), cy + radius * sin(angle)];
}
export function drawDebris(c: CanvasRenderingContext2D, giant: number[], home: number[], t: number) {
  const { box, dot } = pixelBrush(c);
  const cx = c.canvas.width / 2,
    cy = c.canvas.height / 2;
  c.save();
  for (let i = 0; i < 24; i++) {
    const p = (t / (4 + hash(i, 5) * 1.8) + hash(i, 14)) % 1;
    const point = (v: number) => debrisPoint(cx, cy, giant, home, v, hash(i, 8) - 0.5);
    const [u, v] = point(p);
    const large = i % 4 === 0;
    c.globalAlpha =
      ease((hypot(u - giant[0], v - giant[1]) - 13) / 14) * ease((hypot(u - home[0], v - home[1]) - 10) / 12);
    for (let j = 12; j > 0; j--) {
      const [a, b] = point(Math.max(0, p - j * 0.004));
      box(a, b, large ? 3 : 2, 2, 'rgba(255,154,83,' + (0.45 - 0.035 * j) + ')');
    }
    if (large) {
      light(c, u, v, 13, '#ff6326', 0.47);
      dot(u, v, 4, '#692e27');
      dot(u - 0.7, v + 0.4, 3, '#daa066');
      dot(u + cos(t * 3 + i), v - 1, 2, '#56414d');
      box(u - 2, v + 1, 2, 1, '#ffeda1');
    } else {
      box(u, v, 3, 3, '#fe9853');
      box(u, v + 1, 2, 1, '#fff6b8');
    }
  }
  c.restore();
}

export function drawEscape(c: CanvasRenderingContext2D, r: number, t: number) {
  const { box } = pixelBrush(c);
  const cx = Math.floor(c.canvas.width / 2),
    cy = Math.floor(c.canvas.height / 2);
  c.save();
  light(c, cx - r * 1.9, cy - 15, r * 1.9, '#ff842f', 0.75);
  for (let i = 0; i < 40; i++) {
    const x = cx - r * 2 + ((t * 50 + i * 33) % (r * 1.65)),
      y = cy + (hash(i, 11) * 2 - 1) * r;
    if (hypot(cx - x, cy - y) < r + 11) continue;
    box(x, y, 2 + (i % 8), 1, '#ffc07966');
  }
  c.globalCompositeOperation = 'lighter';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 30; i++) {
      const s = hash(i, 21),
        n = i * 13.4;
      for (let j = 0; j < 90; j++) {
        const v = ((j + t * (8 + 9 * s) + n) % 90) / 90;
        const a = 1.42 * min(1, v * 2.35);
        const x = cx - (r + 2 + s * 6) * cos(a) + Math.max(0, v - 0.4) * r * 4;
        const y =
          cy + side * ((r + 3 + s * 5) * sin(a) + v ** 2 * (35 * s - 28) + sin(v * 14 - 3 * t + n) * v * 5);
        c.globalAlpha = (0.05 + 0.24 * Math.max(0, sin(v * 19 - t * 4 + n)) ** 5) * sin(Math.PI * v);
        box(x, y, 2 + (i % 3), 1, v < 0.3 ? '#ffa36e' : '#69cef9');
      }
    }
    c.globalAlpha = 1;
    light(c, cx - 0.4 * r, cy + side * (r - 2), r * 0.45, '#69ccff', 0.4 + 0.12 * sin(2 * t));
  }
  c.restore();
}
