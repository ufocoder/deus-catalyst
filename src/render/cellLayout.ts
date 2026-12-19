import { cellStage } from '../game/cellProfile.ts';
import { tau } from './specimen.ts';

function layer(count: number, orbit: number, radius: number, core = false, offset = 0) {
  return Array.from({ length: count }, (_, i) => ({
    angle: offset + tau * i / count, orbit, radius, core, variant: false,
  }));
}

// The predator pulls at the rightmost neighbour while the centre stays in place.
export const colonyRing = layer(6, 39, 17);
export const colonyCentre = { angle: 0, orbit: 0, radius: 20, core: false, variant: true };

// Draw the inner layer first. Keep the first outer cell on the right for the tear.
const earlyLayers = [...layer(3, 14, 12, true), ...layer(7, 40, 17)];
const specialized = [...layer(4, 18, 12.5, true, tau / 8), ...layer(9, 46, 15.5, false, tau / 36)];
const stages = [
  layer(1, 0, 52),
  layer(3, 42, 25),
  [...colonyRing, colonyCentre],
  specialized,
  [...layer(5, 21, 12, true, tau / 20), ...layer(10, 50, 15)],
];

export function cellLayout(turn: number) {
  // Both layers are already present when the player assigns their roles.
  return turn === 15 ? earlyLayers : stages[cellStage(turn)];
}

// Both layers open at the top. Keep each cell's identity as the lips pull apart.
export const foldLayers = [
  [10, 9, 8, 7, 6, 5, 4, 12, 11],
  [2, 1, 0, 3],
];
