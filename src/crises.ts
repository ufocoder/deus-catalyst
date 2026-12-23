import { hash } from './render/noise.ts';
import { msg, formatText } from './locales/index.ts';
import type { Decision, Society } from './society.ts';
import type { CityPlan } from './game/settlements.ts';
import type { System } from './world.ts';

const disasters = {
  slide: [msg.crises.slide.title, msg.crises.slide.story, msg.crises.slide.rescue],
  tsunami: [
    msg.crises.tsunami.title,
    msg.crises.tsunami.story,
    msg.crises.tsunami.rescue,
  ],
  eruption: [
    msg.crises.eruption.title,
    msg.crises.eruption.story,
    msg.crises.eruption.rescue,
  ],
  meteor: [
    msg.crises.meteor.title,
    msg.crises.meteor.story,
    msg.crises.meteor.rescue,
  ],
  fracture: [
    msg.crises.fracture.title,
    msg.crises.fracture.story,
    msg.crises.fracture.rescue,
  ],
  flood: [
    msg.crises.flood.title,
    msg.crises.flood.story,
    msg.crises.flood.rescue,
  ],
  vortex: [
    msg.crises.vortex.title,
    msg.crises.vortex.story,
    msg.crises.vortex.rescue,
  ],
  lightning: [
    msg.crises.lightning.title,
    msg.crises.lightning.story,
    msg.crises.lightning.rescue,
  ],
};
export function hazard(
  w: Pick<System, 'terrainSeed' | 'kind' | 'water' | 'volcanism'>,
  site?: CityPlan['site'],
): keyof typeof disasters {
  const n = Math.floor(w.terrainSeed);
  if (w.kind === 'icy') return n % 2 ? 'fracture' : 'flood';
  if (w.kind === 'giant') return n % 2 ? 'vortex' : 'lightning';
  const options: (keyof typeof disasters)[] = ['meteor'];
  if (w.water > 0) options.push('tsunami');
  if (w.volcanism > 0) options.push('eruption');
  const event = options[n % options.length];
  if (event === 'tsunami' && site === 'air') return 'vortex';
  if (event === 'tsunami' && site === 'water') return 'slide';
  return event;
}
export function crisis(world: System, s: Society, site?: CityPlan['site']): Decision | undefined {
  const { path, levels, events } = s;
  const [science, unity] = levels;
  const at = path.length;
  if (at === 5 && events.disaster === undefined) {
    const [title, description, rescue] = disasters[hazard(world, site)];
    const vulnerable = path[4] === 2 || path[3] === 1;
    const prepared = s.technology === 0 && path[3] === 2 && path[4] === 1;
    const shelter = s.shelters && (hazard(world, site) === 'meteor' || hazard(world, site) === 'eruption');
    const damage = prepared ? 0 : Math.max(0, (vulnerable ? 16 : 8) - (shelter ? 6 : 0) - (s.central ? 4 : 0));
    const story =
      description +
      (vulnerable ? msg.crises.impact.vulnerable : msg.crises.impact.neighbours) +
      (prepared ? msg.crises.impact.warning : s.technology === 0 ? msg.crises.impact.early : '');
    return {
      event: 'disaster',
      legacy: prepared ? undefined : [shelter && msg.inheritance.shelters.trim(), s.central && msg.past.central].filter(Boolean).join(' '),
      title,
      story,
      question: msg.crises.impact.question,
      options: [
        [rescue, [6, 6, -damage, 0, -4], prepared ? msg.crises.impact.safe : msg.crises.impact.rescued],
        [
          msg.crises.impact.sendHelp,
          [-9, -9, Math.min(0, -damage + 4), -4, 0],
          msg.crises.impact.distrust,
        ],
        [
          msg.crises.impact.centre,
          [-16, -16, -damage - 4, -6, 2],
          msg.crises.impact.rebellion,
        ],
      ],
    };
  }
  // Drawn once per world. These decisions advance time, not the campaign cursor.
  if (s.provisions !== undefined && at === 5 && events.disaster !== undefined && events.shortage === undefined &&
      hash(world.terrainSeed, 473) < .28) {
    const copy = msg.cascade;
    const saved = s.provisions || (events.disaster === 0 && (path[4] === 1 || s.technology === 0 ||
      (s.shelters && ['meteor', 'eruption'].includes(hazard(world, site)))));
    return {
      event: 'shortage', title: copy.shortage, question: copy.supply,
      story: copy[hazard(world, site)] + ' ' + (saved ? copy.stores : copy.empty),
      options: [
        [copy.share, [0, 6, 0, 0, saved ? -1 : -6], copy.shared],
        [copy.grow, [6, -3, 4, 0, -8], copy.grown],
        [copy.ration, [0, -8, -3, 0, 4], copy.rationed],
      ],
    };
  }
  if (at === 6 && events.shortage !== undefined && events.migration === undefined) {
    const copy = msg.cascade;
    const relief = events.shortage === 0;
    return {
      event: 'migration', title: copy.migration, question: copy.where,
      story: [copy.routes, copy.houses, copy.exodus][events.shortage],
      options: [
        [copy.host, [0, 5, relief ? 3 : -5, 0, -2], copy.hosted],
        [copy.expand, [2, -4, events.shortage === 1 ? 12 : 7, 0, -5], copy.expanded],
        [copy.transfer, [-3, -4, 0, 7, 3], copy.transferred],
      ],
    };
  }
  if (at === 8 && events.storm === undefined) {
    const shielded = s.technology === 0 && path[7] === 0 && path[4] !== 2;
    const exposed = path[7] === 1 || path[4] === 2;
    return {
      event: 'storm',
      title: msg.crises.storm.title,
      story:
        shielded ? msg.crises.storm.storyWarned :
        formatText(msg.crises.storm.disruption, { impact: (exposed
          ? msg.crises.storm.storyVulnerable
          : msg.crises.storm.storyDefault) }),
      question: exposed ? msg.crises.storm.questionVulnerable : msg.crises.storm.questionWarned,
      options: [
        [
          msg.crises.storm.choice1.label,
          [2, 2, 0, shielded ? 0 : exposed ? -9 : -2, -4],
          exposed ? msg.crises.storm.choice1.outcomeVulnerable : msg.crises.storm.choice1.outcomeWarned,
        ],
        [msg.crises.storm.choice2.label, [4, 4, -4, -5, 2], msg.crises.storm.choice2.outcome],
        [
          msg.crises.storm.choice3.label,
          [-10, -10, 0, -9, 6],
          msg.crises.storm.choice3.outcome,
        ],
      ],
    };
  }
  if (
    at === 8 &&
    events.coalition === undefined &&
    (events.disaster === 2 || events.storm === 2 || Math.min(science, unity) < 45)
  ) {
    const opponents = events.storm === 2 || events.disaster === 2
      ? msg.crises.displaced
      : msg.crises.suburbs;
    return {
      event: 'coalition',
      title: msg.crises.councilSplit.title,
      story:
        formatText(msg.crises.councilSplit.story, { opponents }),
      question: msg.crises.councilSplit.question,
      options: [
        [msg.crises.councilSplit.choice1.label, [15, 15, -5, 0, -3], msg.crises.councilSplit.choice1.outcome],
        [msg.crises.councilSplit.choice2.label, [8, 8, 0, -6, 0], msg.crises.councilSplit.choice2.outcome],
        [
          msg.crises.councilSplit.choice3.label,
          [-7, -7, -12, -6, -5],
          msg.crises.councilSplit.choice3.outcome,
        ],
      ],
    };
  }
  if (at === 11 && events.council === undefined && events.coalition !== 2) {
    return {
      event: 'council', legacy: s.central ? msg.past.revolt : undefined,
      title: msg.crises.warThreat.title,
      story:
        msg.crises.warThreat.story,
      question: msg.crises.warThreat.question,
      options: [
        [
          msg.crises.warThreat.choice1.label,
          [3, s.central ? -4 : 3, -4, 0, -3],
          msg.crises.warThreat.choice1.outcome,
        ],
        [msg.crises.warThreat.choice2.label, [1, s.central ? 7 : 1, -6, -2, 0], msg.crises.warThreat.choice2.outcome],
        [msg.crises.warThreat.choice3.label, [-9, -9, -12, -8, -6], msg.crises.warThreat.choice3.outcome],
      ],
    };
  }
  if ((events.coalition === 2 || events.council === 2) && events.war === undefined) {
    return {
      event: 'war',
      title: events.council === 2 ? msg.crises.civilWar.titleWar : msg.crises.civilWar.titleUnrest,
      story:
        msg.crises.civilWar.story,
      question: msg.crises.civilWar.question,
      options: [
        [
          msg.crises.civilWar.choice1.label,
          [12, 12, 4, 0, -7],
          msg.crises.civilWar.choice1.outcome,
        ],
        [msg.crises.civilWar.choice2.label, [7, 7, -4, -4, 0], msg.crises.civilWar.choice2.outcome],
        [
          msg.crises.civilWar.choice3.label,
          [-25, -25, -30, -24, -20],
          msg.crises.civilWar.choice3.outcome,
        ],
      ],
    };
  }
}
