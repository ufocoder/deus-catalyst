import { applyLegacy, profiles, type FormLegacy, freshLegacy, legacyNote } from './formLegacy.ts';
import { practiceTurn, type Practice } from './practices.ts';
import type { LivingWay, Way } from './civilizations.ts';
import { msg, formatText } from '../locales/index.ts';
import { charter, type Charter, type Community } from './community.ts';
import type { DiscoveryFilm, FoundationFilm } from './films.ts';
import { diplomats, neighbourName } from './neighbours.ts';
import type { Mind } from './mind.ts';
import type { SettlementPlan } from './settlements.ts';

export const resources = [msg.foundation.resources.food, msg.foundation.resources.craft, msg.foundation.resources.trade, msg.foundation.resources.trust];
export const foundationGoal = 50;
export const foundationTime = { decision: 0.01, wait: 0.013 };
export type Foundation = {
  workshop?: number;
  formLegacy?: FormLegacy;
  way?: Way; practice?: Practice; retreated?: boolean; scores: number[]; choices: number[]; charter?: Charter };
type Option = [label: string, change: [number, number, number, number], outcome: string];
export type Dilemma = {
  workshop?: boolean;
  partnerAid?: boolean;
  practice?: LivingWay;
  usePractice?: LivingWay;
  why?: string[];
  ways?: Way[];
  title: string;
  story: string;
  question: string;
  options: [Option, Option, Option, ...Option[]];
  danger?: string;
  film?: FoundationFilm | DiscoveryFilm;
  // A past decision can mitigate the next crisis, even when the player waits.
  protection?: { turn: number; choice: number; resource: number; gain: number; note: string };
};

export function communityBonuses(community: Community, pact: Charter) {
  // Prosperity feeds the stores, autonomy helps crafts, order protects trade.
  const bonuses = [3, 1, 2, 0].map(stat => Math.floor((community.scores[stat] - 50) / 6));
  bonuses[pact.resource] += 5;
  bonuses[[3, 2, 1][pact.value]] += 3;
  return bonuses;
}

export function firstSettlement(mind: Mind, community?: Community): Foundation {
  // Culture preserves food preparation, reasoning supports tools, language enables trade.
  const scores = [3, 0, 1, 2].map(i => 35 + Math.round((mind.scores[i] - 50) / 5));
  const lineage = freshLegacy(mind.formLegacy?.id);
  if (!community) return { ...lineage, scores, choices: [] };
  const pact = charter(community, mind);
  communityBonuses(community, pact).forEach((bonus, i) => scores[i] += bonus);
  return { ...lineage, scores, choices: [], charter: pact };
}

export function tradition(mind: Mind, form?: string) {
  if (form === msg.forms.star) return 'star';
  if (form === msg.forms.jellyfish) return 'jelly';
  return mind.path;
}

