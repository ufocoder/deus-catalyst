import { branches, phenomenon, sequel } from './livingWorlds.ts';
import { msg } from '../locales/index.ts';
import { hash } from '../render/noise.ts';
import type { World } from '../world.ts';
import type { EpisodeNumber } from './types.ts';
import type { Horizon } from './horizons.ts';
import type { JournalRecord } from './journal.ts';
import { traditionBonus } from './tradition.ts';

// Indices follow the visible meters of each chapter.
const rewards = {
  brine: [2, 0], fragments: [1, 0], relic: [3, 1],
  lagoon: [0, 3], iceWall: [2, 1], calendar: [2, 3],
  meteor: [0, 1], decipher: [1, 2], sanctuary: [0, 3],
  stoneArt: [0, 2],
  manyHands: [3, 0],
  ownTrail: [1, 3],
  windHomes: [0, 2],
  privateMind: [1, 0],
  fossil: [1, 3],
  refound: [3, 2],
  birthplace: [3, 0],
  remains: [1, 3],
  allyReturns: [3, 2],
  orbitalView: [1, 0],
  oldSun: [1, 3],
  deepSignal: [3, 0],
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
  lightTrap: [0, 3],
  partnership: [2, 0],
  trail: [0, 3],
  call: [1, 2],
  refuge: [3, 2],
  blueprint: [1, 3],
  thirdVoice: [3, 0],
  tracks: [0, 1],
  crossing: [2, 3],
  kinMarks: [1, 0],
  store: [0, 2],
  vault: [1, 3],
  parcel: [0, 1],
  pulse: [0, 1],
  stormWatch: [3, 0],
  silentZone: [1, 3],
} as const;
export type Discovery = keyof typeof rewards;
export const discoveryIds = Object.keys(rewards) as Discovery[];
export type Encounter = { episode: EpisodeNumber; turn: number; id: Discovery; choice: number };

// Windows count completed decisions, never animation frames or time spent on a tab.
const windows = { 1: [7, 16], 2: [7, 14], 3: [9, 20], 4: [5, 18], 5: [3, 11], 6: [5, 12], 7: [6, 14] };
const continuations = {
  1: 'lightTrap', 2: 'partnership', 3: 'trail', 4: 'call',
  5: 'refuge', 6: 'blueprint', 7: 'thirdVoice',
} as const satisfies Record<EpisodeNumber, Discovery>;

// One two-part story per world, in a gap between ordinary encounters.
const quests = {
  5: [5, 'tracks', 'crossing', 'kinMarks'],
  6: [3, 'store', 'vault', 'parcel'],
  7: [3, 'pulse', 'stormWatch', 'silentZone'],
} as const;
const questIds = new Set<Discovery>();
const sequels = new Set<Discovery>([...Object.values(continuations), ...Object.values(branches).flat()]);
for (const [, opening, a, b] of Object.values(quests)) {
  questIds.add(opening).add(a).add(b);
  sequels.add(a);
  sequels.add(b);
}

export function nextQuest(world: World, episode: EpisodeNumber, completed: number) {
  if (episode < 5 || 5 + Math.floor(hash(world.terrainSeed, world.slot + 611) * 3) !== episode) return Infinity;
  const [start] = quests[episode as keyof typeof quests];
  return completed < start ? start : completed < 9 ? 9 : Infinity;
}

export function heritageTurn(episode: EpisodeNumber, living = false) {
  // Ten city decisions, four project choices and up to six crises precede the selected horizon.
  return episode < 5 ? Infinity : episode === 7 && !living ? 20 : 7;
}

export function nextEncounter(world: World, episode: EpisodeNumber, turn: number, living = false) {
  const memory = heritageTurn(episode, living);
  return Math.min(living ? Infinity : nextDiscovery(world, episode, turn), nextQuest(world, episode, turn),
    turn < memory ? memory : Infinity);
}

export function questAt(world: World, episode: EpisodeNumber, turn: number, history: readonly JournalRecord[]) {
  if (nextQuest(world, episode, turn - 1) !== turn) return;
  const [start, opening, a, b] = quests[episode as keyof typeof quests];
  const previous = history.filter(h => h.encounter?.episode === episode);
  if (previous.some(h => h.encounter?.turn === turn)) return;
  if (turn === start) return opening;
  const choice = previous.find(h => h.encounter?.id === opening)?.encounter?.choice;
  if (choice === 0 || choice === 1) return choice === 0 ? a : b;
}
export const isContinuation = (id: Discovery) => sequels.has(id);

