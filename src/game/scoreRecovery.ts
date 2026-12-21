import { msg } from '../locales/index.ts';
import { allBlocked, proveLoss, unreachable } from './recovery.ts';
import { cooperationBonus, faculties, learn, mindWait, outcomes, scarcityMinimum, target, type Lesson, type Mind } from './mind.ts';
import { communityWait, organize, socialAdvice, socialGoal, socialStory, traits, type Community } from './community.ts';
import { foundationAdvice, foundationGoal, resources, settle, settlementWait, type Foundation } from './foundation.ts';

type State = { scores: number[]; choices: number[] };
type Turn<S> = { next: S; risks: number[]; failure?: string };
type Question = {
  options: [string, number[], ...unknown[]][];
  scarcity?: boolean;
  cooperation?: boolean;
  protection?: { turn: number; choice: number; resource: number; gain: number };
};

// Work backwards from mandatory checks. Give each meter its own best
// alternative, including any help that hasn't been ruled out by past choices.
function minimums(state: State, story: Question[], goal: number, wait: number[]) {
  const floors: number[][] = [];
  floors[story.length] = state.scores.map(() => goal);
  for (let i = story.length - 1; i >= state.choices.length; --i) {
    const step = story[i];
    const p = step.protection;
    const help = p && (p.turn >= state.choices.length || state.choices[p.turn] === p.choice) ? p : undefined;
    floors[i] = floors[i + 1].map((need, j) => {
      const best = Math.max(wait[j], ...step.options.map(([, delta], choice) =>
        delta[j] + (step.cooperation && choice === 0 && (j === 1 || j === 3 || (j === 2 && 'guide' in state)) ? cooperationBonus : 0)));
      const checkpoint = j === 2 && step.scarcity ? scarcityMinimum : 1;
      return Math.max(checkpoint, need) - best - (help?.resource === j ? help.gain : 0);
    });
  }
  return floors;
}

function forecast<S extends State, T extends Turn<S>>(
  state: S, story: Question[], goal: number, wait: number[], labels: string[],
  play: (s: S, choice: number) => T,
  onLoss: (turn: T, risks: number[]) => T,
  beforeDiscovery: number,
) {
  if (state.choices.length >= story.length) return [];
  return [0, 1, 2, 3].map(choice => {
    const turn = play(state, choice);
    if (turn.failure || turn.next.choices.length === story.length) return { ...turn, early: false };
    const floors = beforeDiscovery < story.length ? undefined : minimums(turn.next, story, goal, wait);
    const risks = proveLoss<number>(visit => {
      function check(s: S): number[] | undefined {
        const index = s.choices.length;
        if (index === story.length || index >= beforeDiscovery) return;
        const missing = floors ? s.scores.flatMap((score, i) => score < floors[index][i] ? [i] : []) : [];
        if (missing.length) return missing;
        // Test actual combinations as well. Two meters can
        // each be reachable in isolation but require incompatible decisions.
        if (!visit()) return;
        return allBlocked(4, i => {
          const result = play(s, i);
          return result.failure ? result.risks : check(result.next);
        });
      }
      return check(turn.next);
    });
    if (!risks?.length) return { ...turn, early: false };
    return { ...onLoss({ ...turn, risks, failure: unreachable(risks.map(i => labels[i])) }, risks), early: true };
  });
}

export function mindOptions(state: Mind, story: Lesson[], beforeDiscovery = Infinity) {
  return forecast(state, story, target, mindWait, faculties,
    (s, i) => learn(s, story[s.choices.length], i, s.choices.length === story.length - 1),
    (turn, risks) => ({ ...turn, ending: outcomes[risks[0]] }), beforeDiscovery);
}

export function communityOptions(state: Community, mind: Mind, beforeDiscovery = Infinity) {
  const story = socialStory(state, mind);
  return forecast(state, story, socialGoal, communityWait, traits,
    (s, i) => organize(s, story, i),
    (turn, risks) => ({ ...turn, advice: socialAdvice[risks[0]] }), beforeDiscovery);
}

export function settlementOptions(state: Foundation, story: Parameters<typeof settle>[1], beforeDiscovery = Infinity) {
  return forecast(state, story, foundationGoal, settlementWait, resources,
    (s, i) => settle(s, story, i),
    (turn, risks) => ({ ...turn, advice: 'path' in state ? msg.culture.advice : state.way && state.way !== 'engineer' ? msg.culture.tips[risks[0]] : foundationAdvice[risks[0]] }), beforeDiscovery);
}
