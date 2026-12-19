import { msg } from '../locales/index.ts';
import type { Decision, Society } from '../society.ts';
import { endings } from './paths.ts';

export const routes = [
  ['flight', 'machines'],
  ['wanderers', 'seeds'],
  ['digital', 'contact'],
] as const;
export type Horizon = (typeof routes)[number][number];
type Project = {
  title: string;
  start: string;
  goals: Society['levels'];
  action: string;
  ending: string;
  caption: string;
  stages: Decision[];
};

// Each solution funds one priority at the expense of another. The forecast
// and the actual turn both consume the same vectors through advance().
const effects = {
  council: [7, 7, 2, 4, -4],
  build: [1, 1, 13, -2, -3],
  network: [1, 1, -3, 14, -3],
  reserve: [-2, -2, 1, -3, 15],
  share: [3, 3, 4, 4, -1],
  scale: [-7, -7, 16, 5, -6],
  relay: [-5, -5, -3, 18, 3],
  power: [-4, -4, -6, 2, 20],
} satisfies Record<string, Society['levels']>;
type EffectId = keyof typeof effects;
function stage(text: typeof msg.projects.flight.watch, ...changes: [EffectId, EffectId, EffectId]): Decision {
  const { title, story, question, choice1, choice2, choice3 } = text;
  return {
    title,
    story,
    question,
    options: [choice1, choice2, choice3].map(({ label, outcome }, i) => [label, effects[changes[i]], outcome]),
  };
}

