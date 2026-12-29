import { losesEyespots } from '../game/creatureLife.ts';
import { maturitySlots } from '../maturitySlots.ts';
import { msg, type ChoiceText } from '../locales/index.ts';
import type { Choice, Step, NeighbourPlan } from '../game/types.ts';
import { biologyRoutes } from './biology.ts';
import type { World } from '../world.ts';
import { isolated } from '../game/neighbours.ts';
import { encounterStep } from './encounters.ts';

export const cellPeriods = [msg.cells.periods.single, msg.cells.periods.competition, msg.cells.periods.colony, msg.cells.periods.specialization, msg.cells.periods.organism];
export const creaturePeriods = [msg.cells.periods.body, msg.cells.periods.nerves, msg.cells.periods.habitats, msg.cells.periods.social, msg.cells.periods.teaching];
export const cellTurns = 25;
export const colonyTurn = 10;
export const bodyTurn = cellTurns - 1;

// Each decision trades one of the visible population traits for another.
function option({ label, outcome: note, why }: ChoiceText, vitality: number, mutability: number, ecosystem = 0): Choice {
  return { label, why, note, effect: { vitality, mutability, ecosystem } };
}
function cell({ title, story: text }: { title: string; story: string }, ...choices: Choice[]): Step {
  return { title, text, choices, scene: 'cell', view: 'cell', stage: 1 };
}

const single = [
  cell(msg.cells.scarcity,
    option(msg.cells.scarcity.choice1, 7, -4),
    option(msg.cells.scarcity.choice2, -4, 7),
    option(msg.cells.scarcity.choice3, -2, 4)),
  cell(msg.cells.division,
    option(msg.cells.division.choice1, 8, 0),
    option(msg.cells.division.choice2, 5, -4),
    option(msg.cells.division.choice3, -4, 5)),
  { hazard: 'impurities' as const, ...cell(msg.cells.boundary,
    option(msg.cells.boundary.choice1, 7, 0),
    option(msg.cells.boundary.choice2, -4, 7),
    option(msg.cells.boundary.choice3, 5, -2)) },
  cell(msg.cells.orientation,
    option(msg.cells.orientation.choice1, -4, 3),
    option(msg.cells.orientation.choice2, 5, -5),
    option(msg.cells.orientation.choice3, -3, 6)),
  cell(msg.cells.dormancy,
    option(msg.cells.dormancy.choice1, 6, -5),
    option(msg.cells.dormancy.choice2, 1, 5),
    option(msg.cells.dormancy.choice3, -3, 3)),
];

const neighbours = [
  { hazard: 'competition' as const, ...cell(msg.cells.neighbours,
    option(msg.cells.neighbours.choice1, -5, 4, 6),
    option(msg.cells.neighbours.choice2, 7, 0, -5),
    option(msg.cells.neighbours.choice3, 2, -4, 6)) },
  cell(msg.cells.exchange,
    option(msg.cells.exchange.choice1, 2, -5, 7),
    option(msg.cells.exchange.choice2, -8, 7, 2),
    option(msg.cells.exchange.choice3, 7, -2, -3)),
  cell(msg.cells.alarm,
    option(msg.cells.alarm.choice1, 7, 0, -5),
    option(msg.cells.alarm.choice2, -6, 6, 1),
    option(msg.cells.alarm.choice3, 2, -4, 5)),
  cell(msg.cells.partner,
    option(msg.cells.partner.choice1, 3, -6, 7),
    option(msg.cells.partner.choice2, -5, 6, 1),
    option(msg.cells.partner.choice3, 8, 0, -7)),
  cell(msg.cells.recognition,
    option(msg.cells.recognition.choice1, 6, -4),
    option(msg.cells.recognition.choice2, 1, 6, -5),
    option(msg.cells.recognition.choice3, -4, 2, 6)),
];

const colony = [
  cell(msg.cells.links,
    option(msg.cells.links.choice1, -3, 1, 6),
    option(msg.cells.links.choice2, 6, 1, -5),
    option(msg.cells.links.choice3, -3, 6)),
  { hazard: 'predator' as const, ...cell(msg.cells.protection,
    option(msg.cells.protection.choice1, 8, 0, -6),
    option(msg.cells.protection.choice2, -7, 7),
    option(msg.cells.protection.choice3, 2, -5, 6)) },
  cell(msg.cells.size,
    option(msg.cells.size.choice1, 8, 0, -7),
    option(msg.cells.size.choice2, -4, 6, 2),
    option(msg.cells.size.choice3, 0, -4, 7)),
  cell(msg.cells.motion,
    option(msg.cells.motion.choice1, -4, 7, -5),
    option(msg.cells.motion.choice2, 6, -4, -3),
    option(msg.cells.motion.choice3, -2, -2, 8)),
];

const tissues = [
  cell(msg.cells.delivery,
    option(msg.cells.delivery.choice1, 5, -3, 2),
    option(msg.cells.delivery.choice2, -9, 2, 7),
    option(msg.cells.delivery.choice3, -3, 7)),
  { hazard: 'tear' as const, ...cell(msg.cells.repair,
    option(msg.cells.repair.choice1, 8, 0, -6),
    option(msg.cells.repair.choice2, -3, 6),
    option(msg.cells.repair.choice3, 3, -5, 5)) },
  cell(msg.cells.impulse,
    option(msg.cells.impulse.choice1, 8, 0, -8),
    option(msg.cells.impulse.choice2, 2, 0, 3),
    option(msg.cells.impulse.choice3, -4, 5)),
];

