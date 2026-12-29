import { total, type CensusPoint } from './ecosystem.ts';
import { msg } from '../locales/index.ts';
import { creatureForm, creatureHabitat, speciesName } from '../morphology.ts';
import { anatomyPath, bodyTurn, colonyTurn, survivorChoices } from '../scenarios/evolution.ts';
import { movementStep } from '../scenarios/movement.ts';
import { steps } from '../scenarios/chemistry.ts';
import { losesEyespots } from './creatureLife.ts';
import { systemAt, type World } from '../world.ts';
import { biologyStatsAt } from './indicators.ts';
import type { Progress } from './progress.ts';
import type { Step } from './types.ts';

// Reconstruct each portrait from the traits known at that age. A replacement
// lineage starts a separate branch, leaving all earlier portraits intact.
export function evolutionHistory(home: World, route: Step[], choices: number[], records: Progress['lineage'], compact = false, detailed = false) {
  const split = route[0]?.chapter === 2;
  const firstBody = split ? bodyTurn : 3;
  const survivor = records.find(r => r.successor)?.successor;
  const traitsAt = (end: number, original = false) => {
    const prefix = choices.slice(0, end);
    return split ? anatomyPath(survivorChoices(prefix, original ? undefined : survivor?.path)) : prefix;
  };
  return records.flatMap((record, i) => {
    const step = movementStep(route[i], home, traitsAt(i));
    const milestone = split ? step.period !== route[i - 1]?.period : step.phase === 0;
    const movement = step.stage === 6 && step.phase === 1;
    const changed = i > firstBody && creatureForm(home, traitsAt(i)) !== creatureForm(home, traitsAt(i+1));
    const reduction = split && i === 36 && losesEyespots(choices);
    const intermediate = split && !compact && [32, 35, 36, 37, 38, 39].includes(i);
    const major = reduction || intermediate || changed || !i || i === firstBody || (split && i === colonyTurn) || movement ||
      record.successor || i === records.length - 1;
    const showTurn = detailed && !compact && split && i > firstBody;
    if (!showTurn && !major && (compact || step.era || !milestone)) return [];
    function frame(original: boolean) {
      const biology = traitsAt(i + 1, original);
      const cell = i < firstBody;
      const form = cell ? (split && i < colonyTurn ? msg.lineageView.cell : msg.lineageView.colony)
        : speciesName(creatureForm(home, biology));
      const medium = cell ? '' : msg.lineageView[creatureHabitat(home, biology, step.stage)];
      const replaced = !original && record.successor;
      return {
        turn: i + 1, lost: !!record.successor && original, heir: !!replaced,
        age: record.age, intellect: record.intellect, form, medium, biology, cell,
        learning: biologyStatsAt(route, i).some(stat => stat.id === 'intellect'),
        stage: cell || (split && i === firstBody) ? 1 : Math.max(2, step.stage ?? 2), phase: step.phase ?? 0,
        cellTurn: cell && split ? i + 1 : undefined,
        event: replaced ? msg.succession.title : reduction ? msg.creatureLife.loss : step.title,
        choice: replaced ? msg.species[replaced.id] : record.choice,
      };
    }
    return record.successor ? [frame(true), frame(false)] : [frame(false)];
  });
}

export type Portrait = ReturnType<typeof evolutionHistory>[number] & { growth?: number; adaptation?: number };

// Visual subframes share the same age and choices. Never append them to the save or census.
export function growthPortraits(frame: Portrait): Portrait[] {
  if (frame.turn !== bodyTurn + 1 || frame.cell || frame.biology.length !== 4) return [frame];
  const stages = msg.lineageView.growth.map((form, i) => ({
    ...frame, form, growth: i + 1, medium: '', learning: false,
  }));
  return [...stages, frame];
}


export function trailPortraits(frame: Portrait): Portrait[] {
  const b = frame.biology;
  if (frame.stage !== 6 || b[28] == null || b[29] != null) return growthPortraits(frame);
  return [
    ...msg.lineageView.adaptation.map((form, i) => ({ ...frame, form, adaptation: [.31, .49][i] })),
    frame,
  ];
}

// A change of form starts a different population series, never a false crash.
export function demographicEvents(points: CensusPoint[]) {
  let peak = 0, recovering = false;
  return points.map((point, i) => {
    const n = total(point);
    if (point.lost) return 'lost';
    if (point.id !== points[i - 1]?.id || points[i - 1]?.lost) {
      peak = n;
      recovering = false;
      return 'origin';
    }
    if (!recovering && n <= peak * .75) {
      recovering = true;
      return 'crisis';
    }
    if (recovering && n >= peak * .95) {
      recovering = false;
      peak = n;
      return 'recovery';
    }
    peak = Math.max(peak, n);
  });
}

// Compare sibling outcomes at the actual specialization decision. No simulated
// branches are written to the census, journal or successor's ancestry.
export function possibleBranches(home: World, route: Step[], choices: number[],
  records: Progress['lineage'], chemistry: readonly number[], parent: Portrait): Portrait[] {
  const turn = 38;
  if (route[turn]?.chapter !== 3 || parent.turn !== turn || !records[turn] || choices[turn] < 0) return [];
  const before = choices.slice(0, turn);
  const step = movementStep(route[turn], home, anatomyPath(before),
    systemAt(home, steps.length + turn, records[turn - 1].age), chemistry);
  return step.choices.flatMap((choice, i) => {
    if (i === choices[turn]) return [];
    const biology = anatomyPath([...before, i]);
    return [{ ...parent, biology, turn: turn + 1, age: records[turn].age,
      phase: step.phase ?? 1, stage: step.stage ?? 6, form: speciesName(creatureForm(home, biology)),
      event: msg.creatureLife.alternatives, choice: choice.label, adaptation: 1,
      medium: msg.lineageView[creatureHabitat(home, biology, step.stage)] }];
  });
}
