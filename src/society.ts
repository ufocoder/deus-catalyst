import { applyLegacy, type FormLegacy, freshLegacy } from './game/formLegacy.ts';
import { machineDecision, type Mandate, type CouncilVote } from './game/machineCouncil.ts';
import { msg, formatText } from './locales/index.ts';
import { neighbourCampaign } from './game/neighbours.ts';
import { diminishingGain } from './game/balance.ts';
import { direction, proposals, routes, type Horizon } from './game/horizons.ts';
import { adaptCampaign, chooseCourse, courses, repairGain, technology, type Course } from './game/paths.ts';
import { crisis } from './crises.ts';
import type { CityPlan } from './game/settlements.ts';
import { type Mind } from './game/mind.ts';
import type { System } from './world';
import { foundationBonuses, type Foundation } from './game/foundation.ts';

export const domains = [msg.cities.domains.science, msg.cities.domains.unity, msg.tabs.cities, msg.cities.domains.communication, msg.cities.domains.energy];
export const goals = [55, 55, 60, 65, 65];
type Levels = [number, number, number, number, number];
export type Crisis = 'disaster' | 'storm' | 'coalition' | 'council' | 'war' | 'shortage' | 'migration';
export type Society = {
  formLegacy?: FormLegacy;
  course?: Course;
  technology?: number;
  direction?: number;
  horizon?: Horizon;
  events: Partial<Record<Crisis, number>>;
  levels: Levels;
  damage?: number;
  beacons?: boolean;
  central?: boolean;
  shelters?: boolean;
  provisions?: boolean;
  path: number[];
  failure?: string;
};
export type Incident = Crisis | 'blackout' | 'grounded' | 'signal';
export type LostCity = { society: Society; incident: Incident };

type Option = [string, Levels, string];
export type Decision = {
  mandate?: Mandate;
  vote?: CouncilVote[];
  why?: string[];
  project?: 'course' | 'technology' | 'direction' | 'horizon';
  legacy?: string;
  event?: Crisis;
  blackout?: string;
  beaconChoice?: number;
  afterTreaty?: Option;
  title: string;
  story: string;
  storyByPreviousChoice?: readonly string[];
  question: string;
  options: Option[];
};

export function founding(intellect: number, ecosystem: number, social: boolean, heritage?: Mind, foundation?: Foundation): Society {
  const contact = heritage?.contact;
  const trust = 32 + (social ? 6 : 0) + (contact === 'silence' ? 2 : 0);
  const bonus = (i: number) => (heritage ? Math.round((heritage.scores[i] - 50) / 5) : 0);
  const inherited = foundation ? foundationBonuses(foundation) : [0, 0, 0, 0, 0];
  return {
    ...freshLegacy(heritage?.formLegacy?.id),
    levels: [
      32 + bonus(0) + bonus(3) + (contact === 'observe' ? 3 : 0) + inherited[0],
      trust + bonus(2) + bonus(1) + inherited[1],
      10 + Math.round(ecosystem / 8) + bonus(3) + inherited[2],
      Math.round(intellect / 4) + bonus(1) + (contact === 'exchange' ? 4 : 0) + inherited[3],
      30 + bonus(0) + inherited[4],
    ],
    ...(foundation && { provisions: foundation.scores?.[0] >= 60 }),
    ...(foundation?.charter?.kind === 'crown' && { central: true }),
    ...(heritage?.shelters && { shelters: true }),
    path: [],
    events: {},
  };
}

