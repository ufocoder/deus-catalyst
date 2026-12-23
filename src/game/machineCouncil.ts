import type { Decision, Society } from '../society.ts';
import { msg } from '../locales/index.ts';
import { projects } from './horizons.ts';

const copy = msg.machineCouncil;
// The first three options retain their old indices. Only an explicit fourth
// answer delegates authority, including when a player resumes an older run.
const mandates = {
  energy: [3, -4, 0, 0, 23],
  factories: [4, -5, 18, 2, -3],
  network: [5, -4, 0, 20, 0],
} satisfies Record<string, Society['levels']>;
export type Mandate = keyof typeof mandates;
const responses = {
  disconnect: [-10, 0, 0, -15, 0],
  isolate: [-20, 0, 0, -30, 0],
  share: [0, 6, 0, -5, 0],
  surrender: [0, 0, 0, 0, 0],
} satisfies Record<string, Society['levels']>;
export type CouncilVote = keyof typeof responses;

export function machineDecision(s: Society, story: Decision[], step?: Decision): Decision | undefined {
  if (s.horizon !== 'machines' || s.technology !== 1 || step?.event) return step;
  const turn = s.path.length;
  const previous = story[turn - 1]?.mandate;
  const warning = previous && s.path[turn - 1] === 3 ? copy[previous].outcome : undefined;
  if (step) {
    if (!step.mandate) return warning ? { ...step, legacy: warning } : step;
    const choice = copy[step.mandate];
    return {
      ...step, legacy: warning,
      options: [...step.options, [choice.label, mandates[step.mandate], choice.outcome]],
      why: ['', '', '', choice.why],
    };
  }
  // Hold the vote after project repairs. A refusal consumes only surplus
  // capacity, so it cannot strand a city that has already spent its reserves.
  const [science, unity, , links] = s.levels;
  if (turn !== story.length || science < 80 || links < 85 ||
      projects.machines.goals.some((goal, i) => s.levels[i] < goal) ||
      story.filter((d, i) => d.mandate && s.path[i] === 3).length !== 3) return;
  const vote: CouncilVote[] = [unity < 58 ? 'isolate' : 'disconnect'];
  if (unity >= 60) vote.push('share');
  if (unity <= 65) vote.push('surrender');
  return {
    vote, title: copy.title, question: copy.question,
    story: copy.story + ' ' + (unity < 58 ? copy.fragmented : unity < 60 ? copy.divided : unity <= 65 ? copy.contested : copy.united),
    options: vote.map(id => [copy[id].label, responses[id], copy[id].outcome]),
    why: vote.map(id => copy[id].why),
  };
}
