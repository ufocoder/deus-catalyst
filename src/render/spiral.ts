import type { Appearance } from './appearance';
import { deep, pixelBrush, tau, type SpecimenState } from './specimen';

// A coiled body with a widening outer whorl. Every marking and filament
// follows the same moving centreline, including the mature sensory tip.
export function drawSpiral(c: CanvasRenderingContext2D, p: SpecimenState, look: Appearance, t: number, maturity: number, unfold = 0) {
  const { sin, cos, round } = Math;
  const { dot, oval } = pixelBrush(c);
  const { colors: [shadow, base, skin, light, accent], pigment, env } = look;
  const rim = p.chemistry[15] === 1 ? '#ffbf6a' : accent;
  const nerve = p.stage >= 3 && p.biology[11] >= 0;
  const senses = nerve && p.biology[12] >= 0;
  const curl = .13 * sin(t * 1.55) + .28 * (p.grip ?? 0);
  function point(u: number, side = 0) {
    const angle = .34 + (u - 1) * tau * (1.05 + 1.13 * maturity) + curl * u * u;
    const r = 3 + 19 * u + (25 + 6 * unfold) * u * u - 5 * curl * u;
    const thickness = 3 + 7.5 * u + .5 * u * sin(41 * u - t * 3);
    const radius = r + side * thickness;
    return { x: radius * cos(angle) - 4, y: radius * sin(angle) + 4 };
  }

  if (env !== 'land') {
    for (let i = 0; i < 32; i++) {
      const u = .56 + i * .013;
      const root = point(u, .7), edge = point(u, 1);
      const length = (i % 5 ? 7 : 12 + maturity * 6 + 8 * unfold) * (env === 'air' ? 1.3 : 1);
      for (let j = 0; j <= length; j++) {
        const wave = j * .13 * sin(2.6 * t + i * .55 + j * .14);
        const x = root.x + (edge.x - root.x) * j * .36 - (edge.y - root.y) * wave;
        const y = root.y + (edge.y - root.y) * j * .36 + (edge.x - root.x) * wave;
        dot(x, y, j < 5 || i % 5 === 0 ? 1 : 0, j < 5 ? skin : light);
        if (i % 5 === 0 && j + 1 > length) dot(x, y, 1, rim);
      }
    }
  }

  // Rounded cross sections get wider towards the open end. Layer entire
  // bands at once so that the highlights stay continuous around each bend.
  function band(outer: number, inner: number, color: string) {
    c.beginPath();
    for (const side of [outer, inner]) {
      for (let j = 0; j <= 220; j++) {
        const { x, y } = point(side === outer ? j / 220 : 1 - j / 220, side);
        c.lineTo(round(x), round(y));
      }
    }
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  const core = point(0);
  dot(core.x, core.y, 4, shadow);
  band(1.16, -1.16, shadow);
  band(1, -.96, base);
  band(.96, -.43, skin);
  band(.91, .54, light);
  band(.76, .60, rim);
  band(-.43, -.57, skin);

  for (let i = 1; i < 36; i++) {
    const u = Math.sqrt(i / 36);
    const pulse = sin((29 + p.intellect * .12) * u - 3.2 * t);
    for (let j = -6; j <= 6; j++) {
      const rib = point(u + .00019 * j * j, j / 8);
      dot(rib.x, rib.y, 0, j < 0 ? shadow : j < 4 ? base : skin);
    }
    const cell = point(u - .006, .16);
    dot(cell.x, cell.y, u > .68 ? 2 : 1, base);
    dot(cell.x, cell.y, u > .68 ? 1 : 0, nerve && pulse > .65 ? '#ffffff' : i % 3 ? light : pigment);
  }
  dot(core.x, core.y, 2, pigment);
  const tip = point(1);
  // A fan of paired sensory lobes, aligned across the last segment.
  c.save();
  c.translate(round(tip.x), round(tip.y));
  for (const side of [-1, 1]) {
    const lift = sin(2.4 * t + side * .4) * 2;
    for (let j = 0; j < 17; j++) {
      const u = j / 16, x = side * (5 + j);
      const y = 2 - (13 + 8 * unfold) * u ** 2 + (lift + side * curl * 6) * u;
      const h = round(8 * (1 - u ** 2));
      oval(x, y, 0, h + 1, shadow);
      oval(x, y, 0, h, skin);
      dot(x, y - h, 0, light);
      dot(x, y - h * .55, 0, rim);
      dot(x, y - h * .15, 0, base);
    }
  }
  oval(0, 0, 15, 9, shadow);
  oval(0, -1, 14, 8, base);
  oval(0, -2, 13, 6, skin);
  for (const side of [-1, 1]) {
    const x = side * 8;
    oval(x, 0, 6, 6, shadow);
    oval(x, -1, 5, 5, light);
    if (senses && p.biology[12] === 0) {
      dot(x, 0, 4, deep);
      dot(x + 1, -2, 1, '#ffffff');
      dot(x - 1, 2, 0, rim);
    } else {
      dot(x, 0, 4, base);
      oval(x, 0, 3, 1, pigment);
      if (senses) {
        for (let j = 0; j <= 15; j++) {
          const dx = side * j * .63 + j * sin(t * 2 + j * .15) * .22;
          dot(x + dx, j + 4, j === 15 ? 2 : 1, j === 15 ? pigment : light);
        }
      }
    }
    for (let j = 0; j < 5; j++) dot(side * j, -3 - j, 1, rim);
  }
  oval(0, 5, 3, 1, deep);
  c.restore();
}
