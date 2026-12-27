import { affinity, type Climate, type Heritage } from './livingWorlds.ts';
import type { World } from '../world.ts';
import type { Horizon } from './horizons.ts';
import type { JournalRecord } from './journal.ts';
import type { EpisodeNumber } from './types.ts';
import {
  discoveryAt, discoveryOptions, heritageTurn, nextDiscovery, nextEncounter, questAt, rewardedScores,
  type Discovery, type RewardWindow,
} from './rareEvents.ts';
import { reserveOutcomes, reserveOutcomeCount } from './tradition.ts';

// A forecast holds the same world and route as the on-screen encounter.
// Only decisions, rewards, and the proposed space project vary across branches.
export type EncounterPlan = {
  world: World;
  climate?: Climate;
  inherited?: Heritage;
  episode: EpisodeNumber;
  airborne: boolean;
  memory?: Discovery;
  living: boolean;
  project?: Horizon;
};

// Forecast and actual play always apply the same capped rewards.
export function encounterOptions(plan: EncounterPlan, turn: number, id: Discovery, scores: number[],
  labels: readonly string[], copy?: Parameters<typeof discoveryOptions>[5]) {
  const { world, episode, living, climate, inherited } = plan;
  const defer = Number.isFinite(nextDiscovery(world, episode, turn));
  const options = discoveryOptions(id, scores, labels, defer, living, copy);
  if (!climate || turn !== (living ? heritageTurn(7, true) : nextDiscovery(world, episode, 0))) return options;
  const rule = affinity(climate, episode, inherited, living);
  const [a, b] = options;
  if (!a.deferred && !b.deferred) {
    a.gain = Math.min(100 - scores[a.index], a.gain + rule.favours(a.index, b.index));
    b.gain = Math.min(100 - scores[b.index], b.gain + rule.favours(b.index, a.index));
  }
  return options;
}

function memoryAt(plan: EncounterPlan, turn: number, project?: Horizon): Discovery | undefined {
  if (turn !== heritageTurn(plan.episode, plan.living)) return;
  if (plan.episode !== 7) return plan.memory;
  if (plan.living) return 'oldSun';
  return project === 'contact' ? 'deepSignal' : 'orbitalView';
}

export function encounterAt(
  plan: EncounterPlan,
  turn: number,
  choices: readonly number[],
  journal: readonly JournalRecord[],
  project = plan.project,
): Discovery | undefined {
  const { world, episode, living, airborne } = plan;
  const memory = memoryAt(plan, turn, project);
  if (memory) {
    // A replayed memory still occupies its turn. Don't replace it with a new encounter.
    const recorded = journal.some(({ encounter }) =>
      encounter?.id === memory || (encounter?.episode === episode && encounter.turn === turn));
    return recorded ? undefined : memory;
  }

  const quest = questAt(world, episode, turn, journal);
  if (quest || living) return quest;
  return discoveryAt(world, episode, turn, choices, journal, airborne);
}

export function offersReserves(plan: EncounterPlan, turn: number) {
  return plan.episode === 7 && turn === heritageTurn(7, plan.living);
}

export function nextRewardWindow(
  plan: EncounterPlan,
  turn: number,
  journal: readonly JournalRecord[],
): number | RewardWindow {
  const { world, episode, living } = plan;
  const at = nextEncounter(world, episode, turn, living);
  if (!Number.isFinite(at)) return Infinity;

  const canDefer = Number.isFinite(nextDiscovery(world, episode, at));
  const reserves = offersReserves(plan, at);
  // Two regular discoveries give five points each. Deferring the first
  // gives six at the continuation instead of claiming both rewards.
  const extra = plan.climate && at === nextDiscovery(world, episode, 0) ? (plan.inherited === undefined ? 1 : 2) : 0;
  const bonus = episode === 4 ? (canDefer ? 10 : 6) + extra : undefined;

  return {
    at,
    until: nextEncounter(world, episode, at, living),
    bonus,
    alternatives(scores, choices, project) {
      const id = encounterAt(plan, at, choices, journal, project);
      if (!id) return [scores];
      const options = encounterOptions(plan, at, id, scores, []);
      const rewards = options.map(option => rewardedScores(scores, option));
      return reserves ? rewards.flatMap(values => reserveOutcomes(values, living)) : rewards;
    },
    follow(choices, option) {
      const id = encounterAt(plan, at, choices, journal);
      if (!id) return nextRewardWindow(plan, at, journal);
      // Each response expands into a block of reserve allocations above.
      // The journal records the response, independent of the allocation.
      const choice = reserves ? Math.floor(option / reserveOutcomeCount) : option;
      const encounter = { episode, turn: at, id, choice };
      return nextRewardWindow(plan, at, [...journal, { text: '', encounter }]);
    },
  };
}
