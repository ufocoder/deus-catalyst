import type { Cell } from './cellBody.ts';
import { bell, gate, mix, step, type Point } from './cellMotion.ts';
import { light } from './hazardLight.ts';
import { pixelBrush, tau } from './specimen.ts';

export const impulseSeconds = 4.2;
export const rhythmSeconds = 4;

// In the two-layer colony turned by 45°, these neighbours form a continuous
// path from the left edge through the inner layer. The far edge stays still.
const relay = [7, 1, 2, 3];
const hop = .72;
const arrival = .68;

export function cellSignal(mode: 'impulse' | 'rhythm', t: number, index: number, angle: number, core: boolean) {
  if (mode === 'impulse') {
    const order = relay.indexOf(index);
    if (order < 0) return;
    const delay = t % impulseSeconds - arrival - order * hop;
    return { intensity: bell(delay, .26), squeeze: bell(delay - .18, .27), pull: 0 };
  }
  // The leading edge lights up just before the outer layer pulls inward.
  // The inner layer follows with a smaller, delayed displacement.
  const phase = angle - tau * t / rhythmSeconds + (core ? .21 : 0);
  const crest = (offset: number) => (.5 + .5 * Math.cos(phase + offset)) ** 7;
  const squeeze = crest(.25);
  return { intensity: crest(0) * (core ? .42 : 1), squeeze: squeeze * (core ? .6 : 1),
    pull: squeeze * (core ? 6 : 12) };
}

export function highlightCell(c: CanvasRenderingContext2D, cell: Cell, intensity: number, impulse: boolean) {
  if (intensity < .02) return;
  const { x, y, r, edge } = cell;
  const color = impulse ? '#ffc847' : '#46edff';
  light(c, x, y, r * 2.1, color, .76 * intensity);
  const { box } = pixelBrush(c);
  c.save();
  c.globalAlpha *= intensity;
  for (let i = 0; i < 128; i++) {
    const a = i * tau / 128;
    const d = edge(a) - .5;
    box(x + d * Math.cos(a) - .5, y + d * Math.sin(a) - .5, 2, 2, impulse ? '#fff5a3' : '#ecffff');
  }
  c.restore();
}

// Composite after both layers so that a neighbouring membrane cannot hide
// the moving front. The light dissipates before reaching the opposite edge.
export function drawImpulse(c: CanvasRenderingContext2D, cells: Cell[], t: number) {
  const phase = t % impulseSeconds;
  const path: Point[] = relay.map(i => [cells[i].x, cells[i].y]);
  path.unshift([path[0][0] - 25, path[0][1]]);
  path.push([path.at(-1)![0] + 13, path.at(-1)![1]]);
  const position = (time: number): Point => {
    const u = Math.max(0, Math.min(path.length - 1, 1 + (time - arrival) / hop));
    const i = Math.min(path.length - 2, Math.floor(u));
    const [x, y] = path[i], [nx, ny] = path[i + 1];
    return [mix(x, nx, u - i), mix(y, ny, u - i)];
  };
  const { dot, box } = pixelBrush(c);
  const end = arrival + relay.length * hop;
  const tail = 1 - step(phase, end, impulseSeconds);
  c.save();
  for (let i = 54; i >= 0; i--) {
    const time = phase - i / 36;
    const strength = gate(time, 0, .28, end - .26, end) * (1 - i / 55) * tail;
    if (strength < .04) continue;
    const [x, y] = position(time);
    c.globalAlpha = strength;
    dot(x, y, 2.4 * strength, '#ff8628');
    dot(x, y, 1.4 * strength, '#fff477');
  }
  const front = gate(phase, 0, .28, end - .26, end);
  if (front > 0) {
    const [x, y] = position(phase);
    c.globalAlpha = front;
    light(c, x, y, 13, '#ffb52e', 1);
    dot(x, y, 4, '#ffb12d');
    dot(x, y, 3, '#fff9ac');
    box(x - 5, y, 11, 1, '#fffef5');
    box(x, y - 5, 1, 11, '#fffef5');
    dot(x, y, 2, '#fffef5');
  }
  c.restore();
}