// Only completed continuations pass a benefit to the next chapter. Derive it
// from the checkpoint journal rather than keeping a second set of save flags.
const legacies = {
  2: [continuations[1], 0, 1], 3: [continuations[2], 2, 0],
  4: [continuations[3], 1, 0], 5: [continuations[4], 2, 0],
  6: [continuations[5], 0, 2], 7: [continuations[6], 0, 2],
} as const;

export function discoveryLegacy(history: readonly JournalRecord[], episode: EpisodeNumber) {
  if (episode === 1) return;
  const [id, first, second] = legacies[episode];
  const choice = history.find(h => h.encounter?.id === id)?.encounter?.choice;
  if (choice !== 0 && choice !== 1) return;
  const text = msg.rare[id];
  return { index: choice === 0 ? first : second, gain: 4, title: text.title,
    note: (choice === 0 ? text.first : text.second).legacy };
}

export function discoveryEffect(option: ReturnType<typeof discoveryOptions>[number]) {
  if (option.deferred) return msg.rare.later;
  return option.stat + ' ' + (option.gain ? '+' + option.gain : msg.rare.limit);
}

export function inheritedScores<T extends number[]>(scores: T, history: readonly JournalRecord[], episode: EpisodeNumber): T {
  const bonuses = [discoveryLegacy(history, episode), traditionBonus(history, episode, scores.length === 4)];
  if (!bonuses.some(Boolean)) return scores;
  const result = scores.slice() as T;
  for (const bonus of bonuses) if (bonus) result[bonus.index] = Math.min(100, result[bonus.index] + bonus.gain);
  return result;
}
// The turn is counted before the next ordinary decision.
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
  const previous = history.filter(h => h.encounter?.episode === chapter);
  if (previous.some(h => h.encounter?.turn === turn)) return;
  if (window === 1 && previous.some(({ encounter: e }) => e?.turn === windows[chapter][0] && e.choice === 2))
    return continuations[chapter];
  // Use single-window chapters so the player's deferred discoveries are never displaced.
  if (!window && chapter === 3 && !Number.isFinite(nextDiscovery(world, 3, turn))
      && !Number.isFinite(nextDiscovery(world, 5, windows[5][0]))) {
    const seed = history.find(h => h.encounter?.episode === 2)?.encounter;
    if (seed && hash(world.terrainSeed, 411 + seed.choice) < .68) return phenomenon(world);
  }
  if (!window && chapter === 5) {
    const follow = sequel(history);
    if (follow) return follow;
  }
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
  if (!pool.length) return;
  return pool[Math.floor(roll(17 * window) * pool.length)];
}

const livingRewards = { pulse: [1, 3], stormWatch: [2, 1], silentZone: [3, 2] } as const;

export function discoveryCopy(id: Discovery, submerged: boolean): (typeof msg.rare)[Discovery] {
  if (submerged && (id === 'store' || id === 'vault' || id === 'parcel')) {
    return { ...msg.rare[id], ...msg.habitat[id] };
  }
  return msg.rare[id];
}

export function discoveryOptions(id: Discovery, scores: readonly number[], labels: readonly string[], canDefer = false, living = false, copy = discoveryCopy(id, false)) {
  const amount = 'caption' in copy || questIds.has(id) ? 3 : id === 'thirdVoice' ? 10 : isContinuation(id) ? 6 : 5;
  const options = [copy.first, copy.second].map((choice, i) => {
    const index = living && (id === 'pulse' || id === 'stormWatch' || id === 'silentZone')
      ? livingRewards[id][i] : rewards[id][i];
    const gain = Math.min(amount, 100 - scores[index]);
    return { ...choice, index, gain, stat: labels[index], deferred: false as const };
  });
  if (!canDefer || !('defer' in copy)) return options;
  return [...options, { ...copy.defer, deferred: true as const }];
}

export type Reward = ReturnType<typeof discoveryOptions>[number];

export function rewardedScores<T extends number[]>(scores: T, reward: Reward): T {
  if (reward.deferred) return scores;
  const next = scores.slice() as T;
  next[reward.index] += reward.gain;
  return next;
}

// Chain predictable encounters with the journal produced by each response.
export type RewardWindow = {
  at: number;
  until: number;
  // Upper bound on the total reward across all remaining encounters.
  bonus?: number;
  follow?: (choices: number[], option: number) => RewardWindow | number;
  alternatives: (scores: number[], choices: number[], horizon?: Horizon) => number[][];
};