export function campaign(
  w: System,
  heritage?: Mind,
  course: Course = 'union',
  site: CityPlan['site'] = w.kind === 'icy' ? 'water' : w.kind === 'giant' ? 'air' : 'land',
  foundation?: Foundation,
): Decision[] {
  const clouds = w.kind === 'giant',
    ice = w.kind === 'icy';
  const [place, station, source] = {
    air: [msg.cities.site.air.place, msg.cities.site.air.station, msg.cities.site.air.source],
    land: [msg.cities.site.land.place, msg.cities.site.land.station, msg.cities.site.land.source],
    mountain: [msg.cities.site.mountain.place, msg.cities.site.mountain.station, msg.cities.site.mountain.source],
    water: ice
      ? [msg.cities.site.ice.place, msg.cities.site.ice.station, msg.cities.site.ice.source]
      : [msg.cities.site.water.place, msg.cities.site.water.station, msg.cities.site.water.source],
  }[site];
  const abundant = clouds || ice || w.volcanism > 0;
  const story: Decision[] = [
    {
      title: msg.cities.council.title,
      story: msg.cities.council.story,
      question: msg.cities.council.question,
      options: [
        [msg.cities.council.choice1.label, [9, 9, 0, 9, -3], msg.cities.council.choice1.outcome],
        [msg.cities.council.choice2.label, [19, -5, 0, 7, 0], msg.cities.council.choice2.outcome],
        [msg.cities.council.choice3.label, [-5, 19, 0, 10, 0], msg.cities.council.choice3.outcome],
      ],
    },
    {
      title: msg.cities.measures.title,
      story: msg.cities.measures.story,
      question: msg.cities.measures.question,
      options: [
        [msg.cities.measures.choice1.label, [10, 10, 0, 10, -4], msg.cities.measures.choice1.outcome],
        [msg.cities.measures.choice2.label, [14, -8, 3, 14, 0], msg.cities.measures.choice2.outcome],
        [msg.cities.measures.choice3.label, [-8, 14, 3, 14, 0], msg.cities.measures.choice3.outcome],
      ],
    },
    {
      title: msg.cities.land.title,
      story: msg.cities.land.story,
      question: msg.cities.land.question,
      options: [
        [msg.cities.land.choice1.label, [11, 8, 7, 0, 0], msg.cities.land.choice1.outcome],
        [msg.cities.land.choice2.label, [15, -12, 12, 0, 0], msg.cities.land.choice2.outcome],
        [msg.cities.land.choice3.label, [-19, 15, 16, 0, 5], msg.cities.land.choice3.outcome],
      ],
    },
    {
      title: msg.cities.science.title,
      why: msg.cities.science.why,
      story:
        formatText(msg.cities.science.story, { place }),
      question: msg.cities.science.question,
      options: [
        [
          msg.cities.science.choice1.label,
          [5, 5, 21, 3, -4],
          msg.cities.science.choice1.outcome,
        ],
        [
          msg.cities.science.choice2.label,
          [-10, 7, 27, 0, 5],
          msg.cities.science.choice2.outcome,
        ],
        [
          msg.cities.science.choice3.label,
          [9, 0, 13, 6, 3],
          msg.cities.science.choice3.outcome,
        ],
        [
          msg.cities.science.choice4.label,
          [8, 0, 18, 9, -7],
          msg.cities.science.choice4.outcome,
        ],
      ],
    },
    {
      title: msg.cities.expansion.title,
      story:
        formatText(msg.cities.expansion.story, { station }),
      question: msg.cities.expansion.question,
      options: [
        [msg.cities.expansion.choice1.label, [0, 0, 19, 5, -4], msg.cities.expansion.choice1.outcome],
        [msg.cities.expansion.choice2.label, [2, 7, 14, 0, 8], msg.cities.expansion.choice2.outcome],
        [msg.cities.expansion.choice3.label, [-8, -8, 24, 0, 10], msg.cities.expansion.choice3.outcome],
      ],
    },
    {
      title: msg.cities.communications.title,
      why: msg.cities.communications.why,
      story:
        msg.cities.communications.story,
      question: msg.cities.communications.question,
      options: [
        [msg.cities.communications.choice1.label, [4, 4, 0, 21, -4], msg.cities.communications.choice1.outcome],
        [
          msg.cities.communications.choice2.label,
          [12, -6, 3, 15, 0],
          msg.cities.communications.choice2.outcome,
        ],
        [msg.cities.communications.choice3.label, [-6, 12, 0, 19, -2], msg.cities.communications.choice3.outcome],
      ],
    },
    {
      title: msg.cities.energy.title,
      story: formatText(msg.cities.energy.story, { source }),
      question: msg.cities.energy.question,
      options: [
        [
          msg.cities.energy.choice1.label,
          [0, 0, 3, 0, abundant ? 24 : 18],
          msg.cities.energy.choice1.outcome,
        ],
        [
          ice
            ? msg.cities.energy.choice2.labelIce
            : site === 'air'
              ? msg.cities.energy.choice2.labelAir
              : site === 'water'
                ? msg.cities.energy.choice2.labelWater
                : msg.cities.energy.choice2.labelLand,
          [0, 4, -3, 4, 14 + w.sunlight * 9],
          msg.cities.energy.choice2.outcome,
        ],
        [
          msg.cities.energy.choice3.label,
          [4, 0, 0, 0, clouds ? 26 : 16 + w.volcanism * 5],
          msg.cities.energy.choice3.outcome,
        ],
      ],
    },
    {
      title: msg.cities.storage.title,
      blackout: msg.cities.storage.blackout,
      story:
        msg.cities.storage.story,
      question: msg.cities.storage.question,
      options: [
        [msg.cities.storage.choice1.label, [3, 3, 5, 0, 19], msg.cities.storage.choice1.outcome],
        [
          msg.cities.storage.choice2.label,
          [0, -6, 8, 0, 25],
          msg.cities.storage.choice2.outcome,
        ],
        [msg.cities.storage.choice3.label, [-7, -7, 0, -12, 28], msg.cities.storage.choice3.outcome],
      ],
    },
    {
      title: msg.cities.recycling.title,
      story: msg.cities.recycling.story,
      question: msg.cities.recycling.question,
      options: [
        [msg.cities.recycling.choice1.label, [6, 5, 10, 0, 15], msg.cities.recycling.choice1.outcome],
        [
          msg.cities.recycling.choice2.label,
          [0, 9, 15, 0, 12],
          msg.cities.recycling.choice2.outcome,
        ],
        [
          msg.cities.recycling.choice3.label,
          [-8, -8, -4, 20, 5],
          msg.cities.recycling.choice3.outcome,
        ],
      ],
    },
    {
      title: msg.cities.blackout.title,
      why: msg.cities.blackout.why,
      blackout: msg.cities.blackout.blackout,
      story:
        w.flares === 2
          ? msg.cities.blackout.storyFlare
          : msg.cities.blackout.storyStorm,
      question: msg.cities.blackout.question,
      options: [
        [
          msg.cities.blackout.choice1.label,
          [5, 5, 0, 19, -5],
          msg.cities.blackout.choice1.outcome,
        ],
        [msg.cities.blackout.choice2.label, [14, -2, 7, 11, 0], msg.cities.blackout.choice2.outcome],
        ...(w.moons.length
          ? [
              [
                msg.cities.blackout.lunarOption.label,
                [2, 2, 0, 24, -9],
                msg.cities.blackout.lunarOption.outcome,
              ] as Option,
            ]
          : []),
        [msg.cities.blackout.choice4.label, [-2, 14, 0, 17, 0], msg.cities.blackout.choice4.outcome],
      ],
    },
    {
      title: msg.cities.expedition.title,
      story:
        msg.cities.expedition.story,
      question: msg.cities.expedition.question,
      options: [
        [
          msg.cities.expedition.choice1.label,
          [13, 13, 0, 4, 0],
          msg.cities.expedition.choice1.outcome,
        ],
        [msg.cities.expedition.choice2.label, [18, -9, 0, 10, 0], msg.cities.expedition.choice2.outcome],
        [msg.cities.expedition.choice3.label, [-9, 18, 8, 0, 5], msg.cities.expedition.choice3.outcome],
      ],
    },
    {
      title: msg.cities.shipyard.title,
      story: site === 'air'
        ? msg.cities.shipyard.storyAir
        : ice
          ? msg.cities.shipyard.storyIce
          : site === 'water'
            ? msg.cities.shipyard.storyWater
            : msg.cities.shipyard.storyLand,
      question: msg.cities.shipyard.question,
      options: [
        [msg.cities.shipyard.choice1.label, [3, 3, 14, 5, -5], msg.cities.shipyard.choice1.outcome],
        [msg.cities.shipyard.choice2.label, [-6, -6, 23, 0, 0], msg.cities.shipyard.choice2.outcome],
        ...(w.moons.length
          ? [
              [
                msg.cities.shipyard.lunarOption.label,
                [5, 5, 6, 12, -8],
                msg.cities.shipyard.lunarOption.outcome,
              ] as Option,
            ]
          : []),
        [msg.cities.shipyard.choice4.label, [0, 0, 8, -6, 12], msg.cities.shipyard.choice4.outcome],
      ],
    },
    {
      title: msg.cities.homeSignal.title,
      story:
        msg.cities.homeSignal.story,
      question: msg.cities.homeSignal.question,
      options: [
        [
          msg.cities.homeSignal.choice1.label,
          [4, 4, 0, 16, -3],
          msg.cities.homeSignal.choice1.outcome,
        ],
        [msg.cities.homeSignal.choice2.label, [0, 0, 0, 7, 13], msg.cities.homeSignal.choice2.outcome],
        [msg.cities.homeSignal.choice3.label, [-8, -8, 0, -18, 19], msg.cities.homeSignal.choice3.outcome],
      ],
    },
  ];
  const adapted = adaptCampaign(story, course, w);
  if (heritage) neighbourCampaign(adapted, heritage, foundation);
  // The ancestors' habitat and the way families organised affect different investments.
  const legacy = msg.inheritance;
  if (heritage?.contact === 'silence' || heritage?.contact === 'exchange') {
    const shared = heritage.contact === 'exchange';
    adapted[1].legacy = shared ? msg.past.transmit : msg.past.silent;
    for (const [, effect] of adapted[1].options) effect[3] += shared ? 4 : -4;
  }
  if (site === 'water') {
    adapted[3].legacy = msg.past.sea;
    adapted[3].options[1][1][4] -= 3;
  }
  const trade = foundation?.choices?.[6];
  if (!heritage?.isolated && (trade === 0 || trade === 2)) {
    adapted[4].legacy = trade === 0 ? msg.past.workshop : msg.past.isolate;
    adapted[4].options[1][1][0] += trade === 0 ? 5 : -4;
  }
  if (heritage?.photosynthesis) {
    adapted[6].legacy = legacy.light;
    adapted[6].options[1][1][4] += 6;
  }
  const way = foundation?.charter?.way;
  if (way === 0) {
    adapted[4].legacy = [adapted[4].legacy, legacy.shared].filter(Boolean).join(' ');
    adapted[4].options[1][1][1] += 6;
  } else if (way === 2) {
    adapted[6].legacy = [adapted[6].legacy, legacy.solo].filter(Boolean).join(' ');
    adapted[6].options[2][1][2] += 6;
  }
  // Heating isolated workshops is more costly on cold or dim worlds.
  if (ice || w.sunlight === 0) {
    for (const [, effect] of adapted[4].options) effect[4] -= 2;
  }
  return adapted;
}

