import { msg } from '../locales/index.ts';
import type { Mind } from './mind.ts';

const c = msg.mindLife;
export const learningGain = 2;

// Only the expanded campaign records these choices. Reconstruct the skill on
// load and on undo, without serialising a second copy of the group's history.
export function foragingSkill(path: readonly number[]) {
  if (path.length <= 5 || path[5] === 3) return;
  const lost = path[9] === 2 || path[9] === 3;
  if (path[18] === 2) return lost ? 'recovered' : 'many';
  if (lost) return 'partial';
  if (path[9] === 0 || path[5] === 1) return 'many';
  return 'few';
}

type Rule = { answer: number; stat: number; note: string; applies: (path: readonly number[]) => boolean };
const lessons: Record<number, Rule[]> = {
  2: [c.rhythm, c.watch, c.teach].map((note, answer) =>
    ({ answer, stat: [0, 1, 3][answer], note, applies: p => p[1] === answer })),
  5: [
    { answer: 0, stat: 0, note: c.personal, applies: p => p[4] === 0 },
    { answer: 1, stat: 3, note: c.shared, applies: p => p[4] === 1 },
    { answer: 0, stat: 2, note: c.fed, applies: p => p[4] === 2 },
  ],
  9: [
    { answer: 1, stat: 0, note: c.compare, applies: p => p[6] === 1 },
    { answer: 0, stat: 3, note: c.peer, applies: p => p[6] === 2 },
  ],
  14: [{ answer: 0, stat: 1, note: c.warning, applies: p => p[10] === 1 }],
  20: [{ answer: 2, stat: 0, note: c.specialists, applies: p => p[18] === 0 }],
  21: [{ answer: 2, stat: 2, note: c.reserve, applies: p => {
    const skill = foragingSkill(p);
    return skill === 'many' || skill === 'recovered';
  }}],
  22: [
    { answer: 0, stat: 1, note: c.archive, applies: p => p[18] === 1 },
    { answer: 2, stat: 3, note: c.practice, applies: p => p[18] === 2 },
  ],
};

export function learningReward(m: Mind, answer: number) {
  if (!m.expanded || !m.habitat || answer === 3) return;
  return lessons[m.choices.length]?.find(r => r.answer === answer && r.applies(m.choices));
}

// At most one compatible reward can improve a given set of scores.
export function possibleLearningGain(turn: number, answer: number, group: number[]) {
  return lessons[turn]?.some(r => r.answer === answer && group.includes(r.stat)) ? learningGain : 0;
}
