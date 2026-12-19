import { drawBiome } from '../render/biomes';
import { settlementPlan } from '../game/settlements';
import { silhouette, backdrop, foothold } from './habitat';
import { pixelBrush, type SpecimenState } from './specimen';
import { drawMolecule } from './molecule';
import { drawCell } from './cell';
import { drawAttack } from './cellAttack';
import { drawDivision } from './cellDivision';
import { drawCavity } from './cellTissue';
import {
  attackTurn,
  divisionTurn,
  impulseTurn,
  cavityTurn,
  heartbeatTurn,
  competitionTurn,
  partnerTurn,
} from '../game/cellProfile';
import { drawPartner } from './cellPartner';
import { encounterSize } from './cellBody';
import { drawCompetition } from './cellCompetition';
import { ease, light } from './hazardLight';
import { drawCreature } from './creature';

const encounters: Record<
  number,
  { draw: typeof drawCompetition | 'impulse' | 'rhythm'; caption: string; still: number; fade?: boolean }
> = {
  [divisionTurn]: {
    draw: drawDivision,
    caption: 'Клетка копирует наследственный материал и делится надвое',
    still: 6.7,
    fade: true,
  },
  [competitionTurn]: {
    draw: drawCompetition,
    caption: 'Две группы клеток соперничают за последние частицы пищи',
    still: 6.1,
  },
  [partnerTurn]: {
    draw: drawPartner,
    caption: 'Крупная клетка поглощает мелкую и получает от неё питательные вещества',
    still: 9.2,
  },
  [attackTurn]: {
    draw: drawAttack,
    caption: 'Хищник пытается оторвать крайнюю клетку от колонии',
    still: 5.85,
  },
  [impulseTurn]: {
    draw: 'impulse',
    caption: 'Импульс проходит через колонию, и клетки по очереди сокращаются',
    still: 2.67,
  },
  [cavityTurn]: {
    draw: drawCavity,
    caption: 'Слой клеток образует полость вокруг частиц пищи',
    still: 5.35,
    fade: true,
  },
  [heartbeatTurn]: {
    draw: 'rhythm',
    caption: 'Сокращения передаются от клетки к клетке по краю колонии',
    still: 0.36,
  },
};

export function cellEncounter(p: SpecimenState) {
  if (p.kind === 'cell' && p.cellTurn !== undefined && !p.onRuptureEnd && !p.moment)
    return encounters[p.cellTurn];
}

export function paint(c: CanvasRenderingContext2D, p: SpecimenState, t: number, isolated = false) {
  const { box } = pixelBrush(c);
  const size = c.canvas.width;
  c.clearRect(0, 0, size, size);
  if (!isolated && p.kind === 'cell') {
    light(c, size * 0.36, size * 0.24, size * 0.52, '#146086', 0.41);
    for (let i = 0; i < 110; i++) {
      box(
        ((i * 71) % size) + 2 * Math.sin(t + i),
        ((i * 43) % size) + 3 * Math.cos(t * 0.5 + i),
        1,
        1,
        i % 6 ? '#225077' : '#56a6c1',
      );
    }
    // Keep question animations out of inherited appearance comparisons.
    const encounter = cellEncounter(p);
    if (encounter) {
      if (typeof encounter.draw === 'string') return drawCell(c, p, t, encounter.draw);
      c.save();
      c.scale(size / encounterSize, size / encounterSize);
      encounter.draw(c, p.chemistry, t);
      if (encounter.fade) {
        const phase = t % 10;
        c.globalCompositeOperation = 'destination-out';
        c.globalAlpha = 1 - ease(phase / 0.4) * ease((10 - phase) / 0.48);
        c.fillStyle = '#000';
        c.fillRect(0, 0, encounterSize, encounterSize);
      }
      c.restore();
      return;
    }
  }

  if (p.moment === 'organic') return drawMolecule(c, p, t);
  if (p.kind === 'cell') return drawCell(c, p, t, isolated ? 'isolated' : 'normal');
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
  if (p.portrait) {
    c.fillStyle = '#040b20a8';
    c.fillRect(0, 0, size, size);
  }
  c.drawImage(layer.canvas, 0, 0);
  c.restore();
}
const backgrounds = new WeakMap<CanvasRenderingContext2D, CanvasRenderingContext2D>();
