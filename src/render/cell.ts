import { drawImpurities, pullCell } from './cellHazards';
import { cellStage } from '../game/cellProfile';
import { drawCellBody, membrane } from './cellBody';
import { bell } from './cellMotion';
import { light } from './hazardLight';
import { type SpecimenState, tau } from './specimen';

const cellLayouts = [
  { ring: 1, inner: 0, orbit: 0, radius: 52 },
  { ring: 3, inner: 0, orbit: 42, radius: 25 },
  { ring: 6, inner: 0, orbit: 39, radius: 17 },
  { ring: 8, inner: 1, orbit: 44, radius: 15 },
  { ring: 10, inner: 4, orbit: 52, radius: 14 },
];

export function drawCell(c: CanvasRenderingContext2D, p: SpecimenState, t: number, mode: 'normal' | 'isolated' | 'impulse' | 'rhythm') {
  const { sin, cos } = Math;
  const isolated = mode === 'isolated';
  const progress = Math.min(1, t / 1.2);
  const colony = p.stage === 1;
  const division = p.chemistry[18];
  const layout = p.cellTurn === undefined ? undefined : cellLayouts[cellStage(p.cellTurn)];
  const inner = layout?.inner ?? 0;
  const count = layout ? layout.ring + inner : colony ? 3 + p.phase : division === 0 ? 2 : division === 2 ? 4 : 1;
  const dense = layout && layout.ring >= 6;
  const mineral = p.chemistry[15] === 1;
  const turn = p.hazard === 'tear' ? .08 + .08 * sin(t * .56) : t * .05;
  const contraction = (angle: number) => mode === 'rhythm' ? (.5 + .5 * cos(angle - t * 1.8)) ** 4 : 0;
  if (dense) {
    // Keep a narrow band of contact visible between neighbouring cells.
    c.beginPath();
    for (let j = p.hazard === 'tear' ? 1 : 0; j < layout.ring; j++) {
      const a = turn + tau * j / layout.ring;
      const orbit = layout.orbit - 8 * contraction(a);
      c.lineTo(90 + cos(a) * orbit, 90 + sin(a) * orbit);
    }
    if (p.hazard !== 'tear') c.closePath();
    c.strokeStyle = mineral ? '#714050' : '#216773';
    c.lineWidth = 6;
    c.stroke();
  }
  for (let j = 0; j < count; j++) {
    const core = j < inner;
    const angle = (tau * (core ? j : j - inner)) / (core ? inner : count - inner) + turn;
    let orbit = colony
      ? p.moment === 'colony' ? 62 - 34 * progress : 28
      : (count === 1 ? 0 : count === 2 ? 40 : 43) * (p.moment === 'division' ? progress : 1);
    if (layout) {
      orbit = core ? (inner === 1 ? 0 : 20) : layout.orbit - 8 * contraction(angle);
      if (layout.ring === 3) orbit += 5 * sin(t + j);
      if (p.moment === 'colony') orbit += 23 * (1 - progress);
    }
    let x = 90 + cos(angle) * orbit,
      y = 90 + sin(angle) * orbit + sin(t + j) * (dense ? .6 : 2);
    const r = core ? (inner === 1 ? 22 : 12) : layout?.radius ?? (colony
      ? 22 - p.phase * 2
      : count === 2
        ? 33
        : count === 4
          ? [31, 18, 26, 15][j]
          : division === 1
            ? 46
            : 56);
    if (p.hazard === 'tear' && j === inner) [x, y] = pullCell(c, x, y, r, t);
    const phase = t + j;
    // The signal travels across the existing colony. Each cell contracts just after it lights up.
    const delay = t % 6 - 2.7 - (x - 90) / 30;
    const wave = core ? 0 : contraction(angle);
    const pulse = mode === 'impulse' ? bell(delay, .42) : wave * .55;
    const squeeze = mode === 'impulse' ? bell(delay - .24, .38) : wave;
    const radius = p.moment === 'shell' ? r * (.35 + .65 * progress) : r * (1 - .1 * squeeze);
    const edge = membrane(p.chemistry, radius, phase, dense);
    drawCellBody(c, { x, y, r: radius, edge }, p.chemistry, phase, {
      core, dense, isolated, variant: p.chemistry[19] === 1 && j % 2 === 0,
    });
    if (pulse > .005) light(c, x, y, r * 1.65, '#7cefff', pulse * .85);
    if (p.hazard === 'impurities') drawImpurities(c, x, y, edge, t);
  }
}
