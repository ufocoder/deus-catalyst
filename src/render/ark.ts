import { pixelBrush } from './specimen';
import { scenery, type Tint } from './scenery';
import { hash } from './noise';

const { cos, sin, round, PI } = Math;
const planetX = 225, planetY = 89, planetRadius = 58;
const orbitRadius = 78;
// Individual engines are smaller than a pixel. Each light represents a group
// of tugs, paired across the equator so their thrust produces no net torque.
const tugGroups = Array.from({ length: 11 }, (_, i) => {
  const angle = (i - 5) * 0.116;
  return {
    x: round(planetX - orbitRadius * cos(angle)),
    y: planetY + round(orbitRadius * sin(angle)),
    phase: Math.abs(i - 5) * 1.7,
  };
});

// Paint the orbital structure once. The drive plumes and navigation lights are animated separately.
export function buildArk(target: CanvasRenderingContext2D, tint: Tint, seed: number) {
  // A transparent layer keeps moving stars behind both the planet and the machinery.
  const layer = document.createElement('canvas');
  layer.width = 400;
  layer.height = 180;
  const c = layer.getContext('2d')!;
  const { box } = pixelBrush(c);
  const { globe, halo } = scenery(c, seed);
  const orbit = (a: number) => [round(planetX + orbitRadius * cos(a)), round(planetY - 8 + 23 * sin(a) - 8 * cos(a))];
  function rail(front: boolean) {
    for (let j = 0; j <= 320; j++) {
      const [x, y] = orbit((front ? 1 : -1) * PI * j / 320);
      box(x, y + 1, 1, 1, '#090e25');
      box(x, y, 1, 1, front ? '#88e7f6' : '#475579');
    }
  }
  halo(150, planetY, 55, '#277df630');
  rail(false);
  globe(planetX, planetY, planetRadius, tint);
  // Clusters of city lights along the nightside.
  for (let i = 0; i < 13; i++) {
    const a = i * 0.18 - 0.62, r = 30 + 22 * hash(i, seed);
    const x = planetX + r * cos(a), y = planetY + r * sin(a);
    halo(x, y, 7, '#ff902944');
    for (let k = 0; k < 8; k++)
      box(x + hash(i, k) * 9 - 5, y + hash(k, i) * 6 - 3, 1, 1, k % 3 ? '#ffb850' : '#fff3b7');
  }
  rail(true);
  const stations = Array.from({ length: 9 }, (_, i) => orbit(PI * (i + 1) / 10));
  for (const [x, y] of stations) {
    box(x - 1, y - 1, 3, 3, '#24172d');
    box(x, y, 1, 1, '#ffd883');
  }

  const { box: light } = pixelBrush(target);
  const { halo: glow } = scenery(target, seed);
  return (t: number) => {
    target.drawImage(layer, 0, 0);
    target.save();
    target.globalCompositeOperation = 'lighter';
    for (const { x, y, phase } of tugGroups) {
      const power = 0.82 + 0.12 * sin(t * 3 + phase) + 0.06 * cos(t * 5);
      const reach = 10 * power;
      glow(x - 1, y, 8 * power, '#207fff9a');
      glow(x, y, 3, '#51ebffab');
      light(x, y, 1, 1, '#c6ffff');
      for (let j = 1; j < reach; j++) {
        const fade = 1 - j / reach;
        target.globalAlpha = fade * power;
        light(x - j, y, 1, 1, '#6beaff');
        target.globalAlpha *= fade;
        light(x - j, y - 1, 1, 3, '#144cff');
      }
      target.globalAlpha = 1;
    }
    for (const [j, [x, y]] of stations.entries()) {
      const pulse = 0.5 + 0.5 * sin(j - t * 2);
      glow(x, y, 4 + 3 * pulse, '#f97a27ab');
      light(x, y, 1, 1, '#ffd897');
      if (pulse > 0.8) {
        target.globalAlpha = (pulse - 0.8) * 4;
        light(x - 3, y, 7, 1, '#ffd28a88');
        light(x, y - 2, 1, 5, '#fff5cb99');
        target.globalAlpha = 1;
      }
    }
    target.restore();
  };
}
