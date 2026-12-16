import type { MindEvent } from '../game/mindEvents';
import { drawComet } from './comet';
import { pixelBrush, tau } from './specimen';

// The globe and its moons are already drawn. Keep this layer in planet coordinates.
export function drawMindEvent(c: CanvasRenderingContext2D, event: MindEvent, radius: number, t: number) {
  if (event === 'meteor') {
    drawComet(c, radius, (t % 4) / 4, 'fragments');
    return;
  }
  const { sin, cos, round, floor } = Math;
  const { box, oval, dot } = pixelBrush(c);
  const scale = Math.min(c.canvas.width, c.canvas.height) / 160;
  const r = radius / scale;
  c.save();
  c.translate(floor(c.canvas.width / 2), floor(c.canvas.height / 2));
  c.scale(scale, scale);
  if (event === 'visitors') {
    const approach = Math.max(0, 1 - t / 2) ** 3;
    const x = round(-98 * approach + 17 * sin(t * .62));
    const y = round(-r * .7 - 12 - 25 * approach + 2 * cos(t * 2));
    const pulse = t % 3;
    const flash = pulse < 1.5 && pulse % .5 < .24;
    const target = round(r * .26);
    if (t > .8) {
      // The beacon repeats three short flashes, then waits for a reply.
      for (let j = 0; j < 42; j++) {
        const f = j / 42, w = 1 + 8*f;
        const u = x + (target-x)*f, v = y + (4-y)*f;
        box(u-w, v, w*2, 2, flash ? '#72ffed44' : '#72ffed13');
        if (flash) box(u, v, 1, 2, '#c6ffff');
      }
      for (let j = 0; j < 3; j++) {
        const f = (t + j*.55) % 1.65 / 1.65;
        c.globalAlpha = 1-f;
        for (let a = 0; a < tau; a += .06)
          box(target + 19*f*cos(a), 4 + 8*f*sin(a), 1, 1, '#acfff4');
      }
      c.globalAlpha = 1;
    }
    c.translate(x, y);
    const halo = c.createRadialGradient(0, 1, 1, 0, 1, 33);
    halo.addColorStop(0, '#55ffeec9');
    halo.addColorStop(1, '#33bbff00');
    c.fillStyle = halo;
    c.fillRect(-33, -32, 66, 66);
    // Twin pilots under a faceted canopy.
    oval(0, -3, 13, 11, '#130e35');
    oval(0, -3, 11, 10, '#8affef');
    oval(0, -2, 10, 9, '#155373');
    for (const side of [-1, 1]) {
      const px = side*5;
      oval(px, -5, 3, 4, '#aaffce');
      dot(px+side, -5, 1, '#16113a');
      dot(px-side, -5, 1, '#16113a');
      for (let j = 0; j < 29; j++) {
        const h = round(7 - j*.19), v = round(1 - 8*(j/28)**3);
        box(side*j, v-h, 1, 2*h+3, '#120f34');
        box(side*j, v-h+1, 1, h, '#8065c4');
        box(side*j, v-h+1, 1, 1, '#dfdbff');
        box(side*j, v+1, 1, 2, '#43348a');
        if (j%5 === 2) box(side*j, v, 2, 1, flash ? '#fffbc9' : '#7cfaff');
      }
      dot(28*side, -7, 1, '#ff997a');
    }
    oval(0, 6, 8, 3, '#18153c');
    oval(0, 7, 6, 1, flash ? '#ffffff' : '#4fe7ff');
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
      const ice = event === 'freeze';
      for (let x = -r; x <= r; x++) {
        const edge = round(r*(.35+.12*sin(t)) + 2*sin(x*.32+t*2) + sin(x*1.6));
        for (const side of ice ? [-1,1] : [1]) {
          const y = side * (ice ? edge : edge - r*.48);
          box(x, side < 0 ? -r : y, 1, r-side*y, ice ? '#a9efffc0' : '#067cdcaa');
          box(x, y, 1, 2, ice ? '#eaffff' : '#75faff');
        }
      }
      for (let i = 0; i < 80; i++) {
        const y = ((i*37 + t*14) % (2*r))-r;
        if (ice || y > 3) box(r*sin(i*7)+3*sin(i+t), y, ice ? 1 : 4, 1, '#dcffffac');
      }
    }
  }
  c.restore();
}
