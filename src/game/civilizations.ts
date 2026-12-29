import { freshLegacy, profiles } from './formLegacy.ts';
import { practiceStep } from './practices.ts';
import { formatText, msg } from '../locales/index.ts';
import { cognitionOf, signalOf } from './culture.ts';
import type { Mind } from './mind.ts';
import type { Dilemma, Foundation } from './foundation.ts';

const c = msg.culture;
export type Way = keyof typeof c.ways;
export type LivingWay = Exclude<Way, 'engineer'>;
export type Destiny = keyof typeof c.destinies;
export type Fate = Foundation & { path: LivingWay; treaty?: number };
type Delta = Dilemma['options'][number][1];
type Effects = [Delta, Delta, Delta, ...Delta[]];
type Narrative = { why?: string[]; title: string; story: string; a: string; b: string; d: string; x: string; y: string; z: string };

export const approaches: Way[][] = [
  ['eco', 'bio', 'nomad'],
  ['bio', 'engineer', 'info'],
  ['sym', 'info', 'nomad'],
];
export const ambitions: Record<LivingWay, Destiny[]> = {
  bio: ['seeds', 'sleep', 'garden', 'arks', 'starborn'],
  eco: ['living', 'garden', 'planetMind'],
  nomad: ['watch', 'seeds', 'sleep'],
  sym: ['alliance', 'merge', 'living'],
  info: ['planetMind', 'watch', 'merge'],
};
export function livingWay(f?: Foundation) {
  return f?.way === 'engineer' ? undefined : f?.way;
}

function decision(title: string, story: string, question: string, labels: string[], notes: string[], effects: Effects): Dilemma {
  const option = (i: number): Dilemma['options'][number] => [labels[i], effects[i], notes[i]];
  return { title, story, question, options: [option(0), option(1), option(2), ...effects.slice(3).map((_, i) => option(i + 3))] };
}

function chapter(n: Narrative, effects: Effects, question = c.commonQ, danger?: string) {
  return { ...decision(n.title, n.story, question, [n.a, n.b, n.d], [n.x, n.y, n.z], effects), why: n.why, danger };
}

// Use the same resource order and checks as settlements, including recovery forecasts.
function seasons(path: LivingWay, mind: Mind): Dilemma[] {
  const t = c.chapters;
  const w = c.ways[path];
  const signal = signalOf(mind);
  const channel = signal ? c.signals[signal] : undefined;
  const steps: Dilemma[] = [
    chapter(w, [[10,0,-8,2], [-8,11,0,3], [-5,0,11,3]]),
    chapter(t.hunger, [[-12,0,0,11],[7,-12,5,0],[-7,12,0,-5]], c.commonQ, msg.hazards.hunger),
    practiceStep(path, 0),
    chapter(t.trust, [[0,7,8,-9],[-9,0,7,7],[8,0,-11,7]]),
    chapter({...t.signal, story: (channel?.custom ?? '') + ' ' + t.signal.story}, [[-7,13,4,2],[-8,4,12,0],[7,0,-11,8]]),
    chapter(t.break, [[-12,9,5,0],[-8,0,3,10],[6,-14,9,0]], c.commonQ, msg.hazards.catastrophe),
    practiceStep(path, 1),
    chapter(t.work, [[5,-8,0,9],[-11,12,4,0],[10,5,-9,-3]]),
    chapter(t.shelter, [[12,-10,0,4],[-6,0,3,10],[-9,0,12,3]], w.crisis),
    chapter(t.error, [[-13,0,4,9],[0,9,5,-11],[0,0,-13,13]], c.commonQ, msg.hazards.catastrophe),
    practiceStep(path, 2),
    chapter({...t.school, story: (channel?.archive ?? '') + ' ' + t.school.story}, [[-9,0,9,6],[0,5,-9,10],[12,4,0,-11]]),
    chapter(t.border, [[-10,8,8,0],[0,-8,5,9],[12,3,-10,0]]),
    chapter(t.treaty, [[7,0,0,7],[0,10,0,4],[3,0,11,0]], c.treatyQ),
  ];
  for (const i of [3, 7, 11]) steps[i].usePractice = path;
  steps[2].film = 'first-practice';
  // This array starts after two introductory decisions. Protection uses
  // absolute choice indices, so the interpreters and landmarks are at 6.
  steps[5].protection = { turn: 6, choice: 1, resource: 2, gain: 8, note: c.backup };
  steps[9].protection = { turn: 5, choice: 1, resource: 3, gain: 8, note: c.verified };
  steps[11].protection = { turn: 6, choice: 0, resource: 3, gain: 4, note: c.mentors };
  return steps;
}

const pathDeltas: Record<Way, Delta> = {
  eco: [12,-9,0,3], bio: [6,7,-9,0], nomad: [-9,0,11,4],
  engineer: [7,6,-9,0], info: [-9,0,11,4], sym: [12,-9,0,3],
};

