import type { World } from '../world.ts';
import { creatureHabitat } from '../morphology.ts';
import type { Progress } from './progress.ts';

// Reconstruct from the decisions in this checkpoint, including legacy saves.
// A resettled species keeps the biosphere its ancestors developed.
export function planetLife(world: World, chemistry: readonly number[], body: readonly number[], food: number,
  history: Progress['history'], community?: Progress['community'], foundation?: Progress['foundation'], city?: Progress['city']) {
  const life = chemistry[18] !== undefined || body[0] !== undefined || !!world.inhabited;
  const photosynthesis = life && ((world.kind !== 'icy' && body[5] === 0) ||
    history.some(({ encounter: e }) => (e?.id === 'spectrum' || e?.id === 'lightTrap') && e.choice === 0));
  const scarred = body[17] !== undefined && body[47] === undefined;
  const habitat = creatureHabitat(world, body);
  const vegetation = world.kind === 'rocky' && body[27] !== undefined &&
    (habitat !== 'water' || body[47] !== undefined);
  const growth = (food / 100) * .25 + (body[9] === 2 ? -.12 : 0) - (scarred ? .32 : 0);
  const town = city?.society;
  const path = town?.path ?? [];
  const settled = community?.choices[11];
  const lights = town ? Math.max(.08, .3 + town.levels[2] / 150 - (town.damage ? .3 : 0)) :
    foundation ? .12 + .01 * foundation.choices.length : settled === undefined || settled === 2 ? 0 : .08;
  const pollution = (path[3] === 1 ? 1 : 0) + (path[8] === 2 ? 1 : 0) -
    (path[8] === 0 ? 1 : 0) - (town?.technology === 2 ? 1 : 0);
  return { life, photosynthesis, vegetation, growth, scarred, habitat, lights,
    smog: pollution > 0, orbit: !!town?.horizon || !!town?.beacons };
}

export type PlanetLife = ReturnType<typeof planetLife>;
