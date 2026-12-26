import { msg } from '../locales/index.ts';
import type { Lesson, Mind, MindPath } from './mind.ts';
import type { Question } from './community.ts';
import type { Habitat } from '../morphology.ts';

const c = msg.culture;
export type Signal = keyof typeof c.signals;
export type Cognition = keyof typeof c.minds;
type Delta = [number, number, number, number];
export const signalTurn = 3, memoryTurn = 18, scopeTurn = 23, thoughtTurn = 24;
export const milestones = [signalTurn, memoryTurn, scopeTurn, thoughtTurn];

// Trait slot 12 is the sensory choice in the compact anatomy history.
export function inheritedSense(body: readonly number[]): Mind['sense'] {
  return (['light', 'chemical', 'wave'] as const)[body[12]];
}

function nativeChannels(path: MindPath, habitat: Habitat): Signal[] {
  if (path === 'network') return ['link', 'chemical', 'light'];
  if (habitat === 'water') return [path === 'arms' ? 'color' : 'wave', 'electric', 'light'];
  if (habitat === 'air') return ['wave', 'color', 'light'];
  return ['chemical', 'wave', path === 'swarm' ? 'light' : 'color'];
}
export function channels(path: MindPath, habitat: Habitat, sense?: Mind['sense']): Signal[] {
  const available = nativeChannels(path, habitat);
  if (sense && !available.includes(sense)) available[2] = sense;
  return available;
}

const faculties: Record<Signal, Delta> = {
  link: [2, 4, 6, -2], chemical: [0, 3, -1, 6], wave: [1, 6, -3, 2],
  light: [0, 7, -2, 2], color: [4, 5, -2, 0], electric: [-1, 4, 5, 1],
};
const modes: Cognition[][] = [
  ['individual', 'collective', 'temporary'],
  ['distributed', 'symbiotic', 'collective'],
  ['temporary', 'planetary', 'distributed'],
];
const socialStrength: Record<Cognition, Delta> = {
  individual: [0, 6, -2, 1], collective: [4, -2, 3, 0], distributed: [1, -2, 6, 0],
  symbiotic: [3, 1, -2, 3], temporary: [-2, 4, 0, 3], planetary: [2, 0, -2, 5],
};

export function signalOf(m: Mind) {
  if (!m.habitat || m.choices.length <= signalTurn) return;
  return channels(m.path, m.habitat, m.sense)[m.choices[signalTurn] % 3];
}
export function cognitionOf(m: Mind) {
  if (!m.habitat || m.choices.length <= thoughtTurn) return;
  return modes[m.choices[scopeTurn] % 3][m.choices[thoughtTurn] % 3];
}
export function identity(m: Mind) {
  const signal = signalOf(m), mind = cognitionOf(m);
  return [signal && c.signals[signal].name, mind && c.minds[mind].name].filter((s): s is string => !!s);
}

// The choices already live in the save. Only new games have a habitat marker.
export function culturalLessons(base: Lesson[], m: Mind) {
  if (!m.habitat) return base;
  const steps = base.slice();
  if (m.ice) steps[0] = { ...base[0], story: msg.iceLineage[m.ice].memory + ' ' + base[0].story };
  const available = channels(m.path, m.habitat, m.sense);
  const key = signalOf(m) ?? available[0];
  const signal = c.signals[key];
  const minds = modes[(m.choices[scopeTurn] ?? 0) % 3];
  function rewrite(i: number, title: string, story: string, question: string, labels: string[], notes: string[], changes?: Delta[]) {
    const original = base[i];
    steps[i] = { ...original, title, story, question, outcomes: [notes[0], notes[1], notes[2]],
      options: labels.map((label, j) => [label, changes?.[j] ?? original.options[j][1]]) };
  }
  rewrite(signalTurn, c.signalTitle, c.signalStory, c.signalQuestion,
    available.map(k => c.signals[k].label), available.map(k => c.signals[k].outcome), available.map(k => faculties[k]));
  steps[signalTurn].why = available.map(k => c.signalTradeoffs[k]);
  if (m.sense) {
    const response = available.indexOf(m.sense);
    const lesson = steps[signalTurn];
    lesson.legacy = { response, note: c.sensitivity[m.sense] };
    const delta: Delta = [...faculties[m.sense]];
    delta[1] += 3;
    lesson.options[response][1] = delta;
  }
  // The visiting species can sing even if our own species has no voice.
  const contact = base[11];
  const [, change, singers, weavers] = contact.options[0];
  steps[11] = { ...contact, story: m.isolated ? signal.problem : contact.story,
    options: [[signal.reply, change, singers, weavers], ...contact.options.slice(1)],
    outcomes: [m.isolated ? c.contact : c.answered, contact.outcomes[1], contact.outcomes[2]] };
  rewrite(13, c.abstraction, c.absent, c.absentQ, c.absentChoices, c.absentNotes);
  rewrite(memoryTurn, c.archiveTitle, signal.archive, c.archiveQ,
    [c.family, signal.keep, c.practice], [c.familyNote, c.archiveNote, c.practiceNote],
    [[6, -2, -4, 1], [-2, 2, 2, 6], [3, -3, 3, 4]]);
  rewrite(scopeTurn, c.scope, c.scopeStory, c.scopeQ, c.scopeChoices, c.scopeNotes);
  rewrite(thoughtTurn, c.thinking, c.thinkingStory, c.thinkingQ,
    minds.map(k => c.minds[k].label), minds.map(k => c.minds[k].outcome));
  steps[memoryTurn].why = c.archiveTradeoffs;
  steps[scopeTurn].why = c.scopeTradeoffs;
  steps[thoughtTurn].why = minds.map(k => c.minds[k].why);
  return steps;
}

export function inheritedCulture(mind: Mind): Delta {
  const type = cognitionOf(mind);
  return type ? socialStrength[type] : [0, 0, 0, 0];
}

export function culturalMeetings(steps: Question[], m: Mind, solo: boolean) {
  const key = signalOf(m), type = cognitionOf(m);
  if (!key || !type) return steps;
  const signal = c.signals[key], mind = c.minds[type];
  const response = m.choices[memoryTurn];
  const benefit = key === 'wave' || key === 'light' ? 0 : key === 'chemical' || key === 'color' ? 1 : 2;
  steps[1].story = signal.custom + ' ' + (m.choices[memoryTurn] === 1 ? c.voices :
    solo ? c.testimony : steps[1].story);
  steps[1].options[2] = [c.inspect, steps[1].options[2][1], c.observed];
  steps[1].legacy = signal.archive;
  steps[1].options[benefit][1][2] += 4;
  steps[6] = { title: c.signalsFail, why: c.repairHints, story: signal.problem, question: c.signalQ,
    options: [[signal.repair, [1,-6,10,2], c.responseNotes[0]],
      [c.responses[1], [6,3,2,-7], c.responseNotes[1]], [c.responses[2], [-3,9,-7,4], c.responseNotes[2]]] };
  steps[9].story = signal.custom + ' ' + steps[9].story;
  steps[10] = { title: c.cultureLoss, why: c.recoverHints, story: mind.loss, question: c.cultureQ, legacy: signal.custom,
    options: [[c.restore, [1,-6,10,2], mind.restore], [c.copy, [8,2,2,-7], c.copied],
      [c.experiment, [-5,9,-3,5], c.tested]] };
  if (response < 3) {
    const option = steps[10].options[response];
    option[1][3] += 5;
    option[2] += ' ' + c.old;
  }
  return steps;
}
