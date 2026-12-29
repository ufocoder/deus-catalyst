import { possibleLearningGain } from './learning.ts';
import { legacyStrength } from './formLegacy.ts';
import type { Foundation, Dilemma } from './foundation.ts';
import { cooperationBonus, scarcityMinimum, type Mind } from './mind.ts';

export type Question = {
  options: [string, number[], ...unknown[]][];
  scarcity?: boolean;
  cooperation?: boolean;
  protection?: Dilemma['protection'];
  practice?: Dilemma['practice'];
  usePractice?: Dilemma['usePractice'];
  ways?: Dilemma['ways'];
  danger?: string;
};

// A trade can repair food or trust, but rarely both. For each nonempty
// subset of meters, bound the total that one sequence of decisions can earn.
const groups = Array.from({ length: 15 }, (_, i) =>
  [0,1,2,3].filter(j => (i + 1) & (1 << j)));

export function scoreBounds(story: Question[], goal: number, wait: number[], learning = false) {
  const futureAffinity = (field: number) => story.map((_, i) => story.slice(i).reduce((sum, step) =>
    sum + Math.max(0, ...step.options.map(o => typeof o[field] === 'number' ? o[field] : 0)), 0));
  const singers = futureAffinity(2), weavers = futureAffinity(3);
  const joint = story.flatMap((step, i) => step.cooperation ? [i] : []);
  const limits = groups.map(group => {
    const need = Array<number>(story.length + 1);
    need[story.length] = group.length * goal;
    for (let i = story.length - 1; i >= 0; i--) {
      const step = story[i];
      const sum = (delta: number[]) => group.reduce((v, j) => v + delta[j], 0);
      const best = Math.max(sum(wait), ...step.options.map((o, j) => sum(o[1]) + (learning ? possibleLearningGain(i, j, group) : 0)));
      const extra = step.practice === 'eco' && group.includes(0) ? 4 :
        step.practice === 'bio' && i + 2 < story.length && group.some(j => j < 3) ? 9 :
        step.practice === 'info' && group.some(j => j < 3) ? 9 : 0;
      // Optimistic upper bound for the follow-up, including delayed rewards.
      const use = step.usePractice;
      const bonus = use === 'sym' ? 8 :
        use === 'bio' && group.some(j => j < 3) ? 4 :
        use === 'info' && group.some(j => j < 3) ? 9 :
        use === 'nomad' && group.includes(0) ? 8 :
        use === 'eco' && group.includes(0) ? 4 : 0;
      const floor = step.scarcity && group.includes(2) ? scarcityMinimum + group.length - 1 : group.length;
      need[i] = Math.max(floor, need[i + 1]) - best - extra - bonus;
    }
    return { group, need };
  });
  const protections = story.flatMap(({ protection }, at) => protection ? [{ ...protection, at }] : []);
  return (state: Foundation & Partial<Pick<Mind, 'isolated' | 'singers' | 'weavers' | 'guide' | 'guides'>>, bonus = 0) => {
    const i = state.choices.length;
    const p = state.practice;
    const path = 'singers' in state ? undefined : 'path' in state ? state.path : state.way;
    const remaining = story.slice(i);
    const shared = state.isolated ? 0 : joint.filter(n => n >= i).length * cooperationBonus;
    const camps = path === 'nomad' || path === 'sym'
      ? remaining.filter(q => q.practice === path).length : 0;
    // The last stop of a circuit starts the next one.
    const stops = (p?.kind === 'nomad' ? p.stops.length : 0) + camps;
    const circles = path === 'nomad' ? Math.floor(Math.max(0, stops - 1) / 2) : 0;
    const help = path === 'sym' ? 8 * Math.min(remaining.filter(q => q.danger).length,
      (p?.kind === 'sym' ? p.colonies : 0) + 2 * camps) : 0;
    for (const { group, need } of limits) {
      let total = help + bonus + (state.formLegacy && !state.formLegacy.benefit ? legacyStrength : 0);
      // Include the single remaining mentor, council or workshop reward.
      if (state.formLegacy && !('path' in state)) {
        const deadline = 'singers' in state ? 18 : 'crisis' in state ? 9 : 13;
        if (i <= deadline && deadline < story.length) total++;
      }
      for (const j of group) {
        total += state.scores[j];
        if (shared && ((j === 1 && ((state.singers ?? 0) + singers[i] >= 8)) ||
          (j === 2 && state.guide && (state.guides ?? 0) >= 8) ||
          (j === 3 && ((state.weavers ?? 0) + weavers[i] >= 8)))) total += shared;
      }
      if (p?.kind === 'bio' && group.includes(p.crop) && p.left <= remaining.length) total += p.grafted ? 13 : 9;
      if (p?.kind === 'info' && group.includes(p.backup)) total += p.double ? 18 : 9;
      if (circles) total += circles * ((group.includes(2) ? 9 : 0) + (group.includes(3) ? 6 : 0));
      for (const bonus of protections) {
        if (bonus.at >= i && group.includes(bonus.resource) &&
          (bonus.turn >= i || state.choices[bonus.turn] === bonus.choice)) total += bonus.gain;
      }
      // Retreat costs more than it restores. Only a group that excludes
      // the donor can profit, and never during the final treaty.
      if (path && group.length < 4 && !state.retreated && remaining.length > 1) total += 12;
      if (total < need[i]) return group.filter(j => state.scores[j] < goal);
    }
  };
}
