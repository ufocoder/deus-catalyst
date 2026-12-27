import { msg } from '../locales/index.ts';
import type { World } from '../world.ts';
import type { EpisodeNumber } from './types.ts';
import type { JournalRecord } from './journal.ts';
import { strongTideThreshold } from './satellites.ts';
import { hash } from '../render/noise.ts';

// Priority of resources in each habitat, from the first chemistry to spaceflight.
// A short list of preferences keeps the rule independent of response order.
const affinities = {
  twilight: ['3102','0213','3021','1032','0312','0312','41032'],
  tides:    ['0213','1203','1302','0213','2301','2130','02341'],
  ocean:    ['1302','2013','2031','2103','3021','3021','32104'],
  young:    ['2013','1023','1032','0321','1230','1023','20134'],
  spin:     ['0312','0123','0123','3102','0213','1203','14032'],
  fading:   ['3210','0213','0231','2301','3201','0321','40312'],
  binary:   ['0123','1023','3210','1302','1023','2310','30412'],
} as const;
export type Climate = keyof typeof affinities;
export const climates = Object.keys(affinities) as Climate[];
export function climate(w: World): Climate {
  if (w.star.type === 'O' || w.initialAge > .8 * w.lifetime) return 'fading';
  if (hash(w.starSeed, 907) < .14) return 'binary';
  if (w.tide > strongTideThreshold) return 'tides';
  if (w.kind === 'giant') return 'spin';
  if (w.water === 2 && hash(w.terrainSeed, 74) < .65) return 'ocean';
  return w.slot >= 3 || w.stellarLight === 0 ? 'twilight' : w.volcanism ? 'young' : 'spin';
}

// The captured cell is turn 9 of the expanded cell chapter. Old short saves
// have no such decision. Keep this independent of the later choice of body.
export function cellLegacy(split: boolean, choices: readonly number[]) {
  const choice = choices[8];
  return split && (choice === 0 || choice === 1 || choice === 2) ? choice : undefined;
}
export type Heritage = ReturnType<typeof cellLegacy>;
const priorities = [
  ['2301','2103','0321','3201','13024'],
  ['1320','1032','1230','2130','30214'],
  ['0213','0312','3201','0123','42013'],
];

export function affinity(type: Climate, episode: EpisodeNumber, inherited: Heritage, living: boolean) {
  const stage = living ? 6 : episode;
  const preference = affinities[type][stage - 1];
  const line = inherited !== undefined && episode >= 3 ? priorities[inherited][stage - 3] : undefined;
  return {
    preferred(index: number, other: number) {
      return preference.indexOf(String(index)) < preference.indexOf(String(other));
    },
    favours(index: number, other: number) {
      const first = (order: string) => Number(order.indexOf(String(index)) < order.indexOf(String(other)));
      return first(preference) + (line ? first(line) : 0);
    },
    memory: line && inherited !== undefined ? msg.living.memories[inherited][episode - 3] : undefined,
  };
}

export const branches = {
  brine: ['lagoon','iceWall'],
  fragments: ['calendar','meteor'],
  relic: ['decipher','sanctuary'],
} as const;
export function phenomenon(world: World) {
  if (world.kind === 'icy') return 'brine';
  if (world.moons.length && hash(world.terrainSeed, 221) < .65) return 'fragments';
  return 'relic';
}
export function sequel(history: readonly JournalRecord[]) {
  for (const { encounter: e } of history) {
    if (e && Object.hasOwn(branches, e.id) && (e.choice === 0 || e.choice === 1))
      return branches[e.id as keyof typeof branches][e.choice];
  }
}
export function aftermath(history: readonly JournalRecord[]) {
  const id = sequel(history);
  if (!id) return;
  const choice = history.find(h => h.encounter?.id === id)?.encounter?.choice;
  if (choice === 0 || choice === 1) return msg.living.echoes[id][choice];
}
