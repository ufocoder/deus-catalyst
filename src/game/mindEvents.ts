import { msg } from '../locales/index.ts';
import type { Habitat } from '../morphology.ts';
import type { World } from '../world.ts';
import type { Lesson } from './mind.ts';

export type MindEvent = 'meteor' | 'current' | 'flood' | 'freeze' | 'vortex' | 'visitors';
export type Contact = 'exchange' | 'observe' | 'silence' | 'missed';

// Roll once per game, independently of the planet selected in the system.
export function rollMindEvents(random = Math.random) {
  return { visitors: random() < 1 / 5, disaster: Math.floor(random() * 3) };
}
export type MindEvents = ReturnType<typeof rollMindEvents>;

const crises: Record<Exclude<MindEvent, 'visitors' | 'freeze'>, Lesson> = {
  meteor: {
    event: 'meteor', title: msg.mindEvents.meteor.title,
    story: msg.mindEvents.meteor.story,
    question: msg.mindEvents.meteor.question,
    options: [
      [msg.mindEvents.meteor.choice1.label, [6, -2, 1, -3]],
      [msg.mindEvents.meteor.choice2.label, [-3, 5, 4, -2]],
      [msg.mindEvents.meteor.choice3.label, [2, -2, -8, 6]],
    ],
    outcomes: [msg.mindEvents.meteor.choice1.outcome, msg.mindEvents.meteor.choice2.outcome, msg.mindEvents.meteor.choice3.outcome],
  },
  current: {
    event: 'current', title: msg.mindEvents.current.title,
    story: msg.mindEvents.current.story,
    question: msg.mindEvents.current.question,
    options: [
      [msg.mindEvents.current.choice1.label, [5, -2, 2, -3]],
      [msg.mindEvents.current.choice2.label, [-2, 5, -3, 5]],
      [msg.mindEvents.current.choice3.label, [-3, 1, 7, -4]],
    ],
    outcomes: [msg.mindEvents.current.choice1.outcome, msg.mindEvents.current.choice2.outcome, msg.mindEvents.current.choice3.outcome],
  },
  flood: {
    event: 'flood', title: msg.mindEvents.flood.title,
    story: msg.mindEvents.flood.story,
    question: msg.mindEvents.flood.question,
    options: [
      [msg.mindEvents.flood.choice1.label, [5, -2, 2, -3]],
      [msg.mindEvents.flood.choice2.label, [-2, 5, -3, 5]],
      [msg.mindEvents.flood.choice3.label, [-3, 1, 7, -4]],
    ],
    outcomes: [msg.mindEvents.flood.choice1.outcome, msg.mindEvents.flood.choice2.outcome, msg.mindEvents.flood.choice3.outcome],
  },
  vortex: {
    event: 'vortex', title: msg.mindEvents.vortex.title,
    story: msg.mindEvents.vortex.story,
    question: msg.mindEvents.vortex.question,
    options: [
      [msg.mindEvents.vortex.choice1.label, [6, -2, 1, -3]],
      [msg.mindEvents.vortex.choice2.label, [-3, 2, 6, -2]],
      [msg.mindEvents.vortex.choice3.label, [-2, 6, -3, 4]],
    ],
    outcomes: [msg.mindEvents.vortex.choice1.outcome, msg.mindEvents.vortex.choice2.outcome, msg.mindEvents.vortex.choice3.outcome],
  },
};

const visit: Lesson = {
  event: 'visitors', title: msg.mindEvents.visitors.title,
  story: msg.mindEvents.visitors.story,
  question: msg.mindEvents.visitors.question,
  options: [
    [msg.mindEvents.visitors.choice1.label, [2, 8, -5, 4]],
    [msg.mindEvents.visitors.choice2.label, [7, -4, -2, 4]],
    [msg.mindEvents.visitors.choice3.label, [-3, -4, 8, 1]],
  ],
  outcomes: [
    msg.mindEvents.visitors.choice1.outcome,
    msg.mindEvents.visitors.choice2.outcome,
    msg.mindEvents.visitors.choice3.outcome,
  ],
};

export function applyMindEvents(steps: Lesson[], kind: World['kind'], events: MindEvents, habitat: Habitat) {
  const freeze: Lesson = {
    event: 'freeze', title: msg.createGame.cold[kind],
    story: msg.mindEvents.freeze.story[kind],
    question: msg.mindEvents.freeze.question,
    options: [
      [msg.mindEvents.freeze.choice1.label, [5, -3, 2, -2]],
      [msg.mindEvents.freeze.choice2.label, [-3, 2, 6, -2]],
      [msg.mindEvents.freeze.choice3.label, [2, -2, -4, 7]],
    ],
    outcomes: [msg.mindEvents.freeze.choice1.outcome, msg.mindEvents.freeze.choice2.outcome, msg.mindEvents.freeze.choice3.outcome],
  };
  // Keep the original rocky-world costs when a flying group encounters a storm.
  const local: Lesson = kind === 'icy' ? freeze : kind === 'giant' ? crises.vortex
    : habitat === 'air' ? {
      ...crises.vortex,
      options: crises.vortex.options.map(([label], i) => [label, crises.flood.options[i][1]]),
    } : habitat === 'water' ? crises.current : crises.flood;
  steps[7] = [crises.meteor, local, freeze][events.disaster];
  if (events.visitors) steps[17] = visit;
}
