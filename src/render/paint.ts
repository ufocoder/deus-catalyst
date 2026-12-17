import { drawBiome } from '../render/biomes';
import { settlementPlan } from '../game/settlements';
import { silhouette, backdrop, foothold } from './habitat';
import { pixelBrush, type SpecimenState } from './specimen';
import { drawMolecule } from './molecule';
import { drawMedium } from './cellLight';
import { drawCell } from './cell';
import { drawCreature } from './creature';
export function paint(c: CanvasRenderingContext2D, p: SpecimenState, t: number, isolated = false) {
  const { box } = pixelBrush(c);
  c.clearRect(0, 0, 180, 180);
  if (!isolated && p.kind === 'cell' && p.moment !== 'organic') drawMedium(c, t);
  if (!isolated && p.kind === 'cell' && p.moment === 'organic')
    for (let i = 0; i < 115; i++) {
      box(
        (i * 71) % 180,
        (180 + i * 43 - ((t * (1 + (i % 3))) % 180)) % 180,
        1,
        1,
        i % 4 ? '#225077' : '#56a6c1',
      );
    }

  if (p.moment === 'organic') return drawMolecule(c, p, t);
  if (p.kind === 'cell') return drawCell(c, p, t);
  const env = drawCreature(c, p, t);
  if (isolated) return;
  let layer = backgrounds.get(c);
  if (!layer) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 180;
    layer = canvas.getContext('2d')!;
    backgrounds.set(c, layer);
  }
  backdrop(layer, env, p.home.kind === 'icy', t);
  drawBiome(layer, settlementPlan(p.home, p.biology, env));
  if (env === 'land') {
    const { bottom } = silhouette(c);
    foothold(layer, env, 90, bottom + 1, 60);
  }
  c.save();
  c.globalCompositeOperation = 'destination-over';
  c.drawImage(layer.canvas, 0, 0);
  c.restore();
}
const backgrounds = new WeakMap<CanvasRenderingContext2D, CanvasRenderingContext2D>();