export function nextCityDecision(world: System, s: Society, story: Decision[], site?: CityPlan['site']): Decision | undefined {
  if (!s.course) return chooseCourse();
  if (s.path.length === 4 && s.technology === undefined) return technology;
  if (s.path.length === 10 && !s.horizon)
    return s.direction === undefined ? direction : proposals[s.direction];
  const step = machineDecision(s, story, crisis(world, s, site) ?? story[s.path.length]);
  if (step?.afterTreaty && s.path[2] === 0) {
    return { ...step, story: step.story + ' ' + msg.neighbourProgress.invitation,
      options: step.options.map((option, i) => i === 1 ? step.afterTreaty! : option) };
  }
  if (s.path.length === 9 && step?.blackout && s.beacons) {
    const copy = msg.neighbourProgress;
    const relay: Option = [copy.useRelay, [4, 8, 0, 23, 10], copy.rescued];
    return { ...step, story: step.story + ' ' + copy.backup,
      options: [...step.options.slice(0, -1), relay] };
  }
  const variant = step?.storyByPreviousChoice?.[s.path[s.path.length - 1]];
  return variant ? { ...step, story: variant } : step;
}

// Power for the project, ongoing city services and new construction.
function projectEnergy(s: Society, construction: number) {
  if (s.levels[2] < 50) return 0;
  const services = Math.floor((s.levels[2] - 50) / 14);
  const constructionCost = Math.ceil(Math.max(0, construction) / 5);
  const savings = s.technology === 2 || (s.technology === 1 && constructionCost > 0) ? 1 : 0;
  return 3 + services + constructionCost - savings;
}

