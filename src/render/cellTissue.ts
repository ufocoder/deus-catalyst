import { cavityTurn } from '../game/cellProfile.ts';
import { cellLayout, foldLayers } from './cellLayout.ts';
import { cellPalette, drawCellBody, encounterSize, membrane } from './cellBody.ts';
import { mix, motionBrush, step, type Point } from './cellMotion.ts';
import { light } from './hazardLight.ts';
import { tau } from './specimen.ts';

const { cos, PI, sin } = Math;
const colony = cellLayout(cavityTurn - 1);
const scale = encounterSize / 180;
const center = encounterSize / 2;

export function cavityFrame(t: number) {
  const b = t * tau / 10;
  const open = step(t, .65, 3.2);
  const close = step(t, 3.45, 6.4);
  const mouth = open - close;
  const turn = .08 * sin(b) + .12 * step(t, 6.4, 9);
  // Concentric arcs keep the lining inside the protective cells as the fold opens.
  const outer = mix(46 * scale, 73, open) + 18 * mouth;
  const cy = center + 2 * sin(b * 2) - 19 * mouth;
  const layers = foldLayers.map(order => {
    const n = order.length;
    const first = colony[order[0]];
    const orbit = first.core ? mix(first.orbit * scale, 35, open) + 21 * mouth : outer;
    const half = PI * (n - 1) / n * (1 - .53 * mouth);
    // Outer neighbours stay in contact. The inner cells elongate along the lining.
    const radius = first.core ? mix(first.radius * scale, 19, open) : orbit * sin(half / (n - 1));
    return order.map((source, i) => {
      const angle = (2 * i / (n - 1) - 1) * half - turn;
      const d = orbit + .65 * sin(3 * angle + b * 2);
      const pos: Point = [center + d * sin(angle), cy + d * cos(angle)];
      return { source, pos, angle, radius, core: colony[source].core };
    });
  });
  return { layers, cy, open, close };
}

export function drawCavity(c: CanvasRenderingContext2D, chemistry: readonly number[], time: number, reinforced = false) {
  const { link, mote } = motionBrush(c);
  const t = time % 10, b = t * tau / 10;
  const { layers, cy, open, close } = cavityFrame(t);
  const lining = layers[1];
  const variant = (source: number) => chemistry[19] === 1 && source % 2 === 0;
  light(c, center, cy, 60, '#2198c6', .22 * close);

  for (const layer of layers) {
    for (const [i, node] of layer.entries()) {
      const previous = layer[(i + layer.length - 1) % layer.length];
      const width = i ? open : step(close, .93, 1);
      if (width > 0) link(previous.pos, node.pos, cellPalette(chemistry[15], node.core, variant(node.source)), 4 * width);
    }
  }

  // Food enters through the opening, then travels only to cells lining the cavity.
  const meals = [
    [0, -2, 9, 3.7, 1], [-8, 8, -6, 2.8, 2], [9, 5, 3, 3.2, 2],
    [7, -11, -4, 2.5, 3], [-9, -9, -12, 2.8, 0],
  ];
  meals.forEach(([u, v, drift, size, index], i) => {
    const fall = step(t, 1.75 + i * .16, 3.55 + i * .17);
    const absorb = step(t, 6.1 + i * .44, 7.5 + i * .44);
    const [px, py] = lining[index].pos;
    const x = mix(center + u + (1 - fall) * drift + 1.5 * cos(b * 2 + i), px, absorb);
    const y = mix(mix(24 + i * 5, cy + v, fall) + 1.5 * sin(b * 2 + i * 3), py, absorb);
    mote(x, y, size * (1 - absorb * .5), step(t, 1.4, 2) * (1 - step(absorb, .75, 1)));
  });

  for (const layer of layers) {
    for (const { source, pos: [x, y], angle, radius: r, core } of layer) {
      const phase = t + source;
      const base = membrane(chemistry, r, phase, true);
      const stretch = core ? .2 * open : 0;
      const edge = (a: number) => base(a) * (1 + stretch * cos(2 * (a + angle)));
      drawCellBody(c, { x, y, r, edge, reinforced, extension: r * stretch }, chemistry, phase, {
        core, dense: true, variant: variant(source),
      });
    }
  }
}
