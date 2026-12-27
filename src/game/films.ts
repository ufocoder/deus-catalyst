import type { HabitatScene } from '../morphology.ts';

export type CreatureFilm = 'first-meal' | 'nerve-pulse' | 'imitation';
export type SocietyFilm = 'gathering' | 'succession' | 'settling';
export type FoundationFilm = 'harvest' | 'crossing' | 'beacons';
export type Film = 'lineage' | HabitatScene | CreatureFilm | SocietyFilm | FoundationFilm;

export const filmSeconds = {
  lineage: 7,
  'first-shore': 7,
  'first-flight': 7,
  'first-meal': 6.5,
  'nerve-pulse': 6.5,
  imitation: 6.5,
  gathering: 6.5,
  succession: 6.5,
  settling: 6.5,
  harvest: 6.5,
  crossing: 6.5,
  beacons: 6.5,
} satisfies Record<Film, number>;

export function isFilm(scene: string): scene is Film {
  return Object.hasOwn(filmSeconds, scene);
}

// The impulse illustrates the selected pathway. The young animal only watches
// and attempts the task, leaving the outcome to the next decision.
export function creatureFilm(completed: number, pathway?: number): CreatureFilm | undefined {
  if (completed === 0) return 'first-meal';
  if (completed === 7 && pathway !== undefined && pathway >= 0) return 'nerve-pulse';
  if (completed === 25) return 'imitation';
}

export function societyFilm(choices: readonly number[]): SocietyFilm | undefined {
  if (choices.at(-1) === 3) return; // No intervention
  switch (choices.length) {
    case 1:
      return 'gathering';
    case 8:
      return 'succession';
    case 12:
      return 'settling';
  }
}
