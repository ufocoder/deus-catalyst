import type { PlanetLife } from '../game/planetLife.ts';

type Sites = PlanetLife['settlements'];
type Canvas = CanvasRenderingContext2D;

function pixel(c: Canvas, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}

function craft(c: Canvas, x: number, y: number, color: string, ship: boolean) {
  pixel(c, x - 5, y - 1, 11, 3, '#09122b');
  pixel(c, x - 2, y - 3, 5, 7, '#09122b');
  for (const sign of [-1, 1]) {
    pixel(c, x + sign * 3 - 1, y, 3, 1, color);
    pixel(c, x + sign * 2 - 1, y - (ship ? -1 : 1), 2, 1, color);
    if (ship) pixel(c, x + sign * 2, y + 3, 1, 2, '#60cfff');
  }
  pixel(c, x - 1, y - 1, 3, 4, color);
  pixel(c, x, y - 2, 1, 3, '#fffbea');
}

// The two hemispheres share the same longitude convention as the terrain sampler.
export function drawSettlements(c: Canvas, radius: number, angle: number, time: number, sites: Sites) {
  const cx = c.canvas.width / 2, cy = c.canvas.height / 2;
  for (const { index, stage, color } of sites) {
    const latitude = [-.34, .27, .49][index];
    const longitude = [-.46, .52, -.29][index] - angle;
    const x = cx + radius * Math.sqrt(1 - latitude ** 2) * Math.sin(longitude) * Math.sign(Math.cos(longitude));
    const y = cy + radius * latitude;
    if (Math.abs(Math.cos(longitude)) > .4) {
      const towers = stage === 'camp' ? 3 : 7;
      const start = x - towers + 1;
      pixel(c, start - 1, y, towers * 2 + 1, 2, '#152039');
      for (let j = 0; j < towers; j++) {
        const h = towers === 3 ? 2 : [3,5,4,8,6,3,4][(j + index * 2) % towers];
        const u = start + j * 2;
        pixel(c, u - 1, y - h, 3, h + 1, '#13192f');
        pixel(c, u, y - h + 1, 1, h - 1, color);
        if (h > 4) pixel(c, u, y - h, 1, 1, Math.sin(time * 3 + j) > 0 ? '#fff' : color);
      }
    }
    if (stage === 'orbit' || stage === 'fleet') {
      const a = time * (.29 + index * .035) + 1.6 + index * 2;
      const r = Math.min(radius + 8 + index * 4, Math.min(cx, cy) - 7);
      craft(c, cx + r * Math.cos(a), cy + r * Math.sin(a), color, stage === 'fleet');
    }
  }
}

export function drawFleet(c: Canvas, x: number, y: number, edge: number, time: number, sites: Sites) {
  for (const { index, stage, color } of sites) {
    if (stage !== 'fleet' && stage !== 'orbit') continue;
    const a = .55 * time + index * 2.1;
    const r = edge + (stage === 'orbit' ? 8 : 17 + Math.sin(.4 * time) * 5);
    const px = x + r * Math.cos(a), py = y + r * Math.sin(a);
    if (stage === 'fleet') craft(c, px, py, color, true);
    else {
      pixel(c, px - 2, py, 5, 1, color);
      pixel(c, px, py - 1, 1, 3, '#fff');
    }
  }
}
