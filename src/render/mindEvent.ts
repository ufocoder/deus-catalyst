import type { MindEvent } from '../game/mindEvents';
import { drawComet } from './comet';
import { hash } from './noise';
import { pixelBrush, tau } from './specimen';

// The globe and its moons are already drawn. Keep this layer in planet coordinates.
export function drawMindEvent(c: CanvasRenderingContext2D, event: Exclude<MindEvent, 'freeze'>, radius: number, t: number) {
  if (event === 'meteor') {
    drawComet(c, radius, (t % 4) / 4, 'fragments');
    return;
  }
  const { sin, cos, round, floor, PI } = Math;
  const { box, dot } = pixelBrush(c);
  const scale = Math.min(c.canvas.width, c.canvas.height) / 160;
  const r = radius / scale;
  c.save();
  c.translate(floor(c.canvas.width / 2), floor(c.canvas.height / 2));
  c.scale(scale, scale);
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
    c.translate(x, y);
    // A distant hull with a sunlit rim and a single signal lamp.
    const half = round(r * .09);
    const glow = half * 2;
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
  } else {
    c.beginPath();
    c.arc(0, 0, r, 0, tau);
    c.clip();
    if (event === 'vortex') {
      for (let j = 0; j < 4; j++) {
        for (let i = 0; i < r; i += .25) {
          const a = i*.12 + j*tau/4 - t;
          dot(cos(a)*i, sin(a)*i*.62, round(1+i*.06), '#fbe5ff80');
        }
      }
      dot(0, 0, 5, '#533474');
    } else {
      // Separate rain bands drift around the globe above the rising seas.
      for (let band = 0; band < 4; band++) {
        const x = r * .8 * sin(t * .22 + 1.7 * band);
        const y = r * (band - 1.5) * .36;
        for (let i = 0; i < 22; i++) {
          const phase = (hash(i, band) + t * (1.1 + .6 * hash(i, 9))) % 1;
          const dx = (hash(i + 8, band) - .5) * r * .65;
          const dy = (phase - .5) * r * .35;
          c.globalAlpha = .72 * sin(PI * phase);
          box(x + dx - dy * .4, y + dy, 1, 2, '#d6faff');
          box(x + dx - dy * .4 - 1, y + dy + 2, 1, 1, '#75ceff');
        }
      }
    }
  }
  c.restore();
}