const growth = [
  cell(msg.cells.cavity,
    option(msg.cells.cavity.choice1, -4, 0, 8),
    option(msg.cells.cavity.choice2, 7, -4),
    option(msg.cells.cavity.choice3, 0, 7, -5)),
  cell(msg.cells.growth,
    option(msg.cells.growth.choice1, 7, 0, -5),
    option(msg.cells.growth.choice2, -4, 7),
    option(msg.cells.growth.choice3, 1, -4, 6)),
  cell(msg.cells.rhythm,
    option(msg.cells.rhythm.choice1, 2, -4, 6),
    option(msg.cells.rhythm.choice2, -4, 6, 2),
    option(msg.cells.rhythm.choice3, 7, 0, -5)),
  cell(msg.cells.newBody,
    option(msg.cells.newBody.choice1, 8, 0, -8),
    option(msg.cells.newBody.choice2, -8, 7),
    option(msg.cells.newBody.choice3, 5, -4, 2)),
];

// Keep trait slots stable for morphology, rendering and saves from the original route.
const bodySlots = [colonyTurn, 15, 19, bodyTurn];
const creatureSlots = [
  4, 5, 8, 7, 9, 10,
  11, 12, 13, 14, 15, 16,
  27, ...maturitySlots,
];
export const creatureTurns = creatureSlots.length;
export const sensesTurn = cellTurns + creatureSlots.indexOf(12);
export const disasterTurn = cellTurns + creatureSlots.indexOf(37);
export const observationTurn = cellTurns + creatureSlots.indexOf(50);

export const successionTurn = cellTurns + creatureSlots.indexOf(48);

// Rebuild the known anatomy only. Keep the original decisions for the journal and retries.
export function survivorChoices(choices: number[], survivor?: readonly number[]) {
  if (!survivor || choices.length < successionTurn) return choices;
  const result = choices.slice();
  bodySlots.forEach((turn, slot) => result[turn] = survivor[slot]);
  for (let turn = cellTurns; turn < successionTurn; turn++) result[turn] = survivor[creatureSlots[turn - cellTurns]];
  return result;
}

export function anatomyPath(choices: readonly number[]) {
  const traits: number[] = [];
  bodySlots.forEach((turn, slot) => {
    if (turn < choices.length) traits[slot] = choices[turn];
  });
  for (let i = cellTurns; i < choices.length; i++) traits[creatureSlots[i - cellTurns]] = choices[i];
  if (losesEyespots(choices)) traits[12] = 2;
  return traits;
}

const organs = {
  title: msg.cells.digestion.title,
  text: msg.cells.digestion.story,
  choices: [
    option(msg.cells.digestion.choice1, 8, 1, -6),
    option(msg.cells.digestion.choice2, 2, -3, 7),
    option(msg.cells.digestion.choice3, -4, 7, 2),
  ],
};
const muscles = {
  title: msg.cells.muscles.title,
  text: msg.cells.muscles.story,
  choices: [
    option(msg.cells.muscles.choice1, 3, -4, 6),
    option(msg.cells.muscles.choice2, -7, 8),
    option(msg.cells.muscles.choice3, 7, 1, -4),
  ],
};

function splitRoute(original: readonly Step[], plan: NeighbourPlan = 'pair'): Step[] {
  const cells = [
    ...single, ...neighbours, original[0], ...colony, original[1], ...tissues, original[2], ...growth, original[3],
  ];
  // Redistribute the original 1,239 million years plus three short events.
  const cellYears = [165, 150, 155, 145, 130];
  const creatureYears = [140, 118, 102, 83, 51];
  const route = cells.map((step, i): Step => {
    const period = Math.floor(i / 5);
    return { ...step, chapter: 2, view: 'cell', period: cellPeriods[period], duration: cellYears[period] / 5 };
  });
  for (const [i, slot] of creatureSlots.entries()) {
    const step = encounterStep(slot, original[slot], plan);
    const period = i < 18 ? Math.floor(i / 6) : 3 + Math.floor((i - 18) / 5);
    route.push({
      ...step, ...(slot === 4 ? organs : slot === 7 ? muscles : {}),
      stage: step.stage ?? [2, 3, 8][period],
      chapter: 3, period: step.era ? msg.cells.catastrophe : creaturePeriods[period],
      duration: step.era ? 0.1 : creatureYears[period] / 5,
    });
  }
  return route;
}

export const evolutionRoutes = {
  rocky: splitRoute(biologyRoutes.rocky),
  giant: splitRoute(biologyRoutes.giant),
  icy: splitRoute(biologyRoutes.icy),
};

// Decide once on reaching the new feeding grounds. Previous saves that have
// already passed this turn retain the original two encounters.
export const feedingGrounds = cellTurns + creatureSlots.indexOf(29);
const variants = new Map<string, Step[]>();
export function evolutionFor(home: World, food: number, past?: { neighbourPlan?: NeighbourPlan }) {
  const plan = past ? past.neighbourPlan ?? 'pair' : neighbourPlan(home, food);
  if (plan === 'pair') return evolutionRoutes[home.kind];
  const key = home.kind + plan;
  if (!variants.has(key)) variants.set(key, splitRoute(biologyRoutes[home.kind], plan));
  return variants.get(key)!;
}

function neighbourPlan(home: World, food: number): NeighbourPlan {
  if (food < 40) return 'single';
  if (food < 65 || isolated(home)) return 'pair';
  if (home.kind === 'giant') return 'sail';
  if (home.kind === 'icy') return 'lights';
  return home.gravity >= 10 ? 'shell' : 'swarm';
}
