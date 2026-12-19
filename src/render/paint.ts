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
import { hash } from './noise';
import { drawCreature } from './creature';

type Encounter = {
  draw: typeof drawCompetition | 'impulse' | 'rhythm' | 'normal';
  caption: string;
  seconds: number;
  still: number;
  fade?: boolean;
};
const encounters: Record<number, Encounter> = {
  [divisionTurn]: {
    draw: drawDivision,
    seconds: 10,
    caption: 'Клетка копирует наследственный материал и делится надвое',
    still: 6.7,
    fade: true,
  },
  [competitionTurn]: {
    draw: drawCompetition,
    seconds: 12,
    caption: 'Две группы клеток соперничают за последние частицы пищи',
    still: 6.1,
  },
  [partnerTurn]: {
    draw: drawPartner,
    seconds: 12,
    caption: 'Крупная клетка поглощает мелкую и получает от неё питательные вещества',
    still: 9.2,
  },
  [attackTurn]: {
    draw: drawAttack,
    seconds: 10,
    caption: 'Хищник пытается оторвать крайнюю клетку от колонии',
    still: 5.85,
  },
  [impulseTurn]: {
    draw: 'impulse',
    seconds: 6,
    caption: 'Импульс проходит через колонию, и клетки по очереди сокращаются',
    still: 2.67,
  },
  [cavityTurn]: {
    draw: drawCavity,
    seconds: 10,
    caption: 'Слой клеток образует полость вокруг частиц пищи',
    still: 5.35,
    fade: true,
  },
  [heartbeatTurn]: {
    draw: 'rhythm',
    seconds: 4,
    caption: 'Сокращения передаются от клетки к клетке по краю колонии',
    still: 0.36,
  },
};
const hazards: Record<'impurities' | 'tear', Encounter> = {
  impurities: { draw: 'normal', seconds: 5, still: 2.8, caption: 'Вредные примеси оседают на границе клетки' },
  tear: { draw: 'normal', seconds: 7, still: 2.8, caption: 'Клетка отделяется от колонии' },
};

export function cellEncounter(p: SpecimenState) {
  if (p.kind !== 'cell' || p.onRuptureEnd || p.moment) return;
  if (p.hazard === 'impurities' || p.hazard === 'tear') return hazards[p.hazard];
  if (p.cellTurn !== undefined) return encounters[p.cellTurn];
}

export function paint(c: CanvasRenderingContext2D, p: SpecimenState, t: number, isolated = false) {
  const { box } = pixelBrush(c);
  const { width, height } = c.canvas;
  const size = Math.min(width, height);
  c.clearRect(0, 0, width, height);
  if (!isolated && p.kind === 'cell') {
    // Extend the water to the viewport edges while keeping the action in the central square.
    light(c, width / 2 - size * 0.14, height / 2 - size * 0.26, size * 0.52, '#146086', 0.41);
    const particles = 110 * width * height / (size * size);
    for (let i = 0; i < particles; i++) {
      box(
        hash(i, 71) * width + 2 * Math.sin(t + i),
        hash(i, 43) * height + 3 * Math.cos(t * 0.5 + i),
        1,
        1,
        i % 6 ? '#225077' : '#56a6c1',
      );
    }
    // Keep question animations out of inherited appearance comparisons.
    c.save();
    c.translate(Math.round((width - size) / 2), Math.round((height - size) / 2));
    const encounter = cellEncounter(p);
    const draw = encounter?.draw;
    if (typeof draw === 'function') {
      c.scale(size / encounterSize, size / encounterSize);
      draw(c, p.chemistry, t);
      if (encounter?.fade) {
        const phase = t % encounter.seconds;
        c.globalCompositeOperation = 'destination-out';
        c.globalAlpha = 1 - ease(phase / 0.4) * ease((encounter.seconds - phase) / 0.48);
        c.fillStyle = '#000';
        c.resetTransform();
        c.fillRect(0, 0, width, height);
      }
    } else if (p.moment === 'organic') drawMolecule(c, p, t);
    else drawCell(c, p, t, draw ?? 'normal');
    c.restore();
    return;
  }

  if (p.kind === 'cell') return drawCell(c, p, t, 'isolated');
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
