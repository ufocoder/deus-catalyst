import type { MindEvent } from '../game/mindEvents';
import { drawComet } from './comet';
import { pixelBrush } from './specimen';

// The globe and its moons are already drawn. Keep this layer in planet coordinates.
export function drawMindEvent(c: CanvasRenderingContext2D, event: Extract<MindEvent, 'meteor' | 'visitors'>, radius: number, t: number) {
  if (event === 'meteor') {
    drawComet(c, radius, (t % 4) / 4, 'fragments');
    return;
  }
  const { sin, cos, round, floor } = Math;
  const scale = Math.min(c.canvas.width, c.canvas.height) / 160;
  const r = radius / scale;
  c.save();
  c.translate(floor(c.canvas.width / 2), floor(c.canvas.height / 2));
  const { box } = pixelBrush(c, scale);
  if (event === 'visitors') {
    const approach = Math.max(0, 1 - t / 2) ** 3;
    const drift = 17 * sin(t * .62);
    const orbit = Math.min(r + 8 - 2 * cos(t * 2), 74);
    const x = round(-98 * approach + drift);
    const y = round(-Math.sqrt(orbit * orbit - drift * drift) - 25 * approach);
    const pulse = t % 3;
    const flash = pulse < 1.5 && pulse % .5 < .24;
    // Stop at the near intersection of the radial beam and the planet's limb.
    const distance = Math.hypot(x, y);
    const nx = x / distance, ny = y / distance;
    const altitude = distance - r;
    if (t > .8) {
      // The beacon repeats three short flashes, then waits for a reply.
      for (let j = 0; j < altitude; j++) {
        const u = nx * (r + j), v = ny * (r + j);
        box(u - 1, v, 3, 1, flash ? '#72ffed66' : '#72ffed24');
        if (flash) box(u, v, 1, 1, '#e0ffff');
      }
      // The signal spreads along the surface in both directions.
      const angle = Math.atan2(y, x);
      for (let j = 0; j < 3; j++) {
        const f = (t + j * .55) % 1.65 / 1.65;
        c.globalAlpha = 1 - f;
        for (const side of [-1, 1]) {
          const a = angle + side * 9 * f / r;
          box(r * cos(a), r * sin(a), 1, 1, '#acfff4');
        }
      }
      c.globalAlpha = 1;
    }
    c.translate(round(x * scale), round(y * scale));
    // A distant hull with a sunlit rim and a single signal lamp.
    const half = round(r * .09);
    const glow = half * 2 * scale;
    const halo = c.createRadialGradient(0, 0, 0, 0, 0, glow);
    halo.addColorStop(0, flash ? '#75ffffb0' : '#56e5ff66');
    halo.addColorStop(1, '#33bbff00');
    c.fillStyle = halo;
    c.fillRect(-glow, -glow, 2 * glow, 2 * glow);
    // Follow the tangent (-y, x) in whole pixels to keep the narrow rim sharp.
    for (let i = -half; i <= half; i++) {
      const u = round(-ny * i), v = round(nx * i);
      box(u, v - 1, 1, 1, i === half ? '#ffa96b' : '#9dabc5');
      box(u, v, 1, 1, '#12162e');
      if (Math.abs(i) < half) box(u, v + 1, 1, 1, '#243651');
      if (i >= -2 && i < 2) box(u, v - 2, 1, 1, i < 0 ? '#e1fbff' : '#667e9f');
    }
    box(-1, 1, 3, 1, flash ? '#ffffff' : '#4fe7ff');
  }
  c.restore();
}