export const direction: Decision = {
  project: 'direction',
  title: msg.projects.directions.title,
  story: msg.projects.directions.story,
  question: msg.projects.directions.question,
  options: [
    [msg.projects.directions.choice1.label, [0, 0, 6, 0, 0], msg.projects.directions.choice1.outcome],
    [msg.projects.directions.choice2.label, [3, 3, 0, 0, 0], msg.projects.directions.choice2.outcome],
    [msg.projects.directions.choice3.label, [0, 0, 0, 6, 0], msg.projects.directions.choice3.outcome],
  ],
};
export const projects: Record<Horizon, Project> = {
  flight: {
    title: msg.projects.flight.title,
    start: msg.projects.flight.start,
    goals: [55, 55, 60, 65, 65],
    action: msg.projects.flight.action,
    ending: '',
    caption: msg.projects.flight.caption,
    stages: [
      stage(msg.projects.flight.watch, 'share', 'network', 'build'),
      stage(msg.projects.flight.check, 'reserve', 'network', 'council'),
      stage(msg.projects.flight.launchWindow, 'council', 'build', 'power'),
    ],
  },
  wanderers: {
    title: msg.projects.wanderers.title,
    start: msg.projects.wanderers.start,
    goals: [65, 65, 50, 55, 65],
    action: msg.projects.wanderers.action,
    ending:
      msg.projects.wanderers.ending,
    caption: msg.projects.wanderers.caption,
    stages: [
      stage(msg.projects.wanderers.sky, 'share', 'build', 'reserve'),
      stage(msg.projects.wanderers.cover, 'reserve', 'council', 'network'),
      stage(msg.projects.wanderers.weightlessness, 'build', 'share', 'power'),
      stage(msg.projects.wanderers.night, 'network', 'council', 'reserve'),
      stage(msg.projects.wanderers.cradle, 'share', 'scale', 'council'),
      stage(msg.projects.wanderers.light, 'reserve', 'council', 'relay'),
    ],
  },
  seeds: {
    title: msg.projects.seeds.title,
    start: msg.projects.seeds.start,
    goals: [55, 55, 70, 55, 65],
    action: msg.projects.seeds.action,
    ending:
      msg.projects.seeds.ending,
    caption: msg.projects.seeds.caption,
    stages: [
      stage(msg.projects.seeds.map, 'network', 'share', 'reserve'),
      stage(msg.projects.seeds.archive, 'council', 'build', 'reserve'),
      stage(msg.projects.seeds.capsule, 'build', 'share', 'reserve'),
      stage(msg.projects.seeds.dispersal, 'share', 'scale', 'network'),
      stage(msg.projects.seeds.awakening, 'reserve', 'network', 'build'),
      stage(msg.projects.seeds.message, 'council', 'relay', 'share'),
    ],
  },
  digital: {
    title: msg.projects.digital.title,
    start: msg.projects.digital.start,
    goals: [55, 55, 60, 75, 70],
    action: msg.projects.digital.action,
    ending:
      msg.projects.digital.ending,
    caption: msg.projects.digital.caption,
    stages: [
      stage(msg.projects.digital.memory, 'network', 'council', 'build'),
      stage(msg.projects.digital.consent, 'share', 'council', 'network'),
      stage(msg.projects.digital.home, 'build', 'share', 'reserve'),
      stage(msg.projects.digital.pause, 'network', 'scale', 'power'),
      stage(msg.projects.digital.lostDay, 'relay', 'share', 'build'),
      stage(msg.projects.digital.lastShift, 'build', 'network', 'reserve'),
    ],
  },
  contact: {
    title: msg.projects.contact.title,
    start: msg.projects.contact.start,
    goals: [65, 65, 50, 80, 55],
    action: msg.projects.contact.action,
    ending:
      msg.projects.contact.ending,
    caption: msg.projects.contact.caption,
    stages: [
      stage(msg.projects.contact.rhythm, 'share', 'build', 'network'),
      stage(msg.projects.contact.numbers, 'reserve', 'network', 'council'),
      stage(msg.projects.contact.voice, 'council', 'share', 'relay'),
      stage(msg.projects.contact.silence, 'council', 'build', 'reserve'),
      stage(msg.projects.contact.mirror, 'network', 'share', 'reserve'),
      {
        ...stage(msg.projects.contact.reply, 'council', 'network', 'share'),
        storyByPreviousChoice: [
          msg.projects.contact.reply.afterNumbers,
          msg.projects.contact.reply.afterMelody,
          msg.projects.contact.reply.afterRhythm,
        ],
      },
    ],
  },
  machines: {
    title: msg.projects.machines.title,
    start: msg.projects.machines.start,
    goals: [55, 55, 75, 55, 75],
    action: msg.projects.machines.action,
    ending:
      msg.projects.machines.ending,
    caption: msg.projects.machines.caption,
    stages: [
      stage(msg.projects.machines.body, 'share', 'build', 'network'),
      stage(msg.projects.machines.sleepless, 'build', 'reserve', 'council'),
      stage(msg.projects.machines.autonomy, 'share', 'scale', 'network'),
      stage(msg.projects.machines.heirs, 'power', 'reserve', 'council'),
      stage(msg.projects.machines.flaw, 'network', 'share', 'reserve'),
      stage(msg.projects.machines.freedom, 'build', 'council', 'share'),
    ],
  },
};

export const proposals: Decision[] = [
  [
    msg.projects.proposals.engineering.story,
    msg.projects.proposals.engineering.question,
    msg.projects.proposals.engineering.choice1,
    msg.projects.proposals.engineering.choice2,
  ],
  [
    msg.projects.proposals.biology.story,
    msg.projects.proposals.biology.question,
    msg.projects.proposals.biology.choice1,
    msg.projects.proposals.biology.choice2,
  ],
  [
    msg.projects.proposals.signals.story,
    msg.projects.proposals.signals.question,
    msg.projects.proposals.signals.choice1,
    msg.projects.proposals.signals.choice2,
  ],
].map(([story, question, first, second], i) => ({
  project: 'horizon',
  title: msg.projects.proposal.title,
  story,
  question,
  options: [first, second].map((label, j) => [
    label,
    [0, 0, 0, 0, 0],
    projects[routes[i][j]].start,
  ]),
}));

export function projectStory(story: Decision[], horizon: Horizon) {
  return [...story.slice(0, horizon === 'flight' ? 13 : 10), ...projects[horizon].stages];
}

export function outcome(s: Society) {
  if (s.horizon === 'flight') return endings[s.course!];
  const legacy =
    s.course === 'alone'
      ? msg.projects.legacy.capital
      : s.course === 'union'
        ? msg.projects.legacy.council
        : msg.projects.legacy.union;
  return projects[s.horizon!].ending + ' ' + legacy;
}
