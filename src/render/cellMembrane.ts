import { hash } from './noise';
import { scenery } from './scenery';
import { pixelBrush, tau } from './specimen';

export function drawMembrane(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  t: number,
  edge: (angle: number) => number,
  rim: string,
  lining: string,
  sealed: boolean,
  mineral: boolean,
  dark: boolean,
) {
  const { cos, sin, round } = Math;
  const { dot, box } = pixelBrush(c);
  const { halo } = scenery(c, 0);
  const shell = new Path2D();
  const steps = r > 30 ? 144 : 72;
  for (let i = 0; i < steps; i++) {
    const a = (tau * i) / steps;
    const d = edge(a);
    shell.lineTo(x + d * cos(a), y + d * sin(a));
  }
  shell.closePath();

  c.save();
  c.lineJoin = 'round';
  const width = r * (sealed ? 0.18 : mineral ? 0.11 : 0.08);
  function stroke(size: number, color: string | CanvasGradient) {
    c.lineWidth = size;
    c.strokeStyle = color;
    c.stroke(shell);
  }
  stroke(width * 2.4, rim + '16');
  stroke(width + 2, '#061531ce');

  // A cool reflection along the far wall shows through the shaded interior.
  const fluid = c.createRadialGradient(x, y, 0, x, y, r * 1.08);
  fluid.addColorStop(0, mineral ? '#311c48eb' : '#081540ed');
  fluid.addColorStop(0.61, mineral ? '#51275be3' : dark ? '#192153ef' : '#134573e0');
  fluid.addColorStop(0.84, mineral ? '#a84a69dc' : '#2784a6db');
  fluid.addColorStop(1, '#06132fe8');
  c.fillStyle = fluid;
  c.fill(shell);
  c.save();
  c.clip(shell);
  halo(x - r * 0.48, y - r * 0.73, r * 1.04, mineral ? '#ffb077c2' : '#72faffcc');
  halo(x + r * 0.27, y + r * 0.62, r * 0.95, '#080d34cf');
  halo(x, y, r * 0.72, '#096ada5a');

  // Dim vesicles behind the strands, with a bright lip on the lit side.
  for (let i = 0; i < r * 1.7; i++) {
    const a = i * 2.4 + t * 0.05;
    const d = r * (0.32 + hash(i, 17) * 0.61);
    const px = x + d * cos(a),
      py = y + d * sin(a);
    if (i % 5 === 0 && r > 25) {
      const size = round(r * (0.03 + 0.08 * hash(i, 8)));
      dot(px, py, size, '#030f353f');
      dot(px, py - 1, size - 1, rim + '24');
      box(px - size / 2, py - size, size, 1, '#cefbff65');
    } else box(px, py, 1, 1, i % 3 ? '#c1faff54' : '#ffba905e');
  }
  stroke(width * 2.5, lining + '65');
  stroke(width * 2.1, '#0f183c77');
  c.restore();

  const light = c.createLinearGradient(x - r * 0.45, y - r * 0.8, x + r * 0.5, y + r);
  light.addColorStop(0, '#fffdd5');
  light.addColorStop(0.21, rim);
  light.addColorStop(0.58, mineral ? '#c6514b' : '#326bb5');
  light.addColorStop(0.82, '#281e4e');
  light.addColorStop(1, rim);
  stroke(width, light);
  stroke(Math.max(1, width * 0.48), '#1f155374');
  stroke(1, rim + 'bf');

  for (let i = 0; i < steps; i++) {
    const a = (tau * i) / steps;
    const d = edge(a);
    const glint = cos(a + 2.13) + 0.28 * sin(7 * a + t * 0.6);
    const px = x + cos(a) * (d + width * 0.45),
      py = y + sin(a) * (d + width * 0.45);
    if (glint > 0.96 && i % 5 === 0) halo(px, py, r * 0.23, rim + '84');
    box(px, py, 1, 1, glint > 0.76 ? '#fffcec' : rim + 'b8');
    if (r > 30 && glint > 0.74) {
      box(x + cos(a) * (d - width * 1.4), y + sin(a) * (d - width * 1.4), 2, 1, '#fffde5b0');
    }
  }
  c.restore();
}
