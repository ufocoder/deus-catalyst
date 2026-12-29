import { drawCellBody, membrane } from './cellBody.ts';
import { bell, step } from './cellMotion.ts';
import { highlightCell } from './cellSignal.ts';
import { pixelBrush, tau } from './specimen.ts';

const { sin, cos } = Math;

export function motionFrame(choice: number, t: number) {
  const drifting = choice === 2;
  const travel = step(t, 1, 5.9);
  const turn = choice === 1 ? -.95 * step(t, .8, 3.4) : 0;
  const x = drifting ? 68 + t * 7 : 67 + 45 * travel;
  const y = drifting ? 80 + t * 3 : choice === 1 ? 108 - 39 * travel ** 2 : 90 + 2 * sin(t);
  const ring = Array.from({ length: 8 }, (_, i) => {
    const a = i * tau / 8 + turn;
    const pulse = choice === 0 ? bell(t - .6 - i * .24, .33) + bell(t - 3 - i * .24, .33)
      : choice === 1 && i >= 5 ? bell(t - 1.65, .64) : 0;
    const r = 34 - pulse * 6;
    return { a, pulse, x: x + cos(a) * r, y: y + sin(a) * r };
  });
  return { x, y, ring, drifting, turn };
}

export function paintMotion(c: CanvasRenderingContext2D, chemistry: readonly number[], choice: number, t: number) {
  const frame = motionFrame(choice, t);
  const { dot, box } = pixelBrush(c);
  for (let j = 0; j < 26; j++) {
    const x = (j * 47 + 360 + t * (frame.drifting ? 7 : -13)) % 180;
    const y = (j * 71 + 12 + (frame.drifting ? t * 3 : sin(t + j) * 2)) % 180;
    dot(x, y, j % 3 ? 1 : 2, '#ecbd72');
  }
  for (const [j, node] of frame.ring.entries()) {
    const { x, y, a, pulse } = node;
    for (let k = 0; k < 5; k++) {
      const angle = a + (k - 2) * .46;
      const beat = frame.drifting ? 0 : sin(t * 11 - j * .8 - k * .2);
      for (let d = 0; d < 10; d++) {
        const bend = d * d * .055 * beat;
        box(x + cos(angle) * (12 + d) - bend * sin(angle),
          y + sin(angle) * (12 + d) + bend * cos(angle), 1, 1, '#82c6dc');
      }
    }
    const r = 13.5;
    const base = membrane(chemistry, r, t + j, true);
    const edge = (angle: number) => base(angle) * (1 - .18 * pulse * cos(2 * (angle - a)));
    const cell = { x, y, r, edge, extension: 3 };
    drawCellBody(c, cell, chemistry, t + j, { dense: true });
    highlightCell(c, cell, pulse, false);
  }
  drawCellBody(c, { x: frame.x, y: frame.y, r: 19, edge: membrane(chemistry, 19, t, true) },
    chemistry, t, { dense: true, core: true });
}
