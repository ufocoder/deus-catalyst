import { hash } from '../render/noise.ts';
import type { System } from '../world.ts';
import type { FormId } from './formTraits.ts';
import { orbitalClimate } from './orbitalClimate.ts';
import { instincts } from './wildlife.ts';

type Range = [number, number, number]; // Equatorial, temperate, polar
type Species = {
  id: FormId;
  counts: Range;
  births: number;
  deaths: number;
  migrants: number;
  extinct?: number;
};
export type CensusPoint = Pick<Species, 'id' | 'counts'> & {
  turn: number; age: number; flow: Range; lost?: boolean;
};
export type Ecosystem = { turn: number; species: Species[]; timeline?: CensusPoint[] };

function record(state: Ecosystem, player: FormId | undefined, age: number, flow: Range): Ecosystem {
  const focal = state.species.find(s => s.id === player);
  if (!focal) return state;
  const point = { id: focal.id, counts: focal.counts, turn: state.turn, age, flow };
  return { ...state, timeline: [...(state.timeline ?? []), point] };
}
// Older saves contain a census but no earlier observations. Start there.
export function resumeTimeline(state: Ecosystem, player: FormId | undefined, age: number) {
  return state.timeline?.length ? state : record(state, player, age, [0,0,0]);
}
export const total = (s: Pick<Species, 'counts'>) => s.counts[0] + s.counts[1] + s.counts[2];

const special: Partial<Record<FormId, System['kind'][]>> = {
  glider: ['rocky','giant'], flapper: ['rocky','giant'], fourWinged: ['rocky','giant'],
  sail: ['rocky'], upright: ['rocky'], climber: ['rocky'], spider: ['rocky'], combTail: ['rocky'],
  balloon: ['giant'], cloudWhale: ['giant'], thunder: ['giant'], skyReef: ['giant'],
  halo: ['giant'],
  vortex: ['giant'], lightSail: ['giant'],
  flipper: ['icy'], lightTrap: ['icy'], iceSeal: ['icy'], deepSinger: ['icy'],
  iceWalker: ['icy'], iceBorer: ['icy'], crystalCrab: ['icy'], lightWeaver: ['icy'],
  kamnezvon: ['rocky'], echolov: ['rocky'],
};

function regions(fn: (i: number) => number): Range {
  return [fn(0), fn(1), fn(2)];
}

export function seedEcosystem(world: System, chemistry: readonly number[], player?: FormId): Ecosystem {
  const cold = orbitalClimate(world, chemistry).risk === 'freeze';
  const species: Species[] = [];
  for (const id of Object.keys(instincts) as FormId[]) {
    if (id !== player && (id === 'yeti' ? world.kind !== 'rocky' || !cold
      : id === 'fanWing' ? world.kind !== 'rocky' || world.gravity >= 10
      : special[id] && !special[id].includes(world.kind))) continue;
    const seed = world.terrainSeed + species.length * 17;
    const size = 20 + 220 * hash(seed, world.slot);
    species.push({ id, counts: regions(i => Math.round(size * (.1 + hash(seed, i + 10)))),
      births: 0, deaths: 0, migrants: 0 });
  }
  return record({ turn: 0, species }, player, world.lifetime - world.remaining, [0,0,0]);
}

// One generation per committed decision. Every population competes for the
// same pre-migration food supply, irrespective of iteration order.
export function nextGeneration(previous: Ecosystem, world: System, chemistry: readonly number[],
  food: number, vitality: number, player?: FormId, event?: string, evolving = false): Ecosystem {
  const turn = previous.turn + 1;
  const climate = orbitalClimate(world, chemistry).risk;
  const shift = event === 'freeze' || event === 'ice' ? -1 : world.late || climate === 'heat' ? 1 : climate === 'freeze' ? -.65 : 0;
  const disaster = ['meteor','eruption','flood','vortex','radiation'].includes(event ?? '');
  const seed = world.terrainSeed + world.slot;
  const density = regions(i => previous.species.reduce((sum, s) => sum + s.counts[i], 0));
  const supply = regions(i => (1400 + 46 * food) * (.78 + .45 * hash(seed + i, Math.floor(turn / 4)))
    * (event === 'hunger' ? .35 : 1) / Math.max(1000, density[i]));
  const migration: Range = [0,0,0];
  const species = previous.species.map(s => {
    if (s.extinct) return { ...s, births: 0, deaths: 0, migrants: 0 };
    const [hunt, social, brood, speed, , incubation] = instincts[s.id];
    const niche = hunt === 'sonar' || s.id === 'yeti' ? 2 : hunt === 'filter' ? 0 : speed % 3;
    const fit = regions(i => Math.max(.08, 1 - .34 * Math.abs(i - niche - shift)
      + (social === 'share' ? .06 : 0)));
    const quality = regions(i => Math.min(1.25, supply[i] * fit[i] / (.82 + s.counts[i] / 1800)));
    const best = quality.indexOf(Math.max(...quality));
    let migrants = 0, births = 0, deaths = 0;
    const moved = regions(i => {
      const flow = Math.floor(s.counts[i] * (quality[best] - quality[i]) * (speed / 100 + .05));
      if (s.id === player) {
        migration[i] -= flow;
        migration[best] += flow;
      }
      migrants += flow;
      return s.counts[i] - flow;
    });
    moved[best] += migrants;
    const counts = regions(i => {
      const n = moved[i];
      const young = n >= (brood === 'bud' ? 1 : 2)
        ? Math.floor(n * quality[i] * (.18 + .28 / incubation)) : 0;
      const stress = (disaster ? .24 : 0) + (world.flares === 2 ? .035 : 0);
      const lost = Math.min(n, Math.ceil(n * (.10 + .19 * (1 - Math.min(1, quality[i])) + stress)));
      births += young;
      deaths += lost;
      return n + young - lost;
    });
    // The controlled lineage has a refuge while it survives the story.
    // Until the succession decision, any evolving form can become that lineage.
    if (s.id === player || evolving) {
      const refuge = Math.min(total(s), s.id === player ? Math.max(2, Math.round(vitality)) : 2);
      const saved = Math.max(0, refuge - (total(s) + births - deaths));
      counts[best] += saved;
      deaths -= saved;
    }
    const next = { id: s.id, counts, births, deaths, migrants };
    return total(next) ? next : { ...next, extinct: turn };
  });
  // A new specialization may become possible after a change of climate.
  if (player && !species.some(s => s.id === player))
    species.push({ id: player, counts: [0, 2, 0], births: 2, deaths: 0, migrants: 0 });
  return record({ ...previous, turn, species }, player, world.lifetime - world.remaining, migration);
}

// A scripted catastrophe can end the focal lineage without advancing time.
export function succession(state: Ecosystem, lost?: FormId, heir?: FormId): Ecosystem {
  if (!heir || heir === lost) return state;
  const species = state.species.map((s): Species => s.id !== lost ? s : {
    ...s, deaths: s.deaths + total(s), counts: [0, 0, 0], extinct: state.turn,
  });
  if (!species.some(s => s.id === heir))
    species.push({ id: heir, counts: [0, 2, 0], births: 2, deaths: 0, migrants: 0 });
  const last = state.timeline?.at(-1);
  if (!last) return { ...state, species };
  const timeline = [...state.timeline!.slice(0, -1), { ...last, lost: true, counts: regions(() => 0) }];
  return record({ ...state, species, timeline }, heir, last.age, [0,0,0]);
}
