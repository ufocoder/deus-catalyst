import { colonyFeeding } from './colonyFeeding.ts';
import { vesicleDivision } from './vesicleDivision.ts';
import { drawImpurities, pullCell } from './cellHazards.ts';
import { cellLayout } from './cellLayout.ts';
import { drawCellBody, membrane, type Cell } from './cellBody.ts';
import { cellSignal, drawImpulse, highlightCell } from './cellSignal.ts';
import { type SpecimenState, tau } from './specimen.ts';

export function drawCell(c: CanvasRenderingContext2D, p: SpecimenState, t: number, mode: 'normal' | 'isolated' | 'impulse' | 'rhythm') {
  if (p.moment === 'division') return vesicleDivision(c, p.chemistry, t);
  const { sin, cos } = Math;
  const isolated = mode === 'isolated';
  const progress = Math.min(1, t / 1.2);
  const colony = p.stage === 1;
  const division = p.chemistry[18];
  const layout = p.cellTurn === undefined ? undefined : cellLayout(p.cellTurn);
  const count = layout?.length ?? (colony ? 3 + p.phase : division === 0 ? 2 : division === 2 ? 4 : 1);
  const dense = !!layout && count >= 6;
  const torn = p.hazard === 'tear' ? layout?.findIndex(cell => !cell.core) ?? 0 : -1;
  const signalMode = layout && (mode === 'impulse' || mode === 'rhythm') ? mode : undefined;
  const relayCells: Cell[] | undefined = signalMode === 'impulse' ? [] : undefined;
  const drift = p.hazard === 'tear' ? .08 + .08 * sin(t * .56) : t * .05;
  const turn = signalMode === 'impulse' ? tau / 8 : signalMode === 'rhythm' ? 0 : drift;
  for (let j = 0; j < count; j++) {
    const cell = layout?.[j];
    const core = cell?.core ?? false;
    const angle = (cell?.angle ?? tau * j / count) + turn;
    const signal = signalMode && cellSignal(signalMode, t, j, angle, core);
    let orbit = colony
      ? p.moment === 'colony' ? 62 - 34 * progress : 28
      : count === 1 ? 0 : count === 2 ? 40 : 43;
    if (cell) {
      orbit = cell.orbit - (signal?.pull ?? 0);
      if (count === 3) orbit += 5 * sin(t + j);
      if (p.moment === 'colony' && cell.orbit) orbit += 23 * (1 - progress);
    }
    let x = 90 + cos(angle) * orbit,
      y = 90 + sin(angle) * orbit + sin(t + j) * (dense ? .6 : 2);
    const r = cell?.radius ?? (colony
      ? 22 - p.phase * 2
      : count === 2
        ? 33
        : count === 4
          ? [31, 18, 26, 15][j]
          : division === 1
            ? 46
            : 56);
    if (j === torn) [x, y] = pullCell(c, x, y, r, t);
    const phase = t + j;
    const radius = p.moment === 'shell' ? r * (.35 + .65 * progress) : r * (1 - .2 * (signal?.squeeze ?? 0));
    const base = membrane(p.chemistry, radius, phase, dense);
    const tissue = p.cellTurn !== undefined && p.cellTurn >= 16;
    const roles = p.biology?.[1];
    const stretch = tissue && !core ? (roles === 0 ? .13 : roles === 1 ? .07 * (1 + sin(t * 1.8 + j)) : 0) : 0;
    const edge = stretch ? (a: number) => base(a) * (1 + stretch * cos(2 * (a - angle))) : base;
    const body = { x, y, r: radius, edge, extension: radius * stretch, reinforced: p.reinforced };
    relayCells?.push(body);
    drawCellBody(c, body, p.chemistry, phase, {
      core, dense, isolated, variant: cell?.variant || (p.chemistry[19] === 1 && j % 2 === 0),
    });
    if (signal) highlightCell(c, body, signal.intensity, mode === 'impulse');
    if (p.hazard === 'impurities') drawImpurities(c, x, y, edge, t);
  }
  if (p.cellTurn === 13 || p.cellTurn === 15 || p.cellTurn === 16) {
    colonyFeeding(c, p.chemistry, p.cellTurn, p.biology?.[1], turn, t);
  }
  if (relayCells) drawImpulse(c, relayCells, t);
}
