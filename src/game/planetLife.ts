import { steps as originSteps } from '../scenarios/chemistry.ts';
import { development, epoch } from './neighbourWorld.ts';
import { diplomats, neighbourName } from './neighbours.ts';
import type { Mind } from './mind.ts';
import type { Affinity } from './types.ts';
import type { World } from '../world.ts';
import { creatureHabitat, hasPhotosynthesis } from '../morphology.ts';
import type { Progress } from './progress.ts';

// Reconstruct from the decisions in this checkpoint, including legacy saves.
// A resettled species keeps the biosphere its ancestors developed.
export function planetLife(world: World, chemistry: readonly number[], body: readonly number[], food: number,
  history: Progress['history'], community?: Progress['community'], foundation?: Progress['foundation'], city?: Progress['city'], mind?: Mind, final?: number) {
  const life = chemistry.length >= originSteps.length || body[0] !== undefined || !!world.inhabited;
  const photosynthesis = life && (hasPhotosynthesis(world, body) ||
    history.some(({ encounter: e }) => (e?.id === 'spectrum' || e?.id === 'lightTrap') && e.choice === 0));
  const scarred = body[17] !== undefined && body[47] === undefined;
  const habitat = creatureHabitat(world, body);
  const vegetation = world.biosphere === 'green' || world.kind === 'rocky' && body[27] !== undefined &&
    (habitat !== 'water' || body[47] !== undefined);
  const growth = (food / 100) * .25 + (body[9] === 2 ? -.12 : 0) - (scarred ? .32 : 0);
  const town = city?.society;
  const path = town?.path ?? [];
  const settled = community?.choices[11];
  const organic = mind?.habitat && foundation?.way !== 'engineer';
  const lights = organic ? 0 : town ? Math.max(.08, .3 + town.levels[2] / 150 - (town.damage ? .3 : 0)) :
    foundation ? .12 + .01 * foundation.choices.length : settled === undefined || settled === 2 ? 0 : .08;
  const pollution = (path[3] === 1 ? 1 : 0) + (path[8] === 2 ? 1 : 0) -
    (path[8] === 0 ? 1 : 0) - (town?.technology === 2 ? 1 : 0);
  const settlements = neighbourSettlements(mind, community?.choices.length, foundation?.choices.length, town, final);
  return { settlements, life, photosynthesis, vegetation, growth, scarred, habitat, lights,
    smog: pollution > 0, orbit: !!town?.horizon || !!town?.beacons };
}

export type PlanetLife = ReturnType<typeof planetLife>;

export function neighbourSettlements(mind: Mind | undefined, meetings: number | undefined, building?: number,
  town?: NonNullable<Progress['city']>['society'], final?: number) {
  if (!mind || mind.isolated) return [];
  const { friend, other, rival } = diplomats(mind);
  const ids: (keyof Affinity)[] = ['singers', 'weavers'];
  if (mind.guide) ids.push('guides');
  return ids.flatMap((id, i) => {
    const trust = mind[id] ?? 0;
    const lead = id === friend && trust >= 8 ? 2 : 0;
    const people = mind.peoples?.find(p => p.id === id);
    const own = people && development(people, epoch(mind, meetings, building, final ?? town?.path.length));
    if (mind.peoples ? !own?.stage : !town && building === undefined && (meetings ?? 0) + lead < 9 + i) return [];
    const radio = id === other && rival < 8 && (town?.path.length ?? 0) >= 5;
    const orbital = radio || (id === friend && town?.beacons) || (!people && (town?.path.length ?? 0) + lead >= 9 + i);
    const stage = town?.horizon && town.path.length + lead >= 12 + i ? 'fleet' as const
      : orbital ? 'orbit' as const : own?.stage ?? (town || (building ?? 0) + lead >= 7 + i ? 'city' as const : 'camp' as const);
    return [{ id, stage, name: neighbourName(id, mind.guide), color: ['#ffb44c','#e498ff','#7cffe1'][i], index: i }];
  });
}
