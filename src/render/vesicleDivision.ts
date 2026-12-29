import { cellPalette, genome } from './cellBody.ts';
import { contour, mix, step, union } from './cellMotion.ts';
import { light } from './hazardLight.ts';
import { pixelBrush } from './specimen.ts';

// Schematic fatty-acid vesicle. A continuous tube narrows between lobes.
// No genetic replication here: pre-existing strands partition unevenly.
export function vesicleDivision(c: CanvasRenderingContext2D, chemistry: readonly number[], t: number) {
  const flow = chemistry[18] === 2;
  const palette = cellPalette(chemistry);
  const stretch = step(t, 0, 1.65);
  const pinch = step(t, 1.15, 2.85);
  const drift = step(t, 2.65, 4.25);
  const radius = mix(44, flow ? 17 : 32, stretch);
  const spacing = stretch * (flow ? 36 : 65) + drift * (flow ? 5 : 18);
  const lobes = (flow ? [.83, 1.12, .95, .72] : [1, 1]).map((weight, i, all) => ({
    x: (i - (all.length - 1) / 2) * spacing,
    y: drift * Math.sin(i * 4 + t) * (flow ? 9 : 4),
    r: radius * mix(1, weight, stretch),
  }));
  const neck = radius * (1 - pinch);
  const end = lobes[lobes.length - 1].x;
  light(c, 90, 90, 85, palette[8], .18);
  contour(c, palette, 90, 90, 70, radius, t, (x, y) => {
    let depth = -Infinity;
    for (const lobe of lobes) {
      depth = Math.max(depth, lobe.r - Math.hypot(x - lobe.x, y - lobe.y));
    }
    if (pinch === 1) return depth;
    const tube = neck - Math.hypot(Math.max(0, Math.abs(x) - end), y);
    return union(depth, tube, Math.max(.01, 12 * stretch * (1 - pinch)));
  }, 1, 85, 49);
  const { dot } = pixelBrush(c);
  lobes.forEach(({ x, y, r }, i) => {
    const cx = 90 + x, cy = 90 + y;
    if (!flow || i === 1 || i === 2) {
      const offset = (i % 2 ? 1 : -1) * (1 - stretch);
      genome(c, { x: cx + 9 * offset, y: cy + 14 * offset, r: Math.min(31, r) }, t + i, false, false, .49);
    }
    if (flow && i === 3) return;
    for (let j = 0; j < 3; j++) {
      const a = i + j * 2.1 + t * .3;
      dot(cx + Math.cos(a) * r * .57, cy + Math.sin(a) * r * .57, r > 20 ? 2 : 1, palette[9]);
    }
  });
}
