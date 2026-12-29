import { learningGain, learningReward, foragingSkill } from './learning.ts';
import { applyLegacy, type FormLegacy, legacyNote } from './formLegacy.ts';
import type { People } from './neighbourWorld.ts';
import { msg, formatText } from '../locales/index.ts';
import { applyMindEvents, type Contact, type MindEvent, type MindEvents } from './mindEvents.ts';
import { expandLessons, firstContact } from './mindPeriods.ts';
import { type IceForm, bodyForm, iceForm, cloudForm, specialization, creatureHabitat, type Habitat } from '../morphology.ts';
import type { World } from '../world.ts';
import { neighbourName } from './neighbours.ts';
import type { Affinity, Population, Guide } from './types.ts';

export const faculties = [msg.mind.faculties.intellect, msg.mind.faculties.language, msg.mind.faculties.cohesion, msg.mind.faculties.culture];
export const target = 50;
export const lessons = [
  msg.mind.lessons.intellect,
  msg.mind.lessons.language,
  msg.mind.lessons.cohesion,
  msg.mind.lessons.culture,
];
export const paths = {
  arms: [
    msg.mind.paths.arms.name,
    msg.mind.paths.arms.story,
    msg.mind.paths.arms.explore,
    msg.mind.paths.arms.tool,
    msg.mind.paths.arms.answer,
    0,
  ],
  swarm: [
    msg.mind.paths.swarm.name,
    msg.mind.paths.swarm.story,
    msg.mind.paths.swarm.explore,
    msg.mind.paths.swarm.tool,
    msg.mind.paths.swarm.answer,
    2,
  ],
  sky: [
    msg.mind.paths.sky.name,
    msg.mind.paths.sky.story,
    msg.mind.paths.sky.explore,
    msg.mind.paths.sky.tool,
    msg.mind.paths.sky.answer,
    1,
  ],
  water: [
    msg.mind.paths.water.name,
    msg.mind.paths.water.story,
    msg.mind.paths.water.explore,
    msg.mind.paths.water.tool,
    msg.mind.paths.water.answer,
    1,
  ],
  land: [
    msg.mind.paths.land.name,
    msg.mind.paths.land.story,
    msg.mind.paths.land.explore,
    msg.mind.paths.land.tool,
    msg.mind.paths.land.answer,
    3,
  ],
  network: [
    msg.mind.paths.network.name,
    msg.mind.paths.network.story,
    msg.mind.paths.network.explore,
    msg.mind.paths.network.tool,
    msg.mind.paths.network.answer,
    3,
  ],
} as const;
export type MindPath = keyof typeof paths;
export function mindPath(w: World, b: readonly number[]): MindPath {
  const ice = iceForm(w, b);
  if (ice) {
    if (ice === 'iceWalker') return 'land';
    if (ice === 'lightWeaver') return 'network';
    if (ice === 'crystalCrab') return 'swarm';
    return 'water';
  }
  const cloud = cloudForm(w, b);
  if (cloud) return cloud === 'skyReef' ? 'network' : 'sky';
  const shape = bodyForm(w, b);
  const movement = specialization(w, b);
  if (shape === msg.forms.octopus || shape === msg.forms.webbedOctopus) return 'arms';
  if (movement === msg.forms.sixLegged || movement === msg.forms.armoured) return 'swarm';
  if (shape === msg.forms.network || shape === msg.forms.bubbles || shape === msg.forms.polyp)
    return 'network';
  const environment = creatureHabitat(w, b);
  if (environment === 'air') return 'sky';
  if (environment === 'water') return 'water';
  return 'land';
}

type Scores = [number, number, number, number];
type Option = [string, Scores, number?, number?];
export type Lesson = {
  why?: string[];
  legacy?: { response: number; note: string };
  event?: MindEvent;
  outcomes: [string, string, string];
  scarcity?: boolean;
  cooperation?: boolean;
  title: string;
  story: string;
  question: string;
  options: Option[];
};
// Existing saves without this flag finish their original ten lessons.
export type Mind = {
  formLegacy?: FormLegacy;
  ice?: IceForm; peoples?: People[]; regrouped?: boolean; sense?: 'light' | 'chemical' | 'wave'; habitat?: Habitat; displacedRivals?: boolean; photosynthesis?: boolean; shelters?: boolean; contact?: Contact; expanded?: boolean; isolated?: boolean; scores: number[]; singers: number; weavers: number; guide?: Guide; guides?: number; path: MindPath; choices: number[] };
