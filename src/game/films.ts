import type { Horizon } from './horizons.ts';
import type { HabitatScene } from '../morphology.ts';

export type CreatureFilm = 'escape' | 'first-meal' | 'nerve-pulse' | 'imitation';
export type SocietyFilm = 'gathering' | 'sharing' | 'succession' | 'settling';
export type FoundationFilm = 'harvest' | 'crossing' | 'beacons' | 'first-practice' | 'pact';
export type MindFilm = 'alarm-call' | 'foraging' | 'signs' | 'passing-on';
export type DiscoveryFilm = 'insertion' | 'transit' | 'radio-scan';
export type Film = DiscoveryFilm | MindFilm | 'lineage' | HabitatScene | CreatureFilm | SocietyFilm | FoundationFilm;

export const filmSeconds = {
  'alarm-call': 6.5,
  foraging: 6.5,
  signs: 6.5,
  'passing-on': 6.5,
  insertion: 6.5,
  transit: 6.5,
  'radio-scan': 6.5,
  lineage: 7,
  'first-shore': 7,
  'first-flight': 7,
  escape: 6.5,
  'first-meal': 6.5,
  'nerve-pulse': 6.5,
  imitation: 6.5,
  gathering: 6.5,
  sharing: 6.5,
  succession: 6.5,
  settling: 6.5,
  'first-practice': 6.5,
  pact: 6.5,
  harvest: 6.5,
  crossing: 6.5,
  beacons: 6.5,
} satisfies Record<Film, number>;

export function isFilm(scene: string): scene is Film {
  return Object.hasOwn(filmSeconds, scene);
}

// The impulse illustrates the selected pathway. The young animal only watches
// and attempts the task, leaving the outcome to the next decision.
export function creatureFilm(completed: number, pathway?: number, sense?: number, defence?: number): CreatureFilm | undefined {
  if (completed === 0) return 'first-meal';
  if (completed === 7 && pathway !== undefined && pathway >= 0) return 'nerve-pulse';
  if (completed === 11 && sense != null && sense >= 0 && defence != null && defence >= 0) return 'escape';
  if (completed === 25) return 'imitation';
}

export function societyFilm(choices: readonly number[]): SocietyFilm | undefined {
  if (![0, 1, 2].includes(choices.at(-1) ?? -1)) return;
  switch (choices.length) {
    case 1:
      return 'gathering';
    case 3:
      return 'sharing';
    case 8:
      return 'succession';
    case 12:
      return 'settling';
  }
}

// Run only after a successful decision in the expanded fourth episode.
export function mindFilm(choices: readonly number[]): MindFilm | undefined {
  const answer = choices.at(-1);
  if (answer == null || answer < 0 || answer > 2) return;
  switch (choices.length) {
    case 4: return 'alarm-call';
    case 6: return answer < 2 ? 'foraging' : undefined;
    case 14: return 'signs';
    case 19: return 'passing-on';
  }
}

type ProjectStage = { horizon?: Horizon; path: readonly number[] };
export function projectFilm(previous: ProjectStage | undefined, current: ProjectStage): DiscoveryFilm | undefined {
  if (!previous?.horizon && current.horizon === 'contact') return 'radio-scan';
  if (current.horizon === 'wanderers' && previous?.horizon === 'wanderers' &&
      previous.path.length === 10 && current.path.length === 11) return 'insertion';
}
