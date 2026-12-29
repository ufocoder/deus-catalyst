import { losesEyespots } from './creatureLife.ts';
import { msg } from '../locales/index.ts';
import type { Stat, Step } from './types.ts';
import { impulseTurn, heartbeatTurn } from './cellProfile.ts';

// Each earlier strategy helps one particular response, not every action on the turn.
// Indices refer to the full decision history, before anatomyPath compacts it.
type Match = [response: number, stat: Stat];
type Link = { from: number; notes: (string | null)[]; matches: [Match, Match | null, Match]; chemical?: boolean };
const a = msg.adaptations;
const chemistryLinks: Record<number, Link> = {
  14: { from: 6, notes: msg.pioneers.chem, matches: [[0,'complexity'], [1,'stability'], [2,'energy']] },
  20: { from: 13, notes: a.peptides, matches: [[0,'complexity'], [1,'stability'], [2,'complexity']] },
  23: { from: 19, notes: a.copy, matches: [[1,'stability'], [0,'complexity'], [2,'complexity']] },
};
const colony = msg.colonyLife;
const wild = msg.creatureLife;
const livingLinks: Record<number, Link> = {
  13: { from: 5, notes: [colony.competition, colony.disperse, colony.timing], matches: [[0,'ecosystem'], [1,'mutability'], [2,'ecosystem']] },
  15: { from: 9, notes: [colony.kin, colony.switching, colony.exchange], matches: [[0,'vitality'], [1,'mutability'], [1,'ecosystem']] },
  21: { from: 13, notes: [colony.slowCentre, colony.flexible, colony.reserves], matches: [[2,'ecosystem'], [1,'mutability'], [0,'vitality']] },
  17: { from: 15, notes: [colony.repair, colony.replace, colony.independent], matches: [[0,'vitality'], [1,'mutability'], [2,'ecosystem']] },
  2: { from: 17, chemical: true, notes: a.pores, matches: [[2,'vitality'], null, [1,'mutability']] },
  5: { from: 1, notes: a.division, matches: [[1,'vitality'], [0,'ecosystem'], [2,'ecosystem']] },
  12: { from: 8, notes: msg.pioneers.cell, matches: [[1,'ecosystem'], [0,'vitality'], [2,'ecosystem']] },
  10: { from: 9, notes: a.kin, matches: [[0,'vitality'], [1,'mutability'], [1,'ecosystem']] },
  16: { from: 11, notes: a.delivery, matches: [[0,'ecosystem'], [1,'vitality'], [2,'mutability']] },
  [impulseTurn]: { from: 14, notes: a.motion, matches: [[0,'ecosystem'], [1,'vitality'], [2,'ecosystem']] },
  [heartbeatTurn]: { from: impulseTurn, notes: a.impulse, matches: [[2,'vitality'], [0,'ecosystem'], [1,'mutability']] },
  25: { from: 20, notes: a.fold, matches: [[1,'ecosystem'], [0,'vitality'], [2,'mutability']] },
  27: { from: 26, notes: [wild.partners, wild.prey, wild.filter], matches: [[0,'ecosystem'], [1,'vitality'], [2,'ecosystem']] },
  28: { from: heartbeatTurn, notes: a.rhythm, matches: [[0,'ecosystem'], [1,'mutability'], [2,'vitality']] },
  29: { from: 28, notes: [wild.feeding, wild.edges, wild.surface], matches: [[2,'ecosystem'], [0,'mutability'], [1,'vitality']] },
  45: { from: 35, notes: [wild.flankBonus, wild.ambushBonus, wild.feintBonus], matches: [[1,'vitality'], [0,'vitality'], [0,'ecosystem']] },
  31: { from: impulseTurn, notes: a.nerves, matches: [[1,'vitality'], [0,'mutability'], [2,'vitality']] },
  35: { from: 33, notes: a.nodes, matches: [[1,'intellect'], [0,'mutability'], [2,'vitality']] },
  44: { from: 40, notes: msg.pioneers.migration, matches: [[0,'vitality'], [1,'ecosystem'], [0,'vitality']] },
  50: { from: 44, notes: a.care, matches: [[1,'ecosystem'], [1,'intellect'], [0,'vitality']] },
  51: { from: 32, notes: a.senses, matches: [[1,'vitality'], [0,'intellect'], [1,'ecosystem']] },
};

function linkAt(episode: 1 | 2, step: Step, index: number) {
  if (episode === 1) return chemistryLinks[index];
  // Earlier saves with a combined biology chapter use different turn numbers.
  if (step.chapter === 3 && index === 45 && step.encounterSlot === 20) return livingLinks[index];
  if (step.chapter && !step.neighbourPlan) return livingLinks[index];
}

export const adaptationGain = 4;
export function adaptationFor(episode: 1 | 2, step: Step, chemistry: number[], biology: number[]) {
  const link = linkAt(episode, step, episode === 1 ? chemistry.length : biology.length);
  if (!link) return;
  const source = episode === 1 || link.chemical ? chemistry : biology;
  const prior = link.from === 32 && losesEyespots(source) ? 2 : source[link.from];
  const match = link.matches[prior];
  const note = link.notes[prior];
  if (!match || !note) return; // Waiting and incomplete histories confer no trait.
  const [response, stat] = match;
  return { response, stat, note };
}

// Recovery must not declare a goal unreachable before the source choice is made.
export function possibleGain(episode: 1 | 2, step: Step, index: number, stat: Stat) {
  return linkAt(episode, step, index)?.matches.some(match => match?.[1] === stat) ? adaptationGain : 0;
}

// Preserve option indices and effects for replays, forecasts and existing saves.
export function adaptedStep(step: Step, biology: number[], kind?: 'rocky' | 'giant' | 'icy'): Step {
  if (step.chapter === 2 && biology.length === 16) {
    const text = [colony.large, colony.small, colony.limited][biology[13]];
    return text ? { ...step, text } : step;
  }
  if (step.chapter === 3 && step.encounterSlot === 20 && biology.length === 45) {
    const history = [wild.flank, wild.ambush, wild.feint][biology[35]];
    return history ? { ...step, text: history + ' ' + step.text } : step;
  }
  if (step.chapter !== 3 || step.neighbourPlan) return step;
  if (biology.length === 28) {
    const hint = [wild.boundary, wild.quiet, wild.current][biology[27]];
    return hint ? { ...step, choices: step.choices.map((c, i) => i === biology[27]
      ? { ...c, why: hint } : c) } : step;
  }
  if (biology.length === 35) {
    const text = [kind === 'icy' ? wild.flash : wild.shadow, wild.trail, wild.vibration][biology[32]];
    return text ? { ...step, text } : step;
  }
  if (biology.length === 36 && losesEyespots([...biology, 1])) {
    return { ...step, choices: step.choices.map((c, i) => i === 1
      ? { ...c, label: kind === 'icy' ? wild.deep : kind === 'giant' ? wild.mist : wild.retreat,
          why: wild.cost, note: c.note + ' ' + wild.reduction } : c) };
  }
  const index = biology.length;
  const variants = index === 31 ? a.branches.nerves : index === 51 ? a.branches.senses : undefined;
  if (!variants) return step;
  const prior = index === 51 && losesEyespots(biology) ? 2 : biology[livingLinks[index].from];
  const branch = variants[prior];
  if (!branch) return step;
  const response = index === 31 ? livingLinks[index].matches[prior]?.[0] : 0;
  return {
    ...step,
    text: branch.story,
    choices: step.choices.map((choice, i) => i === response
      ? { ...choice, label: branch.label, note: branch.outcome }
      : choice),
  };
}
