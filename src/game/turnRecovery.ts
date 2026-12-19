import { novaGoal, novaSteps, novaTurn } from './supernova.ts';
import { chemistryCheckpoint, populationCheckpoint, learningTarget } from '../survival.ts';
import { systemAt, type World } from '../world.ts';
import { anatomyPath } from '../scenarios/evolution.ts';
import { movementStep } from '../scenarios/movement.ts';
import { steps } from '../scenarios/chemistry.ts';
import { biologyStats, biologyStatsAt, chemistryStats } from './indicators.ts';
import { allBlocked, unreachable } from './recovery.ts';
import { diminishingGain } from './balance.ts';
import { creatureThreshold, applyInheritedTraits, influenceFor, maxWaitGain, resolveTurn, waitingChoice } from './turn.ts';
import type { Effect, Stat, Step } from './types.ts';

type Result = ReturnType<typeof resolveTurn>;

export function turnRecovery(home: World, route: readonly Step[], episode: 1 | 2, index: number, age: number, run: number, beforeDiscovery = Infinity) {
  const offset = episode === 1 ? 0 : steps.length;
  const checks: { at: number; goal: Effect }[] = [];
  for (let i = index + 1; i < beforeDiscovery && i < route.length && route[i].chapter === route[index].chapter; i++) {
    const goal = episode === 1 ? chemistryCheckpoint(i) : populationCheckpoint(route[i]);
    if (Object.keys(goal).length) checks.push({ at: i, goal });
  }

  function future(i: number, result: Result) {
    if (episode === 1) return route[i];
    const path = route[i].chapter ? anatomyPath(result.biology) : result.biology;
    return movementStep(route[i], home, path);
  }

  // First compute an optimistic ceiling. Ignore penalties and allow the
  // best possible wait. Do not guess future anatomy-dependent choices.
  function ceiling(result: Result) {
    const best = { ...result.stats };
    for (let i = index + 1; i <= (checks.at(-1)?.at ?? index); i++) {
      const base = route[i];
      if (base.stage === 6 && base.phase === 1 && i > index + 1) break;
      const step = future(i, result);
      const world = systemAt(home, offset + i);
      const event = influenceFor(world, episode, i, step);
      const active = episode === 1 ? chemistryStats : biologyStatsAt(route, i);
      for (const { id } of active) {
        const gains = step.choices.map((choice, k) => {
          const orbit: Effect = event?.apply(k) ?? {};
          const gain = Math.max(0, choice.effect[id] ?? 0);
          const adjusted = step.chapter === 3 ? diminishingGain(best[id], gain, creatureThreshold(id)) : gain;
          return adjusted + Math.max(0, orbit[id] ?? 0);
        });
        const wait: Effect = event?.apply(-1) ?? {};
        best[id] += Math.max(maxWaitGain + (wait[id] ?? 0), ...gains);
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
  function check(result: Result, i: number, years: number, end: number): Stat[] | undefined {
    if (i > end) return;
    const step = future(i, result);
    const world = systemAt(home, offset + i, years);
    return allBlocked(step.choices.length + 1, k => {
      const choice = step.choices[k] ?? waitingChoice(run, i, result.stats, episode);
      const next = resolveTurn({ ...result, world, episode, step }, choice);
      if (next.reason) {
        if (next.survived && step.stage === 10 && next.stats.intellect < learningTarget)
          return ['intellect'];
        // Overheating has its own warning and is not a shortage of energy.
        return next.critical.filter(id => id !== 'energy' || next.art !== 'heat');
      }
      return check(next, i + 1, Math.round((years + next.elapsed) * 1e6) / 1e6, end);
    });
  }

  return (result: Result) => {
    if (result.survived && route[index].stage === 10 && result.stats.intellect < learningTarget)
      return { ...result, critical: ['intellect'] as Stat[], early: false };
    if (result.reason || !checks.length) return { ...result, early: false };
    const end = Math.min(index + 4, checks.at(-1)!.at);
    const critical = ceiling(result) ?? check(result, index + 1,
      Math.round((age + result.elapsed) * 1e6) / 1e6, end);
    if (!critical?.length) return { ...result, early: false };
    const meters = episode === 1 ? chemistryStats : biologyStats;
    const reason = unreachable(meters.filter(stat => critical.includes(stat.id)).map(stat => stat.short));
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
