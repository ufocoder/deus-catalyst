import { msg, formatText } from './locales/index.ts';
import type { Decision, Society } from './society.ts';
import type { System } from './world.ts';

const disasters = {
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
): keyof typeof disasters {
  const n = Math.floor(w.terrainSeed);
  if (w.kind === 'icy') return n % 2 ? 'fracture' : 'flood';
  if (w.kind === 'giant') return n % 2 ? 'vortex' : 'lightning';
  const options: (keyof typeof disasters)[] = ['meteor'];
  if (w.water > 0) options.push('tsunami');
  if (w.volcanism > 0) options.push('eruption');
  return options[n % options.length];
}
export function crisis(world: System, s: Society): Decision | undefined {
  const { path, levels, events } = s;
  const [science, unity] = levels;
  const at = path.length;
  if (at === 5 && events.disaster === undefined) {
    const [title, description, rescue] = disasters[hazard(world)];
    const vulnerable = path[4] === 2 || path[3] === 1;
    const prepared = s.technology === 0 && path[3] === 2 && path[4] === 1;
    const damage = prepared ? 0 : vulnerable ? 16 : 8;
    const story =
      description +
      (vulnerable ? msg.crises.impact.vulnerable : msg.crises.impact.neighbours) +
      (prepared ? msg.crises.impact.warning : s.technology === 0 ? msg.crises.impact.early : '');
    return {
      event: 'disaster',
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
      question: shielded ? msg.crises.storm.questionWarned : msg.crises.storm.questionVulnerable,
      options: [
        [
          msg.crises.storm.choice1.label,
          [2, 2, 0, shielded ? 0 : exposed ? -9 : -2, -4],
          shielded ? msg.crises.storm.choice1.outcomeWarned : msg.crises.storm.choice1.outcomeVulnerable,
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
      event: 'council',
      title: msg.crises.warThreat.title,
      story:
        msg.crises.warThreat.story,
      question: msg.crises.warThreat.question,
      options: [
        [
          msg.crises.warThreat.choice1.label,
          [3, 3, -4, 0, -3],
          msg.crises.warThreat.choice1.outcome,
        ],
        [msg.crises.warThreat.choice2.label, [1, 1, -6, -2, 0], msg.crises.warThreat.choice2.outcome],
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
