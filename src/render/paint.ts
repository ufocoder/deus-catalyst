import { victoryLight } from './victory.ts';
import { msg } from '../locales/index.ts';
import { drawBiome } from '../render/biomes';
import { settlementPlan } from '../game/settlements';
import { silhouette, backdrop, foothold } from './habitat';
import { pixelBrush, type SpecimenState } from './specimen';
import { drawMolecule } from './molecule';
import { drawGrowth, growthProgress } from './growth';
import { appearance } from './appearance';
import { drawCell } from './cell';
import { impulseSeconds, rhythmSeconds } from './cellSignal';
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
import { drawCreature, familyGround, showsFamily } from './creature';

type Encounter = {
  draw: typeof drawAttack | 'impulse' | 'rhythm' | 'normal';
  caption: string;
  seconds: number;
  still: number;
  fade?: boolean;
};
const encounters: Record<number, Encounter> = {
  [divisionTurn]: {
    draw: drawDivision,
    seconds: 10,
    caption: msg.paint.replication,
    still: 6.7,
    fade: true,
  },
  [competitionTurn]: {
    draw: drawCompetition,
    seconds: 12,
    caption: msg.paint.competition,
    still: 6.1,
  },
  [partnerTurn]: {
    draw: drawPartner,
    seconds: 12,
    caption: msg.paint.engulfment,
    still: 9.2,
  },
  [attackTurn]: {
    draw: drawAttack,
    seconds: 10,
    caption: msg.paint.predator,
    still: 5.85,
  },
  [impulseTurn]: {
    draw: 'impulse',
    seconds: impulseSeconds,
    caption: msg.paint.pulse,
    still: 2.46,
  },
  [cavityTurn]: {
    draw: drawCavity,
    seconds: 10,
    caption: msg.paint.tissue,
    still: 5.35,
    fade: true,
  },
  [heartbeatTurn]: {
    draw: 'rhythm',
    seconds: rhythmSeconds,
    caption: msg.paint.contractions,
    still: 0.36,
  },
};
const hazards: Record<'impurities' | 'tear', Encounter> = {
  impurities: { draw: 'normal', seconds: 5, still: 2.8, caption: msg.paint.impurities },
  tear: { draw: 'normal', seconds: 7, still: 2.8, caption: msg.paint.separation },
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
    if (p.victory) victoryLight(c, 'cell', 'water', p.home.terrainSeed);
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
      draw(c, p.chemistry, t, p.reinforced);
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
  const progress = p.growth ?? (p.moment === 'growth' ? growthProgress(t) : 4);
  if (isolated) {
    if (progress < 4) return drawGrowth(c, p, progress, t);
    drawCreature(c, p, t);
    return;
  }
  // Keep the landscape on its original grid, but rasterize small bodies at display resolution.
  c.save();
  c.scale(size / 180, size / 180);
  const env = progress < 4 ? appearance(p).env : drawCreature(c, p, t);
  if (progress < 4) {
    drawGrowth(c, p, progress, t);
    if (progress > 3) {
      // Blend only the two foregrounds, leaving the habitat and pixel grid stationary.
      c.save();
      c.globalAlpha = ease(progress - 3);
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = '#000';
      c.fillRect(0, 0, 180, 180);
      c.globalCompositeOperation = 'lighter';
      drawCreature(c, p, t);
      c.restore();
    }
  }
  let layer = backgrounds.get(c);
  if (!layer) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 180;
    layer = canvas.getContext('2d')!;
    backgrounds.set(c, layer);
  }
  backdrop(layer, env, p.home.kind === 'icy', t);
  const plan = settlementPlan(p.home, p.biology, env);
  drawBiome(layer, plan);
  if (p.victory) victoryLight(layer, 'growth', env, p.home.terrainSeed);
  if (plan.snowy) {
    layer.fillStyle = '#d5faffaa';
    for (let i = 0; i < 68; i++) {
      const x = (hash(i, 1) * 180 + t * 5 + 2 * Math.sin(t + i)) % 180;
      const y = (hash(i, 2) * 154 + t * (8 + hash(i, 3) * 8)) % 154;
      layer.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
  }
  if (env === 'land') {
    const ground = showsFamily(p) ? familyGround : silhouette(c).bottom + 1;
    foothold(layer, env, 90, ground, 76, plan.snowy);
  }
  c.globalCompositeOperation = 'destination-over';
  if (p.portrait) {
    c.fillStyle = '#040b20a8';
    c.fillRect(0, 0, 180, 180);
  }
  c.imageSmoothingEnabled = false;
  c.drawImage(layer.canvas, 0, 0);
  c.restore();
}
const backgrounds = new WeakMap<CanvasRenderingContext2D, CanvasRenderingContext2D>();
