import { msg } from '../locales/index.ts';
import { creatureHabitat } from '../morphology.ts';
import type { World } from '../world.ts';
import type { Charter } from './community.ts';

export const nameKeys = ['planet', 'species', 'settlement', 'civilization', 'ship'] as const;
export type NameKey = typeof nameKeys[number];
export type Names = Record<NameKey, string>;
export const nameLimit = 24;

// Derive each name from traits already fixed when it first appears. Never use
// the gameplay random stream, including when restoring a save without names.
export function worldNames(home: World, biology: readonly number[], charter?: Charter): Names {
  const words = msg.naming.words;
  const seed = Math.floor(home.terrainSeed * 100000) + home.slot * 137;
  const pick = (list: readonly string[], n: number) => list[n % list.length];
  const body = biology.slice(0, 4).reduce((n, k) => n * 4 + k + 1, 0);
  const habitat = home.kind === 'icy' ? 'ice' : creatureHabitat(home, biology);
  const culture = (charter?.value ?? 0) + 4 * (charter?.way ?? 0) + 16 * (charter?.home ?? 0);
  return {
    planet: pick(words.roots, seed) + pick(words.worlds[home.kind], Math.floor(seed / words.roots.length)),
    species: pick(words.peoples, seed + body) + pick(words.suffixes, Math.floor(seed / 11) + body),
    settlement: pick(words.settlements[habitat], seed + body),
    civilization: pick(words.roots, Math.floor(seed / 17) + culture + Math.floor(culture / 16)) + pick(words.cultures, seed + body + culture),
    ship: pick(words.ships, Math.floor(seed / 7) + body + culture),
  };
}

// A blank field restores its generated name. Only these keys enter a save.
export function customNames(input?: Partial<Names>): Partial<Names> {
  const result: Partial<Names> = {};
  for (const key of nameKeys) {
    const raw = input?.[key];
    if (typeof raw !== 'string') continue;
    const value = raw.replace(/\s+/gu, ' ').trim();
    if (value && value.length <= nameLimit) result[key] = value;
  }
  return result;
}