export function advance(s: Society, decision: Decision, index: number): Society {
  const effects = decision.options[index][1];
  const course = decision.project === 'course' ? courses[index] : s.course;
  const technology = decision.project === 'technology' ? index : s.technology;
  const protectedCity = technology === 0 && (decision.event === 'disaster' || decision.event === 'storm');
  const levels = s.levels.map((v, i) => {
    const delta = protectedCity && i >= 2 && effects[i] < 0 ? Math.ceil(effects[i] / 2) : effects[i];
    const gain = i === 4 ? delta : diminishingGain(v, delta, 65);
    const cost = i === 4 && s.horizon && !decision.event && !decision.vote
      ? projectEnergy(s, effects[2]) : 0;
    return Math.min(100, Math.max(0, v + gain - cost));
  }) as Levels;
  if (decision.project === 'direction') return { ...s, levels, direction: index };
  if (decision.project === 'horizon') return { ...s, levels, horizon: routes[s.direction!][index] };
  if (decision.project) return { ...s, levels, course, technology };
  // Concentrating storage and communications makes a single outage more costly.
  if (!decision.event && s.path.length === 9) {
    if (s.path[7] === 1) levels[4] = Math.max(0, levels[4] - 12);
    if (s.path[4] === 2) levels[3] = Math.max(0, levels[3] - 10);
  }
  const path = decision.event ? s.path : [...s.path, index];
  const events = decision.event ? { ...s.events, [decision.event]: index } : s.events;
  const legacy = s.horizon ? applyLegacy(s, 'city', s.levels, levels) : {};
  const failure = levels[0] === 0 ? msg.cities.failure.research
    : levels[1] === 0 ? msg.cities.failure.unity
    : levels[4] === 0 ? msg.cities.failure.energy
    : undefined;
  return {
    ...s, ...legacy,
    // Older saves used the same option index for optical cables.
    ...(decision.beaconChoice === index && { beacons: true }),
    levels,
    path,
    events,
    damage: decision.event === 'war' ? (index === 0 ? 12 : 20)
      : rebuild(s, levels),
    failure:
      events.war === 2
        ? msg.cities.failure.war
        : levels[2] === 0
          ? msg.cities.failure.cities
          : failure,
  };
}

export function readiness(levels: Levels, targets = goals) {
  return levels.flatMap((v, i) => (v < targets[i] ? [i] : []));
}
export const repairs = [
  msg.cities.repairs.science,
  msg.cities.repairs.unity,
  msg.cities.repairs.cities,
  msg.cities.repairs.communication,
  msg.cities.repairs.energy,
];
export const setbacks = [
  msg.cities.setbacks.science,
  msg.cities.setbacks.unity,
  msg.cities.setbacks.cities,
  msg.cities.setbacks.communication,
  msg.cities.setbacks.energy,
];

function rebuild(s: Society, levels: Levels) {
  if (!s.damage) return;
  return Math.max(0, s.damage - Math.max(0, levels[2] - s.levels[2]));
}

export function repair(society: Society, domain: number): Society {
  const levels: Levels = [...society.levels];
  levels[domain] = Math.min(100, levels[domain] + repairGain(society, domain));
  return { ...society, levels, damage: rebuild(society, levels) };
}