export function civilizationStory(original: Dilemma[], mind: Mind, state?: Foundation): Dilemma[] {
  if (!mind.habitat || !state) return original;
  const family = state.choices[0] ?? 1;
  const ways = approaches[family] ?? approaches[1];
  const start = decision(c.turning, c.turningStory, c.turningQ, c.choose, c.chosen,
    [[12,3,-9,0],[5,10,0,-9],[3,-7,9,3]]);
  start.why = c.turningTradeoffs;
  const choose = decision(c.direction, c.directionStories[family], c.directionQ,
    ways.map(k => c.ways[k].label), ways.map(k => c.ways[k].note),
    ways.map(k => pathDeltas[k]) as Effects);
  choose.ways = ways;
  choose.why = ways.map(k => c.wayHints[k]);
  const path = livingWay(state);
  const rest = path ? seasons(path, mind) : original.slice(2);
  // The neighbours who founded the first camp can honour the agreement
  // from episode V, whichever way the player has since taken.
  const partner = state.charter?.partner;
  if (partner && !mind.isolated && !rest[12].partnerAid) {
    const border = rest[12];
    const resource = { singers: 2, weavers: 0, guides: 3 }[partner];
    const help = msg.neighbourWorld[partner].help;
    const options = structuredClone(border.options);
    for (const option of options) {
      option[1][resource] += 6;
      option[2] += ' ' + help;
    }
    rest[12] = { ...border, partnerAid: true, story: border.story + ' ' + help, options };
  }
  // Both versions of public works have the same prices. Preserve practice,
  // choice indices and the resource vectors for old replays and forecasts.
  const id = state.formLegacy?.id;
  if (id) {
    const p = msg.pioneers;
    const idea = p.inventions[id];
    const proposal = formatText(p.story, { idea: idea[0].toLowerCase()+idea.slice(1) });
    const works = rest[7];
    const [share, teach, keep] = works.options;
    rest[7] = { ...works, workshop: true, title: msg.forms[id] + ' · ' + p.title, story: proposal, question: p.question, why: p.why,
      options: [[p.share, share[1], p.shared], [p.teach, teach[1], p.taught], [p.keep, keep[1], p.kept]] };
  }
  // Forecasts may pass an already prepared engineering route back in.
  const treaty = rest[13];
  if (treaty.film !== 'pact') {
    const value = state.charter?.value;
    const options = structuredClone(treaty.options);
    const why = [...(treaty.why ?? c.chapters.treaty.why)];
    if (value === 0 || value === 1 || value === 2) {
      const index = [0, 2, 1][value];
      const offer = options[index];
      why[index] += ' · ' + Object.values(msg.community.values)[value] + ' · ' + msg.foundation.resources.trust + ' +3';
      offer[1][3] += 3;
      offer[2] += ' ' + msg.foundation.pactHelp[value];
    }
    rest[13] = { ...treaty, film: 'pact', options, why };
  }
  return [start, choose, ...rest];
}

export function startFate(state: Foundation, path: LivingWay, mind: Mind): Fate {
  const specialty = { bio: 1, eco: 0, sym: 3, info: 1, nomad: 2 }[path];
  const scores = state.scores.map((value, i) => 38 + Math.floor((value - 50) / 4) + (i === specialty ? 6 : 0));
  const strength = cognitionOf(mind);
  if (strength) scores[({ individual: 1, collective: 3, distributed: 2, planetary: 0, symbiotic: 3, temporary: 2 })[strength]] += 3;
  const resource = state.workshop === 1 && state.formLegacy ? profiles[state.formLegacy.id][3][0]
    : [3, 1, 0][state.workshop ?? -1];
  if (state.formLegacy && resource != null) scores[resource]++;
  return { ...freshLegacy(mind.formLegacy?.id), path, scores, choices: [], practice: state.practice, treaty: state.choices.at(-1) };
}

export function ambition(fate: Fate) {
  return ambitions[fate.path][fate.choices[0]];
}

// A technique learned during the trial can help the generation that keeps the record.
const trialBenefits: Record<LivingWay, [choice: number, resource: number]> = {
  bio: [0, 0], eco: [1, 0], nomad: [0, 2], sym: [1, 3], info: [0, 1],
};

