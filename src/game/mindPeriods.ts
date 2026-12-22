import { msg, formatText } from '../locales/index.ts';
import type { Lesson } from './mind.ts';

export const periods = [msg.lessons.periods.awakening, msg.lessons.periods.thinking, msg.lessons.periods.communication, msg.lessons.periods.empathy, msg.lessons.periods.recognition] as const;
export const periodLength = 5;
export const firstContact = 2 * periodLength + 1;
export const toolsStep = periodLength;

export function expandLessons(core: Lesson[], refuge: string, isolated: boolean): Lesson[] {
  // The ten legacy lessons keep their own scores. In the longer route,
  // teaching and cooperation compete with time spent on other skills.
  type Scores = Lesson['options'][number][1];
  function lesson(index: number, gains: [Scores, Scores, Scores]): Lesson {
    const source = core[index];
    return { ...source, options: source.options.map(([label, , s, w], i) => [label, gains[i], s, w]) };
  }
  const curiosity = lesson(0, [[7, 0, -3, 2], [1, 2, 3, 0], [14, 0, -14, 0]]);
  curiosity.why = msg.mind.curiosity.why;
  const memory = lesson(1, [[7, -3, 0, -5], [3, 3, 1, -2], [-3, 5, 2, 2]]);
  memory.why = msg.mind.memory.why;
  const tools = lesson(2, [[6, -2, -2, 4], [-2, 3, 1, 5], [0, -5, -16, -7]]);
  const singers = lesson(3, [[3, 5, 0, -3], [-3, 6, 2, 1], [4, -10, 3, 0]]);
  const weavers = lesson(4, [[-3, 2, 6, 0], [5, -3, 0, 4], [0, -6, -12, 0]]);
  const self = lesson(5, [[6, 2, -3, 0], [2, 3, 3, -2], [4, -12, -8, 0]]);
  const language = lesson(6, [[3, 5, -2, 0], [-3, 4, 2, 3], [0, -10, 3, -4]]);
  const culture = lesson(7, [[4, -5, -6, -12], [-2, 2, 2, 6], [3, -3, 3, 4]]);
  const experience = lesson(8, [[-2, 3, 5, 0], [2, 5, -3, 1], [3, -3, 2, 4]]);
  const reunion = lesson(9, [[3, 3, 3, 4], [6, 1, 1, 4], [1, 4, 6, 1]]);
  const awakening: Lesson[] = [
    curiosity, memory,
    {
      title: msg.lessons.imitation.title,
      why: msg.lessons.imitation.why,
      story: msg.lessons.imitation.story,
      question: msg.lessons.imitation.question,
      outcomes: [
        msg.lessons.imitation.choice1.outcome,
        msg.lessons.imitation.choice2.outcome,
        msg.lessons.imitation.choice3.outcome,
      ],
      options: [
        [msg.lessons.imitation.choice1.label, [6, 0, -2, 2]],
        [msg.lessons.imitation.choice2.label, [-3, 0, 2, 4]],
        [msg.lessons.imitation.choice3.label, [-2, 3, 1, 4]],
      ],
    },
    {
      title: msg.lessons.attention.title,
      story: msg.lessons.attention.story,
      question: msg.lessons.attention.question,
      outcomes: [
        msg.lessons.attention.choice1.outcome,
        msg.lessons.attention.choice2.outcome,
        msg.lessons.attention.choice3.outcome,
      ],
      options: [
        [msg.lessons.attention.choice1.label, [4, -4, -3, 0]],
        [msg.lessons.attention.choice2.label, [2, 4, -3, 1]],
        [msg.lessons.attention.choice3.label, [-2, 3, 6, 0]],
      ],
    },
    {
      title: msg.lessons.mentors.title,
      story: msg.lessons.mentors.story,
      question: msg.lessons.mentors.question,
      outcomes: [
        msg.lessons.mentors.choice1.outcome,
        msg.lessons.mentors.choice2.outcome,
        msg.lessons.mentors.choice3.outcome,
      ],
      options: [
        [msg.lessons.mentors.choice1.label, [0, 2, -2, 6]],
        [msg.lessons.mentors.choice2.label, [0, 5, 2, -3]],
        [msg.lessons.mentors.choice3.label, [1, -3, 5, -5]],
      ],
    },
  ];
  const thinking: Lesson[] = [
    tools,
    {
      title: msg.lessons.testing.title,
      story: msg.lessons.testing.story,
      question: msg.lessons.testing.question,
      outcomes: [
        msg.lessons.testing.choice1.outcome,
        msg.lessons.testing.choice2.outcome,
        msg.lessons.testing.choice3.outcome,
      ],
      options: [
        [msg.lessons.testing.choice1.label, [-4, 0, 4, 2]],
        [msg.lessons.testing.choice2.label, [7, -2, 0, 1]],
        [msg.lessons.testing.choice3.label, [1, 0, -2, 6]],
      ],
    },
    {
      title: msg.lessons.planning.title,
      story: msg.lessons.planning.story,
      question: msg.lessons.planning.question,
      outcomes: [
        msg.lessons.planning.choice1.outcome,
        msg.lessons.planning.choice2.outcome,
        msg.lessons.planning.choice3.outcome,
      ],
      options: [
        [msg.lessons.planning.choice1.label, [5, -3, 3, 0]],
        [msg.lessons.planning.choice2.label, [2, 1, -6, -2]],
        [msg.lessons.planning.choice3.label, [-2, 4, 2, 2]],
      ],
    },
    self,
    {
      title: msg.lessons.setback.title,
      story: msg.lessons.setback.story,
      question: msg.lessons.setback.question,
      outcomes: [
        msg.lessons.setback.choice1.outcome,
        msg.lessons.setback.choice2.outcome,
        msg.lessons.setback.choice3.outcome,
      ],
      options: [
        [msg.lessons.setback.choice1.label, [1, 2, -2, 5]],
        [msg.lessons.setback.choice2.label, [7, 0, -2, -2]],
        [msg.lessons.setback.choice3.label, [-2, 0, 6, -3]],
      ],
    },
  ];
  const communication: Lesson[] = [
    {
      title: msg.lessons.symbol.title,
      story: msg.lessons.symbol.story,
      question: msg.lessons.symbol.question,
      outcomes: [
        msg.lessons.symbol.choice1.outcome,
        msg.lessons.symbol.choice2.outcome,
        msg.lessons.symbol.choice3.outcome,
      ],
      options: [
        [msg.lessons.symbol.choice1.label, [0, -4, 3, 1]],
        [msg.lessons.symbol.choice2.label, [1, 6, -2, 0]],
        [msg.lessons.symbol.choice3.label, [-2, 1, 3, 4]],
      ],
    },
    singers, weavers, language,
    {
      title: msg.lessons.testimony.title,
      story: msg.lessons.testimony.story,
      question: msg.lessons.testimony.question,
      outcomes: [
        msg.lessons.testimony.choice1.outcome,
        msg.lessons.testimony.choice2.outcome,
        msg.lessons.testimony.choice3.outcome,
      ],
      options: [
        [msg.lessons.testimony.choice1.label, [0, 6, 2, -3]],
        [msg.lessons.testimony.choice2.label, [4, -5, 2, 0]],
        [msg.lessons.testimony.choice3.label, [1, 2, -2, 6]],
      ],
    },
  ];
  const community: Lesson[] = [
    {
      title: msg.lessons.care.title,
      why: msg.lessons.care.why,
      story: msg.lessons.care.story,
      question: msg.lessons.care.question,
      outcomes: [
        msg.lessons.care.choice1.outcome,
        msg.lessons.care.choice2.outcome,
        msg.lessons.care.choice3.outcome,
      ],
      options: [
        [msg.lessons.care.choice1.label, [-2, 2, 6, 0]],
        [msg.lessons.care.choice2.label, [2, -2, -6, 2]],
        [msg.lessons.care.choice3.label, [4, 3, -2, 0]],
      ],
    },
    {
      title: msg.lessons.intent.title,
      story: msg.lessons.intent.story,
      question: msg.lessons.intent.question,
      outcomes: [
        msg.lessons.intent.choice1.outcome,
        msg.lessons.intent.choice2.outcome,
        msg.lessons.intent.choice3.outcome,
      ],
      options: [
        [msg.lessons.intent.choice1.label, [5, -2, 3, -4]],
        [msg.lessons.intent.choice2.label, [-3, 1, 3, 5]],
        [msg.lessons.intent.choice3.label, [2, 5, -2, 0]],
      ],
    },
    {
      title: msg.lessons.empathy.title,
      story: msg.lessons.empathy.story,
      question: msg.lessons.empathy.question,
      outcomes: [
        msg.lessons.empathy.choice1.outcome,
        msg.lessons.empathy.choice2.outcome,
        msg.lessons.empathy.choice3.outcome,
      ],
      options: [
        [msg.lessons.empathy.choice1.label, [5, 0, -6, 0]],
        [msg.lessons.empathy.choice2.label, [-2, -2, 3, 5]],
        [msg.lessons.empathy.choice3.label, [-2, 3, 5, 0]],
      ],
    },
    culture, experience,
  ];
  const recognition: Lesson[] = [
    {
      title: msg.lessons.placeMemory.title,
      story: formatText(msg.lessons.placeMemory.story, { refuge }),
      question: msg.lessons.placeMemory.question,
      outcomes: [
        msg.lessons.placeMemory.choice1.outcome,
        msg.lessons.placeMemory.choice2.outcome,
        msg.lessons.placeMemory.choice3.outcome,
      ],
      options: [
        [msg.lessons.placeMemory.choice1.label, [6, 0, -3, 2]],
        [msg.lessons.placeMemory.choice2.label, [-3, -3, 4, 0]],
        [msg.lessons.placeMemory.choice3.label, [-3, 4, 1, 4]],
      ],
    },
    {
      title: msg.lessons.reserves.title,
      why: msg.lessons.reserves.why,
      scarcity: true,
      story: msg.lessons.reserves.story,
      question: msg.lessons.reserves.question,
      outcomes: [
        msg.lessons.reserves.choice1.outcome,
        msg.lessons.reserves.choice2.outcome,
        msg.lessons.reserves.choice3.outcome,
      ],
      options: [
        [msg.lessons.reserves.choice1.label, [4, -2, -10, 0]],
        [msg.lessons.reserves.choice2.label, [4, 3, -3, 2]],
        [msg.lessons.reserves.choice3.label, [-3, 2, 7, 0]],
      ],
    },
    {
      title: msg.lessons.recognition.title,
      story: msg.lessons.recognition.story,
      question: msg.lessons.recognition.question,
      outcomes: [
        msg.lessons.recognition.choice1.outcome,
        msg.lessons.recognition.choice2.outcome,
        msg.lessons.recognition.choice3.outcome,
      ],
      options: [
        [msg.lessons.recognition.choice1.label, [0, 4, 4, -3]],
        [msg.lessons.recognition.choice2.label, [6, -2, -3, 1]],
        [msg.lessons.recognition.choice3.label, [-2, 1, 2, 6]],
      ],
    },
    {
      title: msg.lessons.outsideFamily.title,
      story: isolated
        ? msg.lessons.outsideFamily.storyIsolated
        : msg.lessons.outsideFamily.storyDefault,
      question: msg.lessons.outsideFamily.question,
      outcomes: [
        isolated ? msg.lessons.outsideFamily.choice1.outcomeIsolated : msg.lessons.outsideFamily.choice1.outcomeDefault,
        msg.lessons.outsideFamily.choice2.outcome,
        msg.lessons.outsideFamily.choice3.outcome,
      ],
      options: [
        [isolated ? msg.lessons.outsideFamily.choice1.labelIsolated : msg.lessons.outsideFamily.choice1.labelDefault, [-2, 4, 2, 0]],
        [msg.lessons.outsideFamily.choice2.label, [5, -3, 2, 0]],
        [msg.lessons.outsideFamily.choice3.label, [1, 0, -3, 6]],
      ],
      cooperation: !isolated,
    },
    reunion,
  ];
  return [...awakening, ...thinking, ...communication, ...community, ...recognition];
}
