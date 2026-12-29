import { civilizationStory, fateStory, type Fate } from './civilizations.ts';
import { milestones } from './culture.ts';
import { scoreBounds, type Question } from './scoreBounds.ts';
import { formatText, msg } from '../locales/index.ts';
import { allBlocked, proveLoss, unreachable } from './recovery.ts';
import type { RewardWindow } from './rareEvents.ts';
import { faculties, learn, mindWait, outcomes, target, type Lesson, type Mind } from './mind.ts';
import { communityWait, organize, socialAdvice, socialGoal, socialStory, traits, type Community } from './community.ts';
import { foundationAdvice, foundationGoal, resources, settle, settlementWait, type Foundation } from './foundation.ts';

type State = { scores: number[]; choices: number[] };
type Turn<S> = { next: S; risks: number[]; failure?: string };
function forecast<S extends State, T extends Turn<S>>(
  state: S, story: Question[], goal: number, wait: number[], labels: string[],
  play: (s: S, choice: number) => T,
  onLoss: (turn: T, risks: number[]) => T,
  window: number | RewardWindow,
  canWait: (i: number) => boolean = () => true,
  branch?: (s: S) => Question[],
  learning = false,
) {
  if (state.choices.length >= story.length) return [];
  const bounds = new Map<Question[], ReturnType<typeof scoreBounds>>();
  const index = state.choices.length;
  const choices = story[index].options.map((_, i) => i);
  if (canWait(index)) choices.push(choices.length);
  return choices.map(choice => {
    const turn = play(state, choice);
    if (turn.failure || turn.next.choices.length === story.length) return { ...turn, early: false };
    const risks = proveLoss<number>(visit => {
      function check(s: S, pending: number | RewardWindow): number[] | undefined {
        const index = s.choices.length;
        if (index === story.length || (typeof pending === 'number' && index >= pending)) return;
        if (typeof pending !== 'number' && index === pending.at) {
          const alternatives = pending.alternatives(s.scores, s.choices);
          return allBlocked(alternatives.length, i => check({ ...s, scores: alternatives[i] },
            pending.follow?.(s.choices, i) ?? pending.until));
        }
        const bonus = typeof pending === 'number'
          ? (pending >= story.length ? 0 : undefined) : pending.bonus;
        const route = branch?.(s) ?? story;
        // The second founding question still leads to three different stories.
        if (bonus !== undefined && !route[index].ways) {
          let bound = bounds.get(route);
          if (!bound) {
            bound = scoreBounds(route, goal, wait, learning);
            bounds.set(route, bound);
          }
          const missing = bound(s, bonus);
          if (missing?.length) return missing;
        }
        // Test actual combinations as well. Two meters can
        // each be reachable in isolation but require incompatible decisions.
        if (!visit()) return;
        // Find an actual continuation quickly when a resource is lagging.
        // Ordering only affects search cost, never which moves are available.
        const ranked = route[index].options.map(([, delta], i) => ({ i,
          gain: delta.reduce((v, d, j) => v + d * Math.max(1, goal + 3 - s.scores[j]), 0),
        })).sort((a, b) => b.gain - a.gain);
        return allBlocked(ranked.length + Number(canWait(index)), i => {
          const result = play(s, ranked[i]?.i ?? ranked.length);
          return result.failure ? result.risks : check(result.next, pending);
        });
      }
      return check(turn.next, window);
    }, 4096);
    if (!risks?.length) return { ...turn, early: false };
    return { ...onLoss({ ...turn, risks, failure: unreachable(risks.map(i => labels[i])) }, risks), early: true };
  });
}

export function mindOptions(state: Mind, story: Lesson[], beforeDiscovery: number | RewardWindow = Infinity) {
  const assess = (start: Mind) => forecast(start, story, target, mindWait, faculties,
    (s, i) => learn(s, story[s.choices.length], i, s.choices.length === story.length - 1),
    (turn, risks) => ({ ...turn, ending: outcomes[risks[0]] }), beforeDiscovery,
    i => !state.habitat || !milestones.includes(i), undefined, !!state.expanded && !!state.habitat);
  const original = assess(state);
  // A stranded generation may abandon its specialty once. Keep the actual
  // lesson and its consequences. Only offer the sacrifice if it gives a way out.
  if (!state.expanded || state.regrouped || !state.choices.length || !original.length ||
    original.some(o => !o.failure) || state.choices.length === story.length - 1) return original;
  const strongest = state.scores.indexOf(Math.max(...state.scores));
  if (state.scores[strongest] <= 8) return original;
  const scores = state.scores.map((n, i) => i === strongest ? n - 8 : Math.min(100, n + 10));
  const recovered = assess({ ...state, scores, regrouped: true });
  const loss = msg.regroup.lessons[strongest];
  return original.map((turn, i) => {
    const next = recovered[i];
    if (i === 3 || next.failure) return turn;
    return { ...next, duration: next.duration * 2, warning: formatText(msg.regroup.lessonCost, { skill: faculties[strongest] }),
      support: [loss, next.support].filter(Boolean).join(' ') };
  });
}

export function communityOptions(state: Community, mind: Mind, beforeDiscovery: number | RewardWindow = Infinity) {
  const story = socialStory(state, mind);
  return forecast(state, story, socialGoal, communityWait, traits,
    (s, i) => organize(s, story, i),
    (turn, risks) => ({ ...turn, advice: socialAdvice[risks[0]] }), beforeDiscovery);
}

export function settlementOptions(state: Foundation, story: Parameters<typeof settle>[1],
  beforeDiscovery: number | RewardWindow = Infinity, mind?: Mind) {
  const final = 'path' in state;
  const opening = final ? 1 : story[1]?.ways ? 2 : 0;
  // Until the player commits to a way or a destiny, each option can have
  // its own future crises, rewards and protections. Cache only this forecast.
  const routes = new Map<string, typeof story>();
  function branch(s: Foundation) {
    if (!mind || state.choices.length >= opening || s === state) return story;
    const key = s.choices.slice(0, opening).join();
    let route = routes.get(key);
    if (!route) {
      route = final ? fateStory(s as Fate, mind) : civilizationStory(story, mind, s);
      routes.set(key, route);
    }
    return route;
  }
  return forecast(state, story, foundationGoal, settlementWait, resources,
    (s, i) => settle(s, branch(s), i),
    (turn, risks) => ({ ...turn, warning: undefined, advice: final ? msg.culture.advice : state.way && state.way !== 'engineer' ? msg.culture.tips[risks[0]] : foundationAdvice[risks[0]] }),
    beforeDiscovery, i => i >= opening, branch);
}