export function foundationStory(medium: SettlementPlan['medium'], mind: Mind, pact?: Charter, form?: string): Dilemma[] {
  const { craft, school } = msg.speciesTraditions[tradition(mind, form)] ?? msg.foundation;
  const surroundings = msg.foundation.surroundings[medium];
  const { disaster, rebuild } = surroundings;
  const discovery = mind.ice ? msg.iceLineage[mind.ice].discovery : surroundings.discovery;
  const harvest = mind.ice ? msg.iceLineage[mind.ice].harvest : surroundings.harvest;
  const arrival = pact?.home === 2 ? msg.foundation.arrival.nomads
    : pact?.way === 2 ? msg.foundation.arrival.solitary : '';
  const { allied: friends, friend } = diplomats(mind);
  const visit = !mind.isolated && (mind[friend] ?? 0) >= 0 ? msg.neighbourProgress[friend] : undefined;
  const delegation = visit && pact?.delegate === friend;
  const guests = msg.foundation.guests;
  const workshop: Option[1] = [-7, friends ? 15 : 10, 4, delegation ? 6 : 1];
  if (visit) {
    // Whistles build trust, looms improve craft, maps open trade routes.
    const specialty = { singers: 3, weavers: 1, guides: 2 }[friend];
    workshop[specialty] += 3;
  }
  return [
    {
      film: 'harvest',
      title: msg.foundation.food.title, story: formatText(msg.foundation.food.story, { arrival, discovery }),
      question: msg.foundation.food.question,
      options: [
        [harvest, [12, 3, -9, 0], msg.foundation.food.choice1.outcome],
        [msg.foundation.food.choice2.label, [5, 10, 0, -9], msg.foundation.food.choice2.outcome],
        [msg.foundation.food.choice3.label, [3, -7, 9, 3], msg.foundation.food.choice3.outcome],
      ],
    },
    {
      title: msg.foundation.surplus.title, story: msg.foundation.surplus.story,
      question: msg.foundation.surplus.question,
      options: [
        [msg.foundation.surplus.choice1.label, [12, -9, 0, 3], msg.foundation.surplus.choice1.outcome],
        [msg.foundation.surplus.choice2.label, [6, 7, -9, 0], msg.foundation.surplus.choice2.outcome],
        [msg.foundation.surplus.choice3.label, [-9, 0, 11, 4], msg.foundation.surplus.choice3.outcome],
      ],
    },
    {
      title: craft.title, story: craft.story,
      question: craft.question,
      options: [
        [craft.choice1.label, [-9, 8, 0, 7], craft.choice1.outcome],
        [craft.choice2.label, [4, 10, 0, -10], craft.choice2.outcome],
        [craft.choice3.label, [7, 0, 8, -9], craft.choice3.outcome],
      ],
    },
    {
      title: msg.foundation.suppliesSpoil.title, danger: msg.hazards.hunger,
      story: msg.foundation.suppliesSpoil.story,
      question: msg.foundation.suppliesSpoil.question,
      protection: { turn: 1, choice: 1, resource: 0, gain: 8, note: msg.foundation.suppliesSpoil.protection },
      options: [
        [msg.foundation.suppliesSpoil.choice1.label, [-12, 0, 0, 11], msg.foundation.suppliesSpoil.choice1.outcome],
        [msg.foundation.suppliesSpoil.choice2.label, [7, -12, 5, 0], msg.foundation.suppliesSpoil.choice2.outcome],
        [msg.foundation.suppliesSpoil.choice3.label, [-7, 12, 0, -5], msg.foundation.suppliesSpoil.choice3.outcome],
      ],
    },
    {
      title: msg.foundation.tradeRoutes.title, story: msg.foundation.tradeRoutes.story,
      question: msg.foundation.tradeRoutes.question,
      options: [
        [msg.foundation.tradeRoutes.choice1.label, [-7, 4, 11, 0], msg.foundation.tradeRoutes.choice1.outcome],
        [msg.foundation.tradeRoutes.choice2.label, [-8, 0, 8, 5], msg.foundation.tradeRoutes.choice2.outcome],
        [msg.foundation.tradeRoutes.choice3.label, [10, -9, 3, 0], msg.foundation.tradeRoutes.choice3.outcome],
      ],
    },
    {
      title: msg.foundation.debts.title, story: msg.foundation.debts.story,
      question: msg.foundation.debts.question,
      options: [
        [msg.foundation.debts.choice1.label, [0, 7, 8, -9], msg.foundation.debts.choice1.outcome],
        [msg.foundation.debts.choice2.label, [-9, 0, 7, 7], msg.foundation.debts.choice2.outcome],
        [msg.foundation.debts.choice3.label, [8, 0, -11, 7], msg.foundation.debts.choice3.outcome],
      ],
    },
    {
      title: guests.title,
      story: visit ? formatText(visit.visit, { species: neighbourName(friend, mind.guide) })
        + (delegation ? ' ' + msg.neighbourProgress.delegation : '') : formatText(guests.story, { neighbours: msg.foundation.neighbours.distant }),
      question: guests.question,
      options: [
        [guests.choice1.label, workshop, visit?.workshop ?? guests.choice1.outcomeDefault],
        [visit ? msg.neighbourProgress.buy : guests.choice2.label, [-8, 4, 12, 0], guests.choice2.outcome],
        [guests.choice3.label, [7, 0, -11, 8], guests.choice3.outcome],
      ],
    },
    {
      film: 'crossing',
      title: msg.foundation.brokenRoute.title, danger: msg.hazards.catastrophe, story: formatText(msg.foundation.brokenRoute.story, { disaster }),
      question: msg.foundation.brokenRoute.question,
      protection: { turn: 4, choice: 1, resource: 2, gain: 8, note: msg.foundation.brokenRoute.protection },
      options: [
        [rebuild, [-12, 9, 5, 0], msg.foundation.brokenRoute.choice1.outcome],
        [msg.foundation.brokenRoute.choice2.label, [-8, 0, 3, 10], msg.foundation.brokenRoute.choice2.outcome],
        [msg.foundation.brokenRoute.choice3.label, [6, -14, 9, 0], msg.foundation.brokenRoute.choice3.outcome],
      ],
    },
    {
      title: msg.foundation.gathering.title, story: msg.foundation.gathering.story,
      question: msg.foundation.gathering.question,
      options: [
        [msg.foundation.gathering.choice1.label, [4, 0, 12, -10], msg.foundation.gathering.choice1.outcome],
        [msg.foundation.gathering.choice2.label, [-9, 0, 3, 12], msg.foundation.gathering.choice2.outcome],
        [msg.foundation.gathering.choice3.label, [0, 12, -9, 3], msg.foundation.gathering.choice3.outcome],
      ],
    },
    {
      title: msg.foundation.publicWorks.title, story: msg.foundation.publicWorks.story,
      question: msg.foundation.publicWorks.question,
      options: [
        [msg.foundation.publicWorks.choice1.label, [5, -8, 0, 9], msg.foundation.publicWorks.choice1.outcome],
        [msg.foundation.publicWorks.choice2.label, [-11, 12, 4, 0], msg.foundation.publicWorks.choice2.outcome],
        [msg.foundation.publicWorks.choice3.label, [10, 5, -9, -3], msg.foundation.publicWorks.choice3.outcome],
      ],
    },
    {
      title: msg.foundation.neighbours.title, story: msg.foundation.neighbours.story,
      question: msg.foundation.neighbours.question,
      options: [
        [msg.foundation.neighbours.choice1.label, [12, -10, 0, 4], msg.foundation.neighbours.choice1.outcome],
        [msg.foundation.neighbours.choice2.label, [6, -9, 9, 0], msg.foundation.neighbours.choice2.outcome],
        [msg.foundation.neighbours.choice3.label, [-9, 0, 5, 10], msg.foundation.neighbours.choice3.outcome],
      ],
    },
    {
      title: msg.foundation.forgery.title, danger: msg.foundation.forgery.danger, story: msg.foundation.forgery.story,
      question: msg.foundation.forgery.question,
      protection: { turn: 5, choice: 1, resource: 3, gain: 8, note: msg.foundation.forgery.protection },
      options: [
        [msg.foundation.forgery.choice1.label, [-13, 0, 4, 9], msg.foundation.forgery.choice1.outcome],
        [msg.foundation.forgery.choice2.label, [0, 9, 5, -11], msg.foundation.forgery.choice2.outcome],
        [msg.foundation.forgery.choice3.label, [0, 0, -13, 13], msg.foundation.forgery.choice3.outcome],
      ],
    },
    {
      title: msg.foundation.calendar.title, story: msg.foundation.calendar.story,
      question: msg.foundation.calendar.question,
      options: [
        [msg.foundation.calendar.choice1.label, [9, 0, 7, -9], msg.foundation.calendar.choice1.outcome],
        [msg.foundation.calendar.choice2.label, [-10, 12, 0, 3], msg.foundation.calendar.choice2.outcome],
        [msg.foundation.calendar.choice3.label, [7, 3, -9, 5], msg.foundation.calendar.choice3.outcome],
      ],
    },
    {
      title: school.title, story: school.story,
      protection: { turn: 2, choice: 0, resource: 3, gain: 4, note: msg.speciesTraditions.shared },
      question: school.question,
      options: [
        [school.choice1.label, [-9, 0, 9, 6], school.choice1.outcome],
        [school.choice2.label, [0, 5, -9, 10], school.choice2.outcome],
        [school.choice3.label, [12, 4, 0, -11], school.choice3.outcome],
      ],
    },
    {
      film: 'beacons', danger: msg.foundation.nightSignals.danger,
      title: msg.foundation.nightSignals.title, story: msg.foundation.nightSignals.story,
      question: msg.foundation.nightSignals.question,
      options: [
        [msg.foundation.nightSignals.choice1.label, [-10, 8, 8, 0], msg.foundation.nightSignals.choice1.outcome],
        [msg.foundation.nightSignals.choice2.label, [0, -8, 5, 9], msg.foundation.nightSignals.choice2.outcome],
        [msg.foundation.nightSignals.choice3.label, [12, 3, -10, 0], msg.foundation.nightSignals.choice3.outcome],
      ],
    },
    {
      title: msg.foundation.treaty.title, story: msg.foundation.treaty.story,
      question: msg.foundation.treaty.question,
      options: [
        [msg.foundation.treaty.choice1.label, [7, 0, 0, 7], msg.foundation.treaty.choice1.outcome],
        [msg.foundation.treaty.choice2.label, [0, 10, 0, 4], msg.foundation.treaty.choice2.outcome],
        [msg.foundation.treaty.choice3.label, [3, 0, 11, 0], msg.foundation.treaty.choice3.outcome],
      ],
    },
  ];
}

