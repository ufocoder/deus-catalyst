import { hash } from './noise';
import { scenery } from './scenery';
import { pixelBrush } from './specimen';

// Keep the water on its own layer. Rupture and evolution comparisons sample
// the isolated specimen and must never pick up drifting particles.
export function drawMedium(c: CanvasRenderingContext2D, t: number) {
  const { halo } = scenery(c, 0);
  const { box } = pixelBrush(c);
  c.save();
  box(0, 0, 180, 180, '#050c23');
  halo(52, 29, 114, '#1887a8');
  halo(132, 124, 81, '#463470b0');
  halo(84, 88, 85, '#246ac4ac');

  // Shafts of light spread out as they descend.
  for (let i = 0; i < 9; i++) {
    const x = 14 + i * 8 + 4 * Math.sin(t * 0.35 + i);
    const width = 2 + hash(i, 2) * 11;
    const beam = c.createLinearGradient(x, 0, x + width, -width * (x / 74));
    beam.addColorStop(0, '#80ffff00');
    beam.addColorStop(0.45, i % 3 ? '#80ffff12' : '#80ffff32');
    beam.addColorStop(1, '#80ffff00');
    c.fillStyle = beam;
    c.fillRect(0, 0, 180, 180);
  }
  const shade = c.createLinearGradient(0, 30, 0, 165);
  shade.addColorStop(0, '#080d2c00');
  shade.addColorStop(1, '#080d2cdb');
  c.fillStyle = shade;
  c.fillRect(0, 0, 180, 180);

  for (let i = 0; i < 210; i++) {
    const depth = hash(i, 3);
    const x = hash(i, 4) * 180 + 4 * Math.sin(t * 0.4 + i);
    const y = (180 + hash(i, 5) * 180 - ((t * (1 + depth * 4)) % 180)) % 180;
    const warm = i % 5 === 0;
    if (i % 7 === 0) {
      halo(x, y, 4 + depth * 10, warm ? '#ff946754' : '#5bdfff58');
      if (depth > 0.4) continue;
    }
    box(x, y, 1, 1, depth < 0.7 ? '#83e7ff67' : warm ? '#ffca85' : '#b2ffff');
  }
  // Fade into the surrounding screen even when the canvas is letterboxed.
  const mask = c.createRadialGradient(90, 90, 58, 90, 90, 90);
  mask.addColorStop(0, '#000');
  mask.addColorStop(1, '#0000');
  c.globalCompositeOperation = 'destination-in';
  c.fillStyle = mask;
  c.fillRect(0, 0, 180, 180);
  c.restore();
}
