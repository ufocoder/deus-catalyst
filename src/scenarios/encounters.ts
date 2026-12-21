import { msg } from '../locales/index.ts';
import type { Choice, Step, NeighbourPlan } from '../game/types.ts';

type Encounter = Pick<Step, 'title' | 'text' | 'discovers'> & {
  choices: Omit<Choice, 'effect'>[];
};

// Keep the original anatomy slots, population effects and turn durations.
const encounters: Partial<Record<number, Encounter>> = {
  14: encounter(msg.encounters.signals, [{ singers: 2 }, { singers: 5 }, undefined], 'singers'),
  29: encounter(msg.encounters.huntingGrounds, [{ weavers: 5 }, undefined, { weavers: -8 }], 'weavers'),
  17: encounter(msg.encounters.extinction, [{ singers: 4, weavers: 4 }, undefined, { singers: -8, weavers: -8 }]),
  20: encounter(msg.encounters.threat, [{ singers: 1 }, { singers: 6 }, { singers: -10 }]),
  44: encounter(msg.encounters.symbiosis, [{ weavers: 3 }, { weavers: 6 }, { weavers: -3 }]),
};

type Copy = typeof msg.encounters.signals;
function encounter(copy: Copy, changes: Choice['affinity'][], discovers?: Step['discovers']): Encounter {
  return {
    title: copy.title, text: copy.story, discovers,
    choices: [copy.choice1, copy.choice2, copy.choice3].map(({ label, outcome, why }, i) =>
      ({ label, why, note: outcome, affinity: changes[i] })),
  };
}

function encounterFor(slot: number, plan: NeighbourPlan) {
  if (plan === 'single') {
    if (slot === 29) return encounter(msg.encounters.scarce, [{ singers: 3 }, undefined, { singers: -5 }]);
    if (slot === 17) return encounter(msg.encounters.sharedRefuge, [{ singers: 4 }, undefined, { singers: -8 }]);
    if (slot === 44) return encounter(msg.encounters.lookouts, [{ singers: 3 }, { singers: 6 }, { singers: -3 }]);
    if (slot === 47) return encounter(msg.encounters.singleWeb, [{ singers: 3 }, undefined, { singers: -2 }]);
  } else if (plan !== 'pair') {
    if (slot === 48) return encounter(msg.guides[plan].meeting, [{ guides: 5 }, { guides: 2 }, { guides: -10 }], 'guides');
    if (slot === 51) return encounter(msg.guides[plan].warning, [{ guides: 4 }, { guides: 6 }, { guides: -8 }]);
  }
  return encounters[slot];
}

export function encounterStep(slot: number, step: Step, plan: NeighbourPlan): Step {
  const encounter = encounterFor(slot, plan);
  if (!encounter) return step;
  return {
    ...step, ...encounter, neighbourPlan: plan,
    choices: encounter.choices.map((choice, i) => ({ ...choice, effect: step.choices[i].effect })),
  };
}
