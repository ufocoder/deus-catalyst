import type { MindEvent } from '../game/mindEvents';
import { drawComet } from './comet';
import { pixelBrush, tau } from './specimen';

// The globe and its moons are already drawn. Keep this layer in planet coordinates.
export function drawMindEvent(c: CanvasRenderingContext2D, event: Exclude<MindEvent, 'freeze'>, radius: number, t: number) {
  if (event === 'meteor') {
    drawComet(c, radius, (t % 4) / 4, 'fragments');
    return;
  }
  const { sin, cos, round, floor } = Math;
  const { box, dot } = pixelBrush(c);
  const scale = Math.min(c.canvas.width, c.canvas.height) / 160;
  const r = radius / scale;
  c.save();
  c.translate(floor(c.canvas.width / 2), floor(c.canvas.height / 2));
  c.scale(scale, scale);
  if (event === 'visitors') {
    const approach = Math.max(0, 1 - t / 2) ** 3;
    const x = round(-98 * approach + 17 * sin(t * .62));
    const y = round(-Math.min(r + 8, 63) - 25 * approach + 2 * cos(t * 2));
    const pulse = t % 3;
    const flash = pulse < 1.5 && pulse % .5 < .24;
    const target = round(r * .26);
    if (t > .8) {
      // The beacon repeats three short flashes, then waits for a reply.
      for (let j = 0; j < 42; j++) {
        const f = j / 42, w = 1 + 2*f;
        const u = x + (target-x)*f, v = y + (4-y)*f;
        box(u-w, v, w*2, 2, flash ? '#72ffed44' : '#72ffed13');
        if (flash) box(u, v, 1, 2, '#c6ffff');
      }
      for (let j = 0; j < 3; j++) {
        const f = (t + j*.55) % 1.65 / 1.65;
        c.globalAlpha = 1-f;
        for (let a = 0; a < tau; a += .06)
          box(target + 7*f*cos(a), 4 + 3*f*sin(a), 1, 1, '#acfff4');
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
    box(-half, -1, 2 * half + 1, 2, '#12162e');
    box(1 - half, 1, 2 * half - 1, 1, '#243651');
    box(-half, -1, 2 * half, 1, '#9dabc5');
    box(-2, -2, 4, 1, '#667e9f');
    box(-2, -2, 2, 1, '#e1fbff');
    box(half, -1, 1, 1, '#ffa96b');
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
      for (let x = -r; x <= r; x++) {
        const edge = round(r*(.35+.12*sin(t)) + 2*sin(x*.32+t*2) + sin(x*1.6));
        const y = edge - r*.48;
        box(x, y, 1, r-y, '#067cdcaa');
        box(x, y, 1, 2, '#75faff');
      }
      for (let i = 0; i < 80; i++) {
        const y = ((i*37 + t*14) % (2*r))-r;
        if (y > 3) box(r*sin(i*7)+3*sin(i+t), y, 4, 1, '#dcffffac');
      }
    }
  }
  c.restore();
}
