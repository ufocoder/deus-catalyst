import type { Appearance } from './appearance.ts';
import { pixelBrush } from './specimen.ts';

// A ring of mineral valves shelters the soft centre. The three pairs of
// digging feet remain on the ground while the valves open to feed.
export function drawStonebloom(c: CanvasRenderingContext2D, look: Appearance, t: number, growth: number, grip = 0) {
  const { dot, oval, box } = pixelBrush(c);
  const { sin, cos, PI, round } = Math;
  const [ink, shade, rust, amber, pearl] = look.colors;
  const jade = '#48c7ab',
    glow = '#c9ffe1',
    slate = '#344055',
    dark = '#15172e';
  const spread = 0.54 + growth * 0.46;
  const breath = sin(t * 1.65);
  const open = Math.max(grip, 0.5 + 0.5 * sin(t * 1.65 - 0.8));
  const core = round(3 + 2 * breath + grip * 4);
  function stem(x: number, y: number, tx: number, ty: number, r: number) {
    const n = Math.ceil(Math.hypot(tx - x, ty - y));
    for (let pass = 0; pass < 3; pass++)
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        dot(
          x + (tx - x) * u,
          y + (ty - y) * u - pass,
          r * (1 - 0.4 * u) * [1, 0.75, 0.32][pass],
          [dark, slate, jade][pass],
        );
      }
  }
  for (const s of [-1, 1])
    for (let i = 2; i >= 0; i--) {
      const knee = s * (26 + 19 * i) * spread;
      const foot = s * (16 + 25 * i) * spread;
      const y = round((36 - i * 5) * spread + 5);
      stem(s * 11, core + 9, knee, y - 18, 8 * spread);
      stem(knee, y - 18, foot, y, 7 * spread);
      oval(foot, y, 9 * spread, 5 * spread, dark);
      oval(foot, y - 2, 7 * spread, 3 * spread, rust);
      for (const d of [-1, 1]) dot(foot + 4 * d * spread, y + 1, 2, amber);
    }
  oval(0, core + 6, 44 * spread, 21 * spread, ink);
  oval(0, core + 5, 41 * spread, 18 * spread, slate);
  // Fill each plate in horizontal runs. Adjacent runs share the same bevel.
  for (const i of [0, -1, 1, -2, 2, -3, 3]) {
    const a = i * (0.37 + 0.09 * open) * (0.65 + 0.35 * growth);
    const len = (45 + 15 * growth + 4 * cos(i * 2.7)) * spread;
    const tipX = round(sin(a) * len),
      tipY = round(core - cos(a) * len);
    const rootX = round(sin(a) * 17 * spread),
      rootY = core + 9;
    const rows = rootY - tipY;
    for (let j = 0; j <= rows; j++) {
      const u = j / rows;
      const x = round(tipX + (rootX - tipX) * u);
      const y = tipY + j;
      const w = round((2 + 17 * Math.min(1, u * 3.4) * (1 - 0.66 * u ** 2)) * spread);
      box(x - w - 2, y, 2 * w + 5, 1, dark);
      box(x - w, y, 2 * w + 1, 1, shade);
      box(x - w, y, w + 1, 1, rust);
      box(x - w, y, 1 + round(0.3 * w), 1, amber);
      if (u < 0.25) box(x - w, y, 2 * w + 1, 1, u < 0.12 ? pearl : amber);
      if (u > 0.3 && u < 0.61) box(x - 1, y, 2, 1, j % 8 === 0 ? glow : jade);
    }
  }
  const r = round(13 + 9 * spread);
  oval(0, core + 6, r + 3, r - 1, dark);
  oval(0, core + 5, r, r - 3, slate);
  for (let i = 0; i < 6; i++) {
    const a = (PI * i) / 3;
    const x = cos(a) * r * 0.69,
      y = core + 5 + sin(a) * (r - 3) * 0.74;
    oval(x, y, 5, 4, dark);
    oval(x, y - 1, 4, 3, jade);
    dot(x - 1, y - 2, 1, glow);
  }
  oval(0, core + 5, r * 0.5, r * 0.45, ink);
  const gap = round(2 + 4 * open);
  oval(0, core + 5, gap + 1, gap, amber);
  oval(0, core + 5, gap - 1, gap, dark);
  dot(0, core + 4, 2, pearl);
}
