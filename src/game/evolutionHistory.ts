import { msg } from '../locales/index.ts';
import { creatureForm, creatureHabitat, speciesName } from '../morphology.ts';
import { anatomyPath, bodyTurn, colonyTurn, survivorChoices } from '../scenarios/evolution.ts';
import { movementStep } from '../scenarios/movement.ts';
import type { World } from '../world.ts';
import { biologyStatsAt } from './indicators.ts';
import type { Progress } from './progress.ts';
import type { Step } from './types.ts';

// Reconstruct each portrait from the traits known at that age. A replacement
// lineage starts a separate branch, leaving all earlier portraits intact.
export function evolutionHistory(home: World, route: Step[], choices: number[], records: Progress['lineage'], compact = false) {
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
    const major = !i || i === firstBody || (split && i === colonyTurn) || movement ||
      record.successor || i === records.length - 1;
    if (!major && (compact || step.era || !milestone)) return [];
    function frame(original: boolean) {
      const biology = traitsAt(i + 1, original);
      const cell = i < firstBody;
      const form = cell ? (split && i < colonyTurn ? msg.lineageView.cell : msg.lineageView.colony)
        : speciesName(creatureForm(home, biology));
      const medium = cell ? '' : msg.lineageView[creatureHabitat(home, biology, step.stage)];
      const replaced = !original && record.successor;
      return {
        age: record.age, intellect: record.intellect, form, medium, biology, cell,
        learning: biologyStatsAt(route, i).some(stat => stat.id === 'intellect'),
        stage: cell ? 1 : Math.max(2, step.stage ?? 2), phase: step.phase ?? 0,
        cellTurn: cell && split ? i + 1 : undefined,
        event: replaced ? msg.succession.title : step.title,
        choice: replaced ? msg.species[replaced.id] : record.choice,
      };
    }
    return record.successor ? [frame(true), frame(false)] : [frame(false)];
  });
}
