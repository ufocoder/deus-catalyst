import { possibleFormGain } from './formTraits.ts';
import { possibleGain } from './adaptations.ts';
import { novaGoal, novaSteps, novaTurn } from './supernova.ts';
import { chemistryCheckpoint, populationCheckpoint, learningTarget } from '../survival.ts';
import { msg } from '../locales/index.ts';
import { systemAt, type System, type World } from '../world.ts';
import { anatomyPath, cellTurns, successionTurn } from '../scenarios/evolution.ts';
import { encounterOptions } from './encounterPlan.ts';
import { climate, cellLegacy } from './livingWorlds.ts';
import { discoveryAt, nextDiscovery } from './rareEvents.ts';
import type { JournalRecord } from './journal.ts';
import { movementStep } from '../scenarios/movement.ts';
import { steps } from '../scenarios/chemistry.ts';
import { biologyStats, biologyStatsAt, chemistryStats } from './indicators.ts';
import { allBlocked, proveLoss, unreachable } from './recovery.ts';
import { decisionGain, applyInheritedTraits, influenceFor, maxWaitGain, resolveTurn, waitingChoice } from './turn.ts';
import type { Effect, Stat, Step } from './types.ts';

type Result = ReturnType<typeof resolveTurn>;

export function turnRecovery(home: World, route: readonly Step[], episode: 1 | 2, index: number, age: number, run: number,
  beforeDiscovery = Infinity, history?: readonly JournalRecord[]) {
  const offset = episode === 1 ? 0 : steps.length;
  const chapter = route[index].chapter ?? episode;
  const start = chapter === 3 ? cellTurns : 0;
  // Cross one known encounter, trying each reward independently. Never assume
  // the player can take both, or carry one species' traits into its successor.
  const boundary = history && Number.isFinite(beforeDiscovery)
    ? start + nextDiscovery(home, chapter, beforeDiscovery - start) : beforeDiscovery;
  const limit = chapter === 3 && index < successionTurn ? Math.min(boundary, successionTurn) : boundary;
  const checks: { at: number; goal: Effect }[] = [];
  for (let i = index + 1; i < limit && i < route.length && route[i].chapter === route[index].chapter; i++) {
    const goal = episode === 1 ? chemistryCheckpoint(i) : populationCheckpoint(route[i]);
    if (Object.keys(goal).length) checks.push({ at: i, goal });
  }

  function future(i: number, result: Result, world: System) {
    if (episode === 1) return route[i];
    const path = route[i].chapter ? anatomyPath(result.biology) : result.biology;
    return movementStep(route[i], home, path, world, result.chemistry);
  }

  // First compute an optimistic ceiling. Ignore penalties and allow the
  // best possible wait. Do not guess future anatomy-dependent choices.
  function ceiling(result: Result) {
    const best = { ...result.stats };
    for (let i = index + 1; i < beforeDiscovery && i <= (checks.at(-1)?.at ?? index); i++) {
      const base = route[i];
      if (base.stage === 6 && base.phase === 1 && i > index + 1) break;
      const world = systemAt(home, offset + i);
      const step = future(i, result, world);
      const event = influenceFor(world, episode, i, step);
      const active = episode === 1 ? chemistryStats : biologyStatsAt(route, i);
      for (const { id } of active) {
        const gains = step.choices.map((choice, k) => {
          const orbit: Effect = event?.apply(k) ?? {};
          const gain = Math.max(0, choice.effect[id] ?? 0);
          const adjusted = decisionGain(episode, step, id, best[id], gain);
          return adjusted + Math.max(0, orbit[id] ?? 0);
        });
        const wait: Effect = event?.apply(-1) ?? {};
        best[id] += Math.max(maxWaitGain + (wait[id] ?? 0), ...gains) + possibleGain(episode, step, i, id)
          + (step.chapter === 3 ? possibleFormGain(i - cellTurns + 1, id) : 0)
          + (step.chapter === 3 && step.stage === 4 && step.phase === 2 && id === 'vitality' ? 1 : 0);
      }
      if (episode === 2) applyInheritedTraits(best, step, world);
      else if (i === 1) best.energy += 9;
      else if (i === 5) best.energy += 6;
      const goal = checks.find(check => check.at === i)?.goal;
      if (goal) {
        const missing = (Object.keys(goal) as Stat[]).filter(id => best[id] < goal[id]!);
        if (missing.length) return missing;
      }
    }
  }

  // At close range use the real turn rules, including random wait values,
  // locked meters, ancestry, stellar stress and mutually exclusive choices.
  function check(result: Result, i: number, years: number, end: number, visit: () => boolean, rewarded = false): Stat[] | undefined {
    if (i > end || !visit()) return;
    if (!rewarded && history && i === beforeDiscovery) {
      const path = chapter === 1 ? result.chemistry : chapter === 2 ? result.biology : anatomyPath(result.biology);
      const id = discoveryAt(home, chapter, i - start, path, history, false);
      if (id) {
        const meters = episode === 1 ? chemistryStats : biologyStats;
        const rewards = encounterOptions({
          world: home, episode: chapter, living: false, airborne: false,
          climate: climate(home), inherited: cellLegacy(chapter === 3, result.biology),
        }, i - start, id, meters.map(m => result.stats[m.id]), meters.map(m => m.short));
        return allBlocked(rewards.length, k => {
          const reward = rewards[k];
          const stats = { ...result.stats };
          if (!reward.deferred) stats[meters[reward.index].id] += reward.gain;
          return check({ ...result, stats }, i, years, end, visit, true);
        });
      }
    }
    const world = systemAt(home, offset + i, years);
    const step = future(i, result, world);
    return allBlocked(step.choices.length + 1, k => {
      const choice = step.choices[k] ?? waitingChoice(run, i, result.stats, episode);
      const next = resolveTurn({ ...result, world, episode, step }, choice);
      if (next.reason) {
        if (next.survived && step.stage === 10 && next.stats.intellect < learningTarget)
          return ['intellect'];
        // Overheating has its own warning and is not a shortage of energy.
        return next.critical.filter(id => id !== 'energy' || next.art !== 'heat');
      }
      return check(next, i + 1, Math.round((years + next.elapsed) * 1e6) / 1e6, end, visit);
    });
  }

  return (result: Result) => {
    if (result.survived && route[index].stage === 10 && result.stats.intellect < learningTarget)
      return { ...result, critical: ['intellect'] as Stat[], early: false };
    if (result.reason || !checks.length) return { ...result, early: false };
    // The concentration test and the stellar stress immediately after it
    // must be passed by the same population, with the same discovery reward.
    const horizon = index + (episode === 1 ? 7 : 5);
    const end = Math.min(episode === 1 && horizon === 9 ? 10 : horizon, checks.at(-1)!.at);
    const critical = ceiling(result) ?? proveLoss<Stat>(visit => check(result, index + 1,
      Math.round((age + result.elapsed) * 1e6) / 1e6, end, visit), episode === 1 ? 4096 : 512);
    if (!critical || (!critical.length && episode !== 1)) return { ...result, early: false };
    const meters = episode === 1 ? chemistryStats : biologyStats;
    // A missing RNA template, for instance, cannot be remedied by filling a meter.
    const reason = critical.length ? unreachable(meters.filter(stat => critical.includes(stat.id)).map(stat => stat.short))
      : index === 14 && result.chemistry[13] === 1 && result.chemistry[14] !== 0 ? msg.survival.dissolved
      : msg.survival.noContinuation;
    return { ...result, reason, critical, entry: result.entry + ' ' + reason, early: true };
  };
}

// A supernova has a different win condition. Even waiting can leave enough
// organic material when the star erupts before the next action completes.
export function novaRisks(home: World, index: number, age: number, run: number, stats: Result['stats']) {
  function options(i: number, years: number, before: Result['stats']): Stat[][] {
    const world = systemAt(home, i, years);
    const step = novaSteps[i];
    return [...step.choices, waitingChoice(run, i, before, 1)].map((choice, k) => {
      const turn = novaTurn(world, before, choice, k === step.choices.length);
      const missing = (Object.keys(novaGoal) as (keyof typeof novaGoal)[])
        .filter(id => turn.stats[id] < novaGoal[id]);
      if (!turn.timely || !missing.length || i === novaSteps.length - 1) return missing;
      const next = options(i + 1, years + turn.duration, turn.stats);
      return allBlocked(next.length, j => next[j].length ? next[j] : undefined) ?? [];
    });
  }
  return options(index, age, stats);
}
