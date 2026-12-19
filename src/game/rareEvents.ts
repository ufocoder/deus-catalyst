import { msg } from '../locales/index.ts';
import { hash } from '../render/noise.ts';
import type { World } from '../world.ts';
import type { EpisodeNumber } from './preview.ts';
import type { JournalRecord } from './journal.ts';

// Indices follow the visible meters of each chapter. These are one-time gains,
// so the ordinary route remains playable even without a particular encounter.
const rewards = {
  stardust: [1, 2],
  shadow: [3, 1],
  spectrum: [0, 3],
  parasite: [1, 0],
  reserve: [0, 2],
  bridge: [2, 0],
  rival: [1, 2],
  migration: [3, 2],
  nursery: [0, 3],
  echo: [0, 1],
  aurora: [0, 3],
  dialect: [1, 2],
  split: [1, 0],
  meeting: [1, 2],
  surplus: [3, 0],
  ruins: [1, 2],
  shells: [0, 2],
  seal: [3, 2],
  silence: [3, 0],
  sail: [4, 2],
  relay: [3, 1],
} as const;
export type Discovery = keyof typeof rewards;
export type Encounter = { episode: EpisodeNumber; turn: number; id: Discovery; choice: number };

// Windows count completed decisions, never animation frames or time spent on a tab.
const windows = { 1: [7, 16], 2: [7, 14], 3: [9, 20], 4: [5, 18], 5: [3, 11], 6: [5, 12], 7: [6, 14] };
// A forecast must stop before an unresolved encounter. Its reward may
// rescue a route that would otherwise be impossible.
export function nextDiscovery(world: World, chapter: EpisodeNumber, completed: number) {
  const [first, second] = windows[chapter];
  if (completed < first) return first;
  if (completed < second && hash(world.terrainSeed, 131 * chapter + world.slot + 53) < .35) return second;
  return Infinity;
}

export function discoveryAt(world: World, chapter: EpisodeNumber, turn: number, choices: readonly number[],
  history: readonly JournalRecord[], airborne: boolean): Discovery | undefined {
  const window = windows[chapter].indexOf(turn);
  if (window < 0 || nextDiscovery(world, chapter, turn - 1) !== turn) return;
  const roll = (offset: number) => hash(world.terrainSeed, 131 * chapter + world.slot + offset);
  // A world's second encounter is always distinct from its first.
  const pools: Record<EpisodeNumber, Discovery[]> = {
    1: world.moons.length ? ['stardust', 'shadow', 'spectrum'] : ['stardust', 'spectrum'],
    2: world.kind === 'icy' || choices[4] === 0 ? ['parasite', 'reserve'] : ['parasite'],
    3: ['rival', 'migration'],
    4: airborne ? ['aurora'] : ['echo', 'aurora'],
    5: choices[0] === 2 ? ['meeting', 'surplus'] : ['split', 'surplus'],
    6: airborne || world.kind === 'icy' || world.water === 2 ? ['shells', 'seal'] : ['ruins', 'seal'],
    7: ['sail', 'relay'],
  };
  if (window === 1) {
    if (chapter === 2) pools[2].push('bridge');
    if (chapter === 3 && choices[17] === 0) pools[3].push('nursery');
    if (chapter === 4) pools[4].push('dialect');
    if (chapter === 7) pools[7].push('silence');
  }
  const pool = pools[chapter].filter(id => !history.some(entry => entry.encounter?.id === id));
  if (!pool.length || history.some(({ encounter }) => encounter?.episode === chapter && encounter.turn === turn)) return;
  return pool[Math.floor(roll(17 * window) * pool.length)];
}

export function discoveryOptions(id: Discovery, scores: readonly number[], labels: readonly string[]) {
  const copy = msg.rare[id];
  return [copy.first, copy.second].map((choice, i) => {
    const index = rewards[id][i];
    const gain = Math.min(5, 100 - scores[index]);
    return { ...choice, index, gain, stat: labels[index] };
  });
}
