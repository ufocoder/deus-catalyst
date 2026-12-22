import { formatText, msg } from '../locales/index.ts';
import { hash } from '../render/noise.ts';
import type { World } from '../world.ts';
import type { Mind } from './mind.ts';
import type { Affinity } from './types.ts';

type Species = keyof Affinity;
export type People = { id: Species; discovery: number; camp: number; city: number; future: number; orbit: boolean };

// Each lineage has its own pace. The first to settle need not be the first to
// build a city. Alliances affect sharing, never the dates of these discoveries.
export function peoples(home: World, known: ReadonlySet<Species>): People[] {
  return Array.from(known, id => {
    const seed = home.terrainSeed + { singers: 191, weavers: 367, guides: 503 }[id];
    const roll = (i: number, range: number) => Math.floor(hash(seed, home.slot + i) * range);
    return { id, discovery: 4 + roll(0, 15), camp: 24 + roll(1, 10),
      city: 36 + roll(2, 17), future: 54 + roll(3, 12), orbit: roll(4, 3) === 0 };
  }).sort((a, b) => a.camp - b.camp || a.discovery - b.discovery);
}

// Count completed decisions, so a save, a forecast and an episode retry
// all describe the same world. IV, V and VI have 25, 16 and 16 turns.
export function epoch(mind: Mind, social?: number, building?: number, final?: number) {
  return final !== undefined ? 57 + final : building !== undefined ? 41 + building :
    social !== undefined ? 25 + social : mind.choices.length;
}

export function development(p: People, age: number) {
  const text = msg.neighbourWorld[p.id];
  if (age >= p.future) return { at: p.future, stage: p.orbit ? 'orbit' as const : 'city' as const,
    story: p.orbit ? msg.neighbourWorld.orbit : text.future };
  if (age >= p.city) return { at: p.city, stage: 'city' as const, story: text.city };
  if (age >= p.camp) return { at: p.camp, stage: 'camp' as const, story: text.camp };
  if (age >= p.discovery) return { at: p.discovery, story: text.discovery };
}

export function news(mind: Mind, age: number) {
  if (!mind.peoples || mind.isolated) return '';
  return mind.peoples.map(p => {
    const step = development(p, age);
    if (step?.at !== age) return '';
    const name = p.id === 'guides' ? msg.guides[mind.guide!].name : msg.species[p.id];
    return ' ' + formatText(msg.neighbourWorld.news, { name, story: step.story });
  }).join('');
}