export const foundationAdvice = [
  msg.foundation.foundationAdvice.food,
  msg.foundation.foundationAdvice.craft,
  msg.foundation.foundationAdvice.trade,
  msg.foundation.foundationAdvice.trust,
];
const setbacks = [
  msg.foundation.setbacks.food,
  msg.foundation.setbacks.craft,
  msg.foundation.setbacks.trade,
  msg.foundation.setbacks.trust,
];

export const settlementWait: Option[1] = [-3, -3, -3, -3];

export function settle(state: Foundation, story: Dilemma[], choice: number) {
  const index = state.choices.length;
  const step = story[index];
  const last = index === story.length - 1;
  const wait: Option = [msg.actions.wait, settlementWait, msg.foundation.wait];
  const waiting = choice === step.options.length;
  const [label, delta, outcome] = waiting ? wait : step.options[choice];
  const p = step.protection;
  const help = p && state.choices[p.turn] === p.choice ? p : undefined;
  const scores = state.scores.map((n, i) => n + delta[i] + (help?.resource === i ? help.gain : 0));
  const { practice, notes, tactic } = practiceTurn(state.practice, step, choice, state.scores, scores);
  // Pooled tools, teaching or private stores support different resources later.
  const workshop = state.workshop;
  const resource = workshop === 1 && state.formLegacy ? profiles[state.formLegacy.id][2][0]
    : [3, 1, 0][workshop ?? -1];
  if (workshop != null && !('path' in state) && index === 13 && !waiting &&
      scores[resource] > 0 && scores[resource] < 100) {
    scores[resource]++;
    notes.push(msg.pioneers.legacy[workshop] + ' · ' + resources[resource] + ' +1');
  }
  scores.forEach((value, i) => scores[i] = Math.min(100, value));
  const stage = 'path' in state ? 7 : 6;
  const legacy = applyLegacy(state, stage, state.scores, scores, waiting);
  const formNote = legacyNote(state, legacy, stage, resources);
  // A community can retreat once per episode. It spends a real surplus,
  // never buys a treaty on the last turn or rescues two collapses at once.
  const weak = scores.flatMap((v, i) => v < 12 ? [i] : []);
  const donor = scores.indexOf(Math.max(...scores));
  const retreat = !last && !state.retreated && weak.length === 1 && scores[donor] >= foundationGoal &&
    (('path' in state) || !!state.way) && scores[weak[0]] < state.scores[weak[0]];
  let warning: string | undefined;
  if (retreat) {
    scores[donor] -= 14;
    scores[weak[0]] += 12;
    warning = formatText(msg.regroup.cost, { from: resources[donor], to: resources[weak[0]] });
    notes.push(msg.regroup.loss[donor], msg.regroup.saved[weak[0]]);
  }
  scores.forEach((value, i) => scores[i] = Math.max(0, value));
  const risks = scores.flatMap((score, i) => score === 0 || (last && score < foundationGoal) ? [i] : []);
  const final = 'path' in state;
  const organic = final || (state.way && state.way !== 'engineer') || !!step.ways;
  const losses = organic ? msg.culture.losses : setbacks;
  const failure = last && waiting ? (final ? msg.culture.unfinished : msg.foundation.noTreaty)
    : risks.length ? (scores[risks[0]] === 0 ? losses[risks[0]] :
      formatText(msg.foundation.failure, { resources: risks.map(i => resources[i]).join('», «') })) : undefined;
  const next = { ...state, ...legacy, ...(step.ways && { way: step.ways[choice] }), scores, choices: [...state.choices, choice] };
  if (step.workshop && !waiting) next.workshop = choice;
  if (practice) next.practice = practice;
  else delete next.practice;
  if (retreat) next.retreated = true;
  return {
    tactic, warning: failure ? undefined : warning,
    next,
    film: waiting || failure ? undefined : step.film,
    label, formNote, note: [help?.note, outcome, ...notes, formNote].filter(Boolean).join(' '), failure, risks,
    advice: final ? msg.culture.advice : last && waiting ? msg.foundation.advice : (organic ? msg.culture.tips : foundationAdvice)[risks[0]],
    duration: waiting ? foundationTime.wait : foundationTime.decision,
  };
}

export const treaties = [msg.foundation.treaties.aid, msg.foundation.treaties.schools, msg.foundation.treaties.exchange];

// In the order of the five domains in the space episode.
export function foundationBonuses(state: Foundation) {
  const [food, craft, trade, trust] = state.scores.map(n => Math.floor((n - foundationGoal) / 5));
  const treaty = state.choices.at(-1);
  const bonuses = [craft + (treaty === 1 ? 4 : 0), trust + (treaty === 0 ? 4 : 0),
    food, trade + (treaty === 2 ? 4 : 0), Math.floor((food + craft) / 2)];
  const domain = state.workshop === 1 && state.formLegacy ? profiles[state.formLegacy.id][4][0]
    : [1, 0, 4][state.workshop ?? -1];
  if (state.formLegacy && domain != null) bonuses[domain]++;
  if (state.charter) bonuses[state.charter.domain] += 4;
  return bonuses;
}
