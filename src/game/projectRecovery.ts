import { advance, domains, nextCityDecision, type Decision, type Society } from '../society.ts';
import type { System } from '../world.ts';
import type { RewardWindow } from './rareEvents.ts';
import { projects, projectStory } from './horizons.ts';
import { repairGain } from './paths.ts';
import { allBlocked, proveLoss, unreachable } from './recovery.ts';

function depleted(s: Society) {
  return s.levels.flatMap((v, i) => v === 0 && i !== 3 ? [i] : []);
}

// A reserve can improve only one domain. Each project has its own goals,
// and the technologies selected earlier can make a repair more effective.
export function repairDeficit(s: Society, goals: number[], reserves: number) {
  const costs = goals.map((goal, i) => Math.max(0, Math.ceil((goal - s.levels[i]) / repairGain(s, i))));
  if (costs.reduce((sum, n) => sum + n, 0) <= reserves) return;
  const alone = costs.flatMap((n, i) => n > reserves ? [i] : []);
  return alone.length ? alone : costs.flatMap((n, i) => n ? [i] : []);
}

export function projectForecast(world: System, base: Decision[], next: Society, reserves: number,
  window: number | RewardWindow = Infinity, completed = 1) {
  if (next.failure) return { next, failure: next.failure, risks: depleted(next) };
  // Before the project is fixed, any of the remaining routes can save the cities.
  const stories = new Map<string, Decision[]>();
  const risks = proveLoss<number>(visit => {
    function check(s: Society, turns: number, rewarded = false): number[] | undefined {
      if (s.failure) return depleted(s);
      if (turns >= (typeof window === 'number' ? window : window.until)) return;
      if (typeof window !== 'number' && turns === window.at && !rewarded) {
        if (!visit()) return;
        const options = window.alternatives(s.levels, s.path, s.horizon);
        return allBlocked(options.length, i => check({ ...s, levels: options[i] as Society['levels'] }, turns, true));
      }
      if (s.horizon && !stories.has(s.horizon)) stories.set(s.horizon, projectStory(base, s.horizon));
      const story = s.horizon ? stories.get(s.horizon)! : base;
      const step = nextCityDecision(world, s, story);
      if (!step) return s.horizon ? repairDeficit(s, projects[s.horizon].goals, reserves) : undefined;
      if (!visit()) return;
      return allBlocked(step.options.length, i => check(advance(s, step, i), turns + 1));
    }
    return check(next, completed);
  }, next.horizon ? 4096 : 512);
  return {
    next, risks: risks ?? [],
    failure: risks?.length ? unreachable(risks.map(i => domains[i])) : undefined,
  };
}
