import { pixelBrush, type SpecimenState } from './specimen';
import { drawMolecule } from './molecule';
import { drawCell } from './cell';
import { drawCreature } from './creature';
export function paint(c: CanvasRenderingContext2D, p: SpecimenState, t: number, isolated = false) {
  const { box } = pixelBrush(c);
  c.clearRect(0, 0, 180, 180);
  if (!isolated)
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
  drawCreature(c, p, t);
}
