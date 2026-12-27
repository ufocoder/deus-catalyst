import { sailingFamily, wandererScene } from './wanderers';
import { renderPixels } from './pixelScene';
import { digitalFamily } from './octopods';
import { buildDigital, digitalScene } from './digital';
import type { System } from '../world';
import { pixelBrush } from './specimen';
import { scenery } from './scenery';
import { hash } from './noise';

const { sin, PI } = Math;
const gold = '#ffb657',
  pearl = '#fff6cc';

// The sky and textured planets are painted once. Only the foreground moves.
export function animateHorizon(
  c: CanvasRenderingContext2D,
  route: 'wanderers' | 'seeds' | 'digital',
  w: System,
  biology: readonly number[],
) {
  if (route === 'wanderers') return renderPixels(c, sailingFamily(wandererScene(w, biology)));
  const digital = route === 'digital' ? digitalScene(w, biology) : undefined;
  if (digital === 'dialogue') return renderPixels(c, digitalFamily);
  const { sky, globe, halo } = scenery(c, w.terrainSeed);
  const { box, oval, dot } = pixelBrush(c);
  const tint = w.kind === 'icy' ? 'glacier' : w.kind === 'giant' ? 'ember' : 'sea';
  const rand = (i: number) => hash(i, w.terrainSeed);
  const animateScene = digital ? buildDigital(c, digital) : undefined;
  if (!animateScene) sky('sea');
  if (route === 'seeds') {
    globe(76, 158, 95, tint);
    halo(160, 83, 68, '#70dbff55');
    globe(320, 52, 23, 'ember');
  }
  const background = document.createElement('canvas');
  background.width = 400;
  background.height = 180;
  background.getContext('2d')!.drawImage(c.canvas, 0, 0);
  function beacon(x: number, y: number, r: number, color: string) {
    halo(x, y, r, color + 'ac');
    box(x - 2, y, 5, 1, color);
    box(x, y - 2, 1, 5, color);
    dot(x, y, 1, pearl);
  }
  return (t: number) => {
    c.drawImage(background, 0, 0);
    if (animateScene) return animateScene(t);
    for (let i = 0; i < 70; i++) {
      const x = (rand(i) * 400 - t * 3 + 40000) % 400,
        y = rand(201 + i) * 180;
      box(x, y, 1, 1, i % 4 ? '#a4deff88' : pearl);
    }
    if (route !== 'seeds') return;
    const lanes = [-62, 18, -30, 52, -4];
    c.save();
    for (const [i, offset] of lanes.entries()) {
      const f = (t / 13 + (i + 0.5) / lanes.length) % 1;
      const height = (p: number) => 105 + offset * p - 32 * sin(p * PI);
      const x = 117 + f * 240,
        y = height(f);
      c.globalAlpha = Math.min(1, f * 16, (1 - f) * 7);
      for (let j = 2; j <= 10 && j <= f * 240; j++)
        box(x - j, height(f - j / 240), 1, 1, j < 5 ? '#ffbd70aa' : '#ffb57155');
      halo(x, y, 7, '#ff99445c');
      oval(x, y, 2, 1, gold);
      box(x, y, 2, 1, pearl);
      box(x, y, 1, 1, '#45e5ab');
    }
    c.restore();
    beacon(117, 105, 14 + sin(t * 2) * 2, gold);
  };
}