export function awaken(stats: Population, path: MindPath, affinity: Affinity & { guide?: Guide } = {}): Mind {
  const scores = [
    22 + Math.round(stats.intellect / 8),
    27,
    24 + Math.round(stats.vitality / 12),
    21 + Math.round(stats.ecosystem / 12),
  ];
  scores[paths[path][5]] += 7;
  return { expanded: true, scores, singers: affinity.singers ?? 0, weavers: affinity.weavers ?? 0,
    ...(affinity.guide && { guide: affinity.guide, guides: affinity.guides ?? 0 }), choices: [], path };
}

// A body plan can survive a move to a new habitat. Keep the skill and change its use.
export function foragingMethod(path: MindPath, habitat: Habitat) {
  if (path === 'arms' && habitat !== 'water') return habitat === 'air' ? 'cocoon' : 'pod';
  if (path === 'swarm' && habitat === 'air') return 'mesh';
  return path;
}

export function curriculum(path: MindPath, kind: World['kind'], isolated = false, expanded = true, events?: MindEvents, habitat: Habitat = path === 'water' || path === 'arms' ? 'water' : path === 'sky' ? 'air' : 'land'): Lesson[] {
  const env = kind === 'giant' ? 'air' : kind === 'icy' && path !== 'land' ? 'water' : habitat;
  const method = foragingMethod(path, env);
  const base = msg.mind.paths[path];
  const species = method === 'mesh' ? { ...base, ...msg.habitat.mesh }
    : method === 'cocoon' || method === 'pod' ? { ...base, ...msg.habitat.husks, ...msg.habitat[method] }
    : base;
  const { story: discovery, explore, tool, answer: signal, explored, usedTool, answered, memory: medium } = species;
  const contact = msg.contactHabitat[kind === 'icy' ? 'ice' : env];
  const { passage, storm } = contact;
  const refuge =
    env === 'air'
      ? msg.mind.refuge.air
      : kind === 'icy'
        ? msg.mind.refuge.ice
        : msg.mind.refuge.land;
  const steps: Lesson[] = [
    {
      title: msg.mind.curiosity.title,
      story: discovery,
      question: species.question,
      outcomes: [
        explored,
        species.observed,
        species.pushed,
      ],
      options: [
        [explore, [13, 0, -3, 4]],
        [species.observe, [4, 5, 4, 6]],
        [species.push, [16, 0, -15, 0]],
      ],
    },
    {
      title: msg.mind.memory.title,
      story:
        msg.mind.memory.story,
      question: msg.mind.memory.question,
      outcomes: [
        msg.mind.memory.choice1.outcome,
        msg.mind.memory.choice2.outcome,
        msg.mind.memory.choice3.outcome,
      ],
      options: [
        [msg.mind.memory.choice1.label, [9, -4, 0, -10]],
        [msg.mind.memory.choice2.label, [5, 6, 3, 7]],
        [msg.mind.memory.choice3.label, [0, 10, 3, 5]],
      ],
    },
    {
      title: msg.mind.tools.title,
      story: species.toolStory,
      question: msg.mind.tools.question,
      outcomes: [
        usedTool,
        msg.mind.tools.choice2.outcome,
        msg.mind.tools.choice3.outcome,
      ],
      options: [
        [tool, [12, 0, -2, 7]],
        [msg.mind.tools.choice2.label, [3, 6, 3, 9]],
        [msg.mind.tools.choice3.label, [0, -5, -16, -7]],
      ],
    },
    {
      title: msg.mind.singers.title,
      story:
        formatText(msg.mind.singers.story, { passage }),
      question: msg.mind.singers.question,
      outcomes: [
        answered,
        msg.mind.singers.choice2.outcome,
        msg.mind.singers.choice3.outcome,
      ],
      options: [
        [signal, [3, 10, 2, 2], 5],
        [msg.mind.singers.choice2.label, [1, 12, 4, 2], 10],
        [msg.mind.singers.choice3.label, [7, -10, 5, 0], -12],
      ],
    },
    {
      scarcity: true,
      title: msg.mind.weavers.title,
      story:
        formatText(msg.mind.weavers.story, { storm }),
      question: msg.mind.weavers.question,
      outcomes: [
        msg.mind.weavers.choice1.outcome,
        msg.mind.weavers.choice2.outcome,
        msg.mind.weavers.choice3.outcome,
      ],
      options: [
        [msg.mind.weavers.choice1.label, [0, 4, 12, 3], 0, 10],
        [msg.mind.weavers.choice2.label, [9, 0, 2, 7]],
        [msg.mind.weavers.choice3.label, [0, -6, -12, 0], 0, -12],
      ],
    },
    {
      title: msg.mind.awareness.title,
      story:
        msg.mind.awareness.story,
      question: msg.mind.awareness.question,
      outcomes: [
        msg.mind.awareness.choice1.outcome,
        msg.mind.awareness.choice2.outcome,
        msg.mind.awareness.choice3.outcome,
      ],
      options: [
        [msg.mind.awareness.choice1.label, [11, 3, 0, 4]],
        [msg.mind.awareness.choice2.label, [6, 5, 6, 2]],
        [msg.mind.awareness.choice3.label, [8, -12, -8, 0]],
      ],
    },
    {
      title: msg.mind.language.title,
      story:
        msg.mind.language.story,
      question: msg.mind.language.question,
      outcomes: [
        msg.mind.language.choice1.outcome,
        msg.mind.language.choice2.outcome,
        msg.mind.language.choice3.outcome,
      ],
      options: [
        [msg.mind.language.choice1.label, [6, 10, 0, 5], 4],
        [msg.mind.language.choice2.label, [1, 8, 4, 6], 8],
        [msg.mind.language.choice3.label, [0, -10, 5, -4], -6],
      ],
    },
    {
      title: msg.mind.culture.title,
      story: formatText(msg.mind.culture.story, { medium }),
      question: msg.mind.culture.question,
      outcomes: [
        msg.mind.culture.choice1.outcome,
        msg.mind.culture.choice2.outcome,
        msg.mind.culture.choice3.outcome,
      ],
      options: [
        [msg.mind.culture.choice1.label, [8, -5, -6, -12], 0, -7],
        [msg.mind.culture.choice2.label, [1, 5, 3, 13], 0, 9],
        [msg.mind.culture.choice3.label, [6, 2, 6, 9]],
      ],
    },
    {
      title: msg.mind.experience.title,
      story:
        msg.mind.experience.story,
      question: msg.mind.experience.question,
      outcomes: [
        msg.mind.experience.choice1.outcome,
        msg.mind.experience.choice2.outcome,
        msg.mind.experience.choice3.outcome,
      ],
      options: [
        [msg.mind.experience.choice1.label, [0, 6, 10, 2], 4, 4],
        [msg.mind.experience.choice2.label, [3, 7, 4, 3], 8, -6],
        [msg.mind.experience.choice3.label, [5, 2, 4, 6], -6, 8],
      ],
    },
    {
      title: msg.mind.reunion.title,
      story:
        formatText(msg.mind.reunion.story, { refuge }),
      question: msg.mind.reunion.question,
      outcomes: [
        msg.mind.reunion.choice1.outcome,
        msg.mind.reunion.choice2.outcome,
        msg.mind.reunion.choice3.outcome,
      ],
      options: [
        [msg.mind.reunion.choice1.label, [5, 5, 5, 7]],
        [msg.mind.reunion.choice2.label, [12, 1, 1, 8]],
        [msg.mind.reunion.choice3.label, [1, 8, 12, 1]],
      ],
    },
  ];


  // Keep the learning curve while removing diplomacy on solitary worlds.
  const local: Record<number, [string, string, string, string[], Lesson['outcomes']]> = {
    3: [msg.mind.isolated.dialogue.title, species.signalStory,
      msg.mind.isolated.dialogue.question, [signal, msg.mind.isolated.dialogue.choice2.label, msg.mind.isolated.dialogue.choice3.label],
      [answered, msg.mind.isolated.dialogue.choice2.outcome, msg.mind.isolated.dialogue.choice3.outcome]],
    4: [msg.mind.isolated.aid.title, formatText(msg.mind.isolated.aid.story, { storm }),
      msg.mind.isolated.aid.question, [msg.mind.isolated.aid.choice1.label, msg.mind.isolated.aid.choice2.label, msg.mind.isolated.aid.choice3.label],
      [msg.mind.isolated.aid.choice1.outcome, msg.mind.isolated.aid.choice2.outcome, msg.mind.isolated.aid.choice3.outcome]],
    6: [msg.mind.isolated.language.title, msg.mind.isolated.language.story,
      msg.mind.isolated.language.question, [msg.mind.isolated.language.choice1.label, msg.mind.isolated.language.choice2.label, msg.mind.isolated.language.choice3.label],
      [msg.mind.isolated.language.choice1.outcome, msg.mind.isolated.language.choice2.outcome, msg.mind.isolated.language.choice3.outcome]],
    7: [msg.mind.isolated.culture.title, medium, msg.mind.isolated.culture.question, [msg.mind.isolated.culture.choice1.label, msg.mind.isolated.culture.choice2.label, msg.mind.isolated.culture.choice3.label],
      [msg.mind.isolated.culture.choice1.outcome, msg.mind.isolated.culture.choice2.outcome, msg.mind.isolated.culture.choice3.outcome]],
    8: [msg.mind.isolated.experience.title, msg.mind.isolated.experience.story,
      msg.mind.isolated.experience.question, [msg.mind.isolated.experience.choice1.label, msg.mind.isolated.experience.choice2.label, msg.mind.isolated.experience.choice3.label],
      [msg.mind.isolated.experience.choice1.outcome, msg.mind.isolated.experience.choice2.outcome, msg.mind.isolated.experience.choice3.outcome]],
  };
  const core = isolated ? steps.map((step, i) => {
    if (!local[i]) return step;
    const [title, story, question, labels, outcomes] = local[i];
    return { ...step, title, story, question, outcomes, options: step.options.map((o, j): Option => [labels[j], o[1]]) };
  }) : steps;
  if (!expanded) return core;
  const route = expandLessons(core, refuge, isolated);
  route[4].why = [msg.mindLife.mentorCost, msg.mindLife.groupCost, msg.mindLife.delayCost];
  // A jet of water is a technique. It cannot crack or leave broken pieces.
  if (method === 'water' || method === 'pod' || method === 'cocoon') {
    const c = msg.mindLife;
    const test = route[6], setback = route[9];
    test.story = c.testStory;
    test.question = c.testQuestion;
    test.options[1][0] = c.testLabel;
    test.options[2][0] = c.testYoung;
    test.outcomes[1] = c.testOutcome;
    test.outcomes[2] = c.testYoungOutcome;
    setback.story = method === 'water' ? c.setback : c.drySetback;
    setback.question = c.setbackQ;
    setback.options.forEach((option, i) => option[0] = [c.repair, c.adjust, c.abandon][i]);
    setback.outcomes = [c.repairNote, c.adjustNote, c.abandonNote];
  }
  if (events) applyMindEvents(route, kind, events, env);
  return route;
}