export function fateStory(fate: Fate, mind: Mind): Dilemma[] {
  const options = ambitions[fate.path];
  const id = ambition(fate) ?? options[0];
  const goal = c.destinies[id];
  const voyage = id === 'arks' || id === 'starborn' ? msg[id] : undefined;
  const trial = c.pathTrials[fate.path];
  const legacy = trial.echo[fate.choices[6]];
  const danger = c.crises[id];
  const crisis = decision(danger.title, danger.story, danger.question,
    [danger.a, danger.b, danger.d], voyage?.flareNotes ?? c.crisisNotes, [[10,2,-6,0],[-8,10,1,3],[0,-6,8,5]]);
  crisis.danger = msg.hazards.catastrophe;
  // Early approaches can mitigate a specific risk when it returns.
  const science = msg.scienceVII;
  const preparation: Record<Destiny, string> = {
    planetMind: science.relayHelp, garden: science.gardenHelp, living: science.livingHelp,
    alliance: science.allianceHelp, sleep: science.sleepHelp, seeds: science.seedsHelp,
    merge: science.mergeHelp, watch: science.watchHelp, arks: msg.arks.layers, starborn: msg.starborn.layers,
  };
  crisis.protection = { turn: 1, choice: 1, gain: 5, resource: 1, note: preparation[id] };
  const t = c.chapters;
  const signal = signalOf(mind);
  const opening: Effects = [[8,-4,0,2],[0,9,-4,1],[-4,0,9,1]];
  while (opening.length < options.length) opening.push([8,-4,0,2]);
  const finalEffects: Effects = [[7,0,0,7],[0,10,0,4],[3,0,11,0]];
  const lead = formatText(c.storyGoal, { goal: goal.label.toLowerCase() });
  const steps: Dilemma[] = [
    decision(c.purpose, c.purposeStory, c.purposeQ,
      options.map(k => c.destinies[k].label), options.map(k => formatText(c.purposeNote, { goal: c.destinies[k].label.toLowerCase() })),
      opening),
    decision(c.approach, goal.story, goal.question, [goal.a, goal.b, goal.d], voyage?.shieldNotes ?? c.approachNotes,
      [[10,0,-6,1],[-8,11,0,3],[0,-5,9,3]]),
    practiceStep(fate.path, 3),
    chapter(t.famine, [[-12,0,0,11],[7,-12,5,0],[-7,12,0,-5]], c.commonQ, msg.hazards.hunger),
    practiceStep(fate.path, 4),
    crisis,
    chapter(voyage?.light ?? trial, [[-4,9,3,0],[-7,0,9,5],[9,0,-9,4]], voyage?.light.question ?? trial.question),
    chapter(voyage?.sleep ?? t.interrupt, [[-12,9,5,0],[-8,0,3,10],[6,-14,9,0]], voyage?.sleep.question ?? c.commonQ, voyage ? undefined : msg.hazards.catastrophe),
    decision(c.returning, lead + ' ' + (signal ? c.signals[signal].archive : t.school.story),
      c.legacyQ, [c.family, signal ? c.signals[signal].keep : c.copy, c.practice],
      [c.familyNote, c.archiveNote, c.practiceNote], [[8,7,-5,-5],[-8,9,7,0],[0,-4,2,9]]),
    chapter(voyage?.launch ?? (legacy ? { ...t.departure, story: legacy + ' ' + c.young } : t.departure),
      [[-10,8,8,0],[0,-8,5,9],[12,3,-10,0]], voyage?.launch.question),
    voyage ? chapter(voyage.sails, finalEffects, voyage.sails.question)
      : decision(c.future, lead + ' ' + c.closure, c.futureQ, c.endChoices, c.endNotes, finalEffects),
  ];
  // The settlement pact helps one concrete response to the first shortage.
  // Keep the shared chapter strings and their forecast variants immutable.
  const pact = fate.treaty;
  if (pact === 0 || pact === 1 || pact === 2) {
    const answer = pact === 0 ? 0 : 1;
    const action = steps[3].options[answer];
    action[1][pact === 1 ? 1 : 0] += 4;
    action[2] += ' ' + [science.aid, science.school, science.exchange][pact];
    const why = [...t.famine.why];
    why[answer] += ' · ' + science.past;
    steps[3].why = why;
  }
  for (const i of [3, 5]) steps[i].usePractice = fate.path;
  if (id === 'watch') steps[1].film = 'transit';
  if (voyage) steps[9].film = 'insertion';
  steps[0].why = c.purposeHints[fate.path];
  steps[8].why = c.keepHints;
  if (!voyage) steps[10].why = c.futureHints;
  const focus = { starborn: 1, arks: 1, seeds: 1, sleep: 0, planetMind: 2, garden: 0, watch: 1, merge: 3, living: 2, alliance: 3 }[id];
  steps[9].protection = { turn: 4, choice: focus % 3, resource: focus, gain: 5, note: c.trialBenefit };
  steps[3].protection = { turn: 2, choice: 0, resource: 0, gain: 8, note: c.stored };
  steps[7].protection = { turn: 4, choice: 2, resource: 2, gain: 8, note: c.verified };
  const [choice, resource] = trialBenefits[fate.path];
  steps[8].protection = { turn: 6, choice, resource, gain: 5, note: voyage?.lightBenefit ?? trial.benefit };
  return steps;
}
