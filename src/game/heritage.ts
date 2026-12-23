import { msg } from '../locales/index.ts';
import { creatureForm, creatureHabitat } from '../morphology.ts';
import { hash } from '../render/noise.ts';
import { diplomats, neighbourFate, neighbourName, type neighbourHistory } from './neighbours.ts';
import type { World } from '../world.ts';
import type { Mind } from './mind.ts';
import type { Horizon } from './horizons.ts';
import type { JournalRecord } from './journal.ts';
import type { Discovery } from './rareEvents.ts';

export const futures = Object.keys(msg.futures) as Future[];
export type Future = keyof typeof msg.futures;
export const futurePreview = {
  rewild: 'flight',
  peers: 'contact',
  wardens: 'seeds',
  dawn: 'digital',
  observers: 'contact',
} satisfies Record<Future, Horizon>;

export function societyEvent(world: World, body: readonly number[], path: Mind['path']) {
  const shape = creatureForm(world, body);
  const f = msg.forms;
  if (shape === f.upright || shape === f.yeti || shape === f.climber) return 'stoneArt';
  if (path === 'arms') return 'manyHands';
  if (path === 'swarm' || shape === f.fourWinged) return 'ownTrail';
  if (path === 'network') return 'privateMind';
  if (creatureHabitat(world, body) === 'air') return 'windHomes';
  return 'split';
}

export function pastEvent(
  home: World,
  body: readonly number[],
  mind: Mind,
  relations: ReturnType<typeof neighbourHistory>,
  changed: boolean,
) {
  if (changed) return { id: 'remains' } as const;
  const lost = neighbourFate(home, body).lost;
  const { friend, allied } = diplomats(mind);
  const other =
    lost && relations.known.has(lost)
      ? lost
      : allied && relations.known.has(friend) && (relations[friend] ?? 0) > 0
        ? friend
        : undefined;
  if (other)
    return { id: lost ? 'refound' : 'allyReturns', other, name: neighbourName(other, mind.guide) } as const;
  return {
    id: home.kind === 'rocky' && hash(home.terrainSeed, home.slot + 104) < 0.5 ? 'fossil' : 'birthplace',
  } as const;
}

// Only the player's recorded actions count. Surviving an encounter alone grants no ending.
export function possibleFutures(history: readonly JournalRecord[], route?: Horizon) {
  const chose = (id: Discovery, choice: number) =>
    history.some(({ encounter: e }) => e?.id === id && e.choice === choice);
  const options: Future[] = [];
  if (chose('allyReturns', 0)) options.push('peers');
  if (chose('birthplace', 0) || chose('refound', 0)) options.push('wardens');
  if (chose('remains', 0) || chose('fossil', 0) || chose('oldSun', 0)) options.push('dawn');
  if (route && chose('orbitalView', 0)) options.push('rewild');
  if (route && (chose('orbitalView', 1) || chose('deepSignal', 1))) options.push('observers');
  return options;
}
