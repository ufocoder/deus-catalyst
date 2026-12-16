import { bodyForm, forms } from '../morphology.ts';
import { hash } from '../render/noise.ts';
import type { World } from '../world.ts';

// A world's other lineages survive reloads and retries, independent of turn timing.
export function isolated(home: World) {
  return hash(home.terrainSeed, home.slot + 71) < 0.25;
}

export function neighbours(home: World, player: readonly number[]) {
  const shape = bodyForm(home, player);
  const family = forms.findIndex(group => group.some(form => form === shape));
  const order = hash(home.terrainSeed, home.slot + 81) < .5 ? [1, 2] : [2, 1];
  return order.map((offset, i) => {
    const path = Array.from({ length: 53 }, (_, j) =>
      Math.floor(hash(home.terrainSeed + i * 97, home.slot + j) * 3));
    path[0] %= 2;
    path[2] %= 2;
    path[3] = (family + offset) % 3;
    path[12] = i ? 0 : 2;
    path[17] = 2;
    path[27] = 0;
    return { path, shape: bodyForm(home, path), name: i ? 'Ткачи' : 'Певцы' };
  });
}
