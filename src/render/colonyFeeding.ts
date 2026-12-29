import { pixelBrush, tau } from './specimen.ts';
import { drawCellBody, membrane } from './cellBody.ts';
import { step } from './cellMotion.ts';

const { cos, sin } = Math;

// Gold tracks nutrient movement, not a pigment. A non-contributor takes up
// nutrients like its neighbours but releases none toward the inner layer.
export function feedingDistance(progress: number, role: number, sector: number, time: number) {
  const transfers = role === 0 || (role === 1 && (sector + Math.floor(time / 3)) % 2 === 0)
    || (role === -1 && sector !== 0);
  return 79 - 31 * step(progress, 0, .45) - (transfers ? 31 * step(progress, .54, 1) : 0);
}

export function colonyFeeding(c: CanvasRenderingContext2D, chemistry: readonly number[],
  turn: number, roles: number, rotation: number, t: number) {
  const { dot } = pixelBrush(c);
  if (turn === 13) {
    for (const sign of [-1, 1]) {
      const x = 90 + sign * (61 + 5 * sin(t)), y = 90 + sign * 44;
      const edge = membrane(chemistry, 10, t, true);
      drawCellBody(c, { x, y, r: 10, edge }, chemistry, t, { dense: true, rival: true });
      const f = t * .6 % 1;
      dot(x - sign * (1 - f) * 32, y + sign * (1 - f) * 22, 1.6, '#ffd382');
    }
    return;
  }
  const sectors = turn === 15 ? 7 : 9;
  for (let i = 0; i < sectors; i++) {
    const a = rotation + i * tau / sectors + (turn === 15 ? 0 : tau / 36);
    const f = (t / 3 + i * .38) % 1;
    const d = feedingDistance(f, turn === 15 ? -1 : roles, i, t);
    dot(90 + cos(a) * d, 90 + sin(a) * d, 1.7, '#ffd575');
    if (turn === 15 && i === 0) {
      for (let k = -1; k <= 1; k++) dot(90 + cos(a + k * .16) * 39, 90 + sin(a + k * .16) * 39, 2, '#ffb558');
    }
  }
}