export const outcomes = ['adaptation','language','split','memory'] as const;
export type MindEnding = typeof outcomes[number] | 'scarcity' | 'exhaustion';
const losses = [
  msg.mind.losses.intellect,
  msg.mind.losses.language,
  msg.mind.losses.cohesion,
  msg.mind.losses.culture,
];
export const scarcityMinimum = 20;
export const cooperationBonus = 5;
export const mindWait: Option[1] = [-3, -3, -4, -4];

export function learn(m: Mind, lesson: Lesson, choice: number, last: boolean) {
  const wait: Option = [msg.actions.wait, mindWait];
  const [label, change, singers = 0, weavers = 0] = choice === 3 ? wait : lesson.options[choice];
  let delta = change;
  let support = '';
  if (lesson.cooperation && !m.isolated && choice === 0) {
    const help = (attitude: number) => attitude >= 8 ? cooperationBonus : attitude < 0 ? -4 : 0;
    delta = [...delta];
    delta[1] += help(m.singers);
    delta[3] += help(m.weavers);
    const guides = m.guides ?? 0;
    const message = guides >= 8 ? msg.mind.support.guides : guides < 0 ? msg.mind.hostility.guides : '';
    if (m.guide) delta[2] += help(guides);
    support = [m.singers >= 8 ? msg.mind.support.singers : m.singers < 0 ? msg.mind.hostility.singers : '',
      m.weavers >= 8 ? msg.mind.support.weavers : m.weavers < 0 ? msg.mind.hostility.weavers : '',
      m.guide && message && formatText(message, { species: msg.guides[m.guide].name })].filter(Boolean).join(' ');
  }
  const scores = m.scores.map((n, i) => Math.min(100, Math.max(0, n + delta[i])));
  const practice = learningReward(m, choice);
  if (practice && scores[practice.stat] > 0 && scores[practice.stat] < 100) {
    scores[practice.stat] = Math.min(100, scores[practice.stat] + learningGain);
    support = [support, practice.note].filter(Boolean).join(' ');
  }
  if (m.expanded && m.habitat && choice !== 3) {
    const skill = foragingSkill(m.choices);
    if (m.choices.length === 9 && choice === 2 && skill) support = msg.mindLife.unpractised;
    if (m.choices.length === 18 && choice === 2 && skill === 'partial') support = msg.mindLife.relearn;
  }
  // The next generation can reproduce a method its teachers used.
  if (m.formLegacy && m.choices.length === 18 && choice === [2, 0, 1][m.choices[9]] && scores[3] > 0 && scores[3] < 100) {
    scores[3]++;
    support = [support, msg.pioneers.mentor].filter(Boolean).join(' ');
  }
  const legacy = applyLegacy(m, 4, m.scores, scores, choice === 3);
  const formNote = legacyNote(m, legacy, 4, faculties);
  const next: Mind = {
    ...m, ...legacy,
    scores,
    singers: m.singers + singers,
    weavers: m.weavers + weavers,
    choices: [...m.choices, choice],
  };
  if (lesson.event === 'visitors') {
    next.contact = (['exchange', 'observe', 'silence', 'missed'] as const)[choice];
  }
  const costly = scores[0] >= 55 && scores[2] < 15 && scores[2] > 0;
  const hungry = !!lesson.scarcity && scores[2] < scarcityMinimum;
  const risks = scores.flatMap((n, i) =>
    n === 0 || (last && n < target) || (i === 2 && (costly || hungry)) || (i === 0 && costly) ? [i] : [],
  );
  const warning = costly
    ? msg.mind.learningRisk
    : hungry
      ? msg.mind.cohesionRisk
      : undefined;
  const failure = costly
    ? msg.mind.unaffordable
    : hungry
      ? msg.mind.exhausted
      : risks.length
        ? losses[risks[0]]
        : undefined;
  const ending: MindEnding | undefined = costly ? 'exhaustion' : hungry ? 'scarcity' : outcomes[risks[0]];
  return {
    ending,
    next,
    label,
    warning,
    failure,
    risks,
    extinct: costly || hungry || scores[0] === 0,
    formNote, support: [support, formNote].filter(Boolean).join(' '),
    outcome: lesson.outcomes[choice] ?? (lesson.event === 'visitors' ? msg.mind.visitorsMissed : undefined),
    duration: m.expanded ? (choice === 3 ? 0.052 : 0.04) : (choice === 3 ? 0.13 : 0.1),
  };
}
export function relations(m: Mind) {
  if (m.isolated) return msg.mind.onlySpecies;
  const contact = m.expanded ? firstContact : 3;
  if (m.choices.length <= contact) return msg.mind.unknown;
  const attitude = (n: number) => (n >= 8 ? msg.mind.allies : n < 0 ? msg.mind.rivals : msg.mind.neutral);
  const ids: (keyof Affinity)[] = ['singers'];
  if (m.choices.length > contact + 1) ids.push('weavers');
  if (m.guide) ids.push('guides');
  return ids.map(id => formatText(msg.mind.relations, {
    species: neighbourName(id, m.guide), attitude: attitude(m[id] ?? 0),
  })).join(' ');
}
