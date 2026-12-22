import { formatText, msg } from '../locales/index.ts';
import type { Decision, Society } from '../society.ts';
import type { System } from '../world.ts';


export const courses = ['union', 'partners', 'alone'] as const;
export type Course = (typeof courses)[number];
export const research = [msg.paths.monitoring, msg.paths.automation, msg.paths.efficiency];
// Keep the course keys stable for saved games.
export const governments = msg.paths.governments;
export const endings = msg.paths.endings;

export function chooseCourse(): Decision {
  return {
    project: 'course',
    title: msg.paths.government.title,
    why: msg.paths.government.why,
    story: msg.paths.government.story,
    question: msg.paths.government.question,
    options: [
      [msg.paths.government.choice1.label, [2, 8, 0, 0, -2], msg.paths.government.choice1.outcome],
      [msg.paths.government.choice2.label, [0, -3, 6, 3, 0], msg.paths.government.choice2.outcome],
      [msg.paths.government.choice3.label, [9, -8, 0, 0, 4], msg.paths.government.choice3.outcome],
    ],
  };
}

const researchCost = 2;
export const technology: Decision = {
  project: 'technology',
  title: msg.paths.researchChoice.title,
  why: msg.paths.researchChoice.why,
  story: msg.paths.researchChoice.story,
  question: formatText(msg.paths.researchChoice.question, { cost: researchCost }),
  options: [
    [
      msg.paths.researchChoice.choice1.label,
      [0, 0, 0, 6, -researchCost],
      msg.paths.researchChoice.choice1.outcome,
    ],
    [
      msg.paths.researchChoice.choice2.label,
      [0, 0, 10, 0, -researchCost],
      msg.paths.researchChoice.choice2.outcome,
    ],
    [
      msg.paths.researchChoice.choice3.label,
      [0, 0, 0, 0, -researchCost],
      msg.paths.researchChoice.choice3.outcome,
    ],
  ],
};
export function repairGain(s: Society, domain: number) {
  if (s.technology === 1 && domain === 2) return 25;
  return s.technology === 2 && domain === 4 ? 17 : 15;
}

export function adaptCampaign(story: Decision[], course: Course, w: System) {
  if (course === 'union') return story;
  if (course === 'partners') {
    story[0] = {
      title: msg.paths.trade.title,
      story: msg.paths.trade.story,
      question: msg.paths.trade.question,
      options: [
        [msg.paths.trade.choice1.label, [8, 8, 2, 10, -2], msg.paths.trade.choice1.outcome],
        [msg.paths.trade.choice2.label, [15, -4, 3, 12, -3], msg.paths.trade.choice2.outcome],
        [msg.paths.trade.choice3.label, [-4, 15, 12, 2, -3], msg.paths.trade.choice3.outcome],
      ],
    };
    story[10] = {
      title: msg.paths.expedition.title,
      story: msg.paths.expedition.story,
      question: msg.paths.expedition.question,
      options: [
        [msg.paths.expedition.choice1.label, [10, 10, 0, 6, -3], msg.paths.expedition.choice1.outcome],
        [msg.paths.expedition.choice2.label, [14, -5, 0, 8, 0], msg.paths.expedition.choice2.outcome],
        [msg.paths.expedition.choice3.label, [-2, 14, 9, 0, 0], msg.paths.expedition.choice3.outcome],
      ],
    };
    return story;
  }
  story[0] = {
    title: msg.paths.capital.title,
    story: msg.paths.capital.story,
    question: msg.paths.capital.question,
    options: [
      [msg.paths.capital.choice1.label, [14, 9, 0, 5, -2], msg.paths.capital.choice1.outcome],
      [msg.paths.capital.choice2.label, [22, -5, 0, 8, -2], msg.paths.capital.choice2.outcome],
      [msg.paths.capital.choice3.label, [0, 18, 8, 0, -2], msg.paths.capital.choice3.outcome],
    ],
  };
  story[1] = {
    title: msg.paths.knowledge.title,
    story: msg.paths.knowledge.story,
    question: msg.paths.knowledge.question,
    options: [
      [msg.paths.knowledge.choice1.label, [12, 6, 0, 11, -2], msg.paths.knowledge.choice1.outcome],
      [msg.paths.knowledge.choice2.label, [18, -7, 4, 0, 0], msg.paths.knowledge.choice2.outcome],
      [msg.paths.knowledge.choice3.label, [7, 12, 8, 0, 0], msg.paths.knowledge.choice3.outcome],
    ],
  };
  story[2] = {
    title: msg.paths.communities.title,
    story: msg.paths.communities.story,
    question: msg.paths.communities.question,
    options: [
      [msg.paths.communities.choice1.label, [5, 15, 8, 3, 0], msg.paths.communities.choice1.outcome],
      [msg.paths.communities.choice2.label, [13, -6, 9, 5, 0], msg.paths.communities.choice2.outcome],
      [msg.paths.communities.choice3.label, [-8, -17, 18, 0, 6], msg.paths.communities.choice3.outcome],
    ],
  };
  story[3].story =
    msg.paths.communityPlan;
  story[3].options[1][2] = msg.paths.noise;
  story[5].story = msg.paths.remoteLabs;
  story[5].options[1][2] = msg.paths.weakSound;
  story[5].options[2][2] = msg.paths.blueprints;
  story[9].options[1] = [msg.paths.sendEngineers, [8, -3, 6, 12, 0], msg.paths.repairEngineers];
  story[9].options[story[9].options.length - 1] = [
    msg.paths.localMasters,
    [0, 12, 0, 15, 0],
    msg.paths.repairLocal,
  ];
  story[10] = {
    title: msg.paths.trials.title,
    story: w.moons.length
      ? msg.paths.trials.storyClouds
      : msg.paths.trials.storyDefault,
    question: msg.paths.trials.question,
    options: [
      [msg.paths.trials.choice1.label, [12, 6, 0, 7, -4], msg.paths.trials.choice1.outcome],
      [msg.paths.trials.choice2.label, [6, 12, 6, 0, -2], msg.paths.trials.choice2.outcome],
      [
        msg.paths.trials.choice3.label,
        [4, -10, 0, 0, 7],
        msg.paths.trials.choice3.outcome,
      ],
    ],
  };
  story[12].story =
    msg.paths.longDistance;
  story[12].options[0][0] = msg.paths.archive;
  return story;
}
