import { msg } from '../locales/index.ts';
import type { Choice, Step } from '../game/types.ts';

type Encounter = Pick<Step, 'title' | 'text' | 'discovers'> & {
  choices: Omit<Choice, 'effect'>[];
};

// Keep the original anatomy slots, population effects and turn durations.
const encounters: Partial<Record<number, Encounter>> = {
  14: {
    title: msg.encounters.signals.title,
    discovers: 'singers',
    text: msg.encounters.signals.story,
    choices: [
      { label: msg.encounters.signals.choice1.label, affinity: { singers: 2 },
        note: msg.encounters.signals.choice1.outcome },
      { label: msg.encounters.signals.choice2.label, affinity: { singers: 5 },
        note: msg.encounters.signals.choice2.outcome },
      { label: msg.encounters.signals.choice3.label,
        note: msg.encounters.signals.choice3.outcome },
    ],
  },
  29: {
    title: msg.encounters.huntingGrounds.title,
    discovers: 'weavers',
    text: msg.encounters.huntingGrounds.story,
    choices: [
      { label: msg.encounters.huntingGrounds.choice1.label, affinity: { weavers: 5 },
        note: msg.encounters.huntingGrounds.choice1.outcome },
      { label: msg.encounters.huntingGrounds.choice2.label,
        note: msg.encounters.huntingGrounds.choice2.outcome },
      { label: msg.encounters.huntingGrounds.choice3.label, affinity: { weavers: -8 },
        note: msg.encounters.huntingGrounds.choice3.outcome },
    ],
  },
  17: {
    title: msg.encounters.extinction.title,
    text: msg.encounters.extinction.story,
    choices: [
      { label: msg.encounters.extinction.choice1.label, affinity: { singers: 4, weavers: 4 },
        note: msg.encounters.extinction.choice1.outcome },
      { label: msg.encounters.extinction.choice2.label,
        note: msg.encounters.extinction.choice2.outcome },
      { label: msg.encounters.extinction.choice3.label, affinity: { singers: -8, weavers: -8 },
        note: msg.encounters.extinction.choice3.outcome },
    ],
  },
  20: {
    title: msg.encounters.threat.title,
    text: msg.encounters.threat.story,
    choices: [
      { label: msg.encounters.threat.choice1.label, affinity: { singers: 1 },
        note: msg.encounters.threat.choice1.outcome },
      { label: msg.encounters.threat.choice2.label, affinity: { singers: 6 },
        note: msg.encounters.threat.choice2.outcome },
      { label: msg.encounters.threat.choice3.label, affinity: { singers: -10 },
        note: msg.encounters.threat.choice3.outcome },
    ],
  },
  44: {
    title: msg.encounters.symbiosis.title,
    text: msg.encounters.symbiosis.story,
    choices: [
      { label: msg.encounters.symbiosis.choice1.label, affinity: { weavers: 3 },
        note: msg.encounters.symbiosis.choice1.outcome },
      { label: msg.encounters.symbiosis.choice2.label, affinity: { weavers: 6 },
        note: msg.encounters.symbiosis.choice2.outcome },
      { label: msg.encounters.symbiosis.choice3.label, affinity: { weavers: -3 },
        note: msg.encounters.symbiosis.choice3.outcome },
    ],
  },
};

export function encounterStep(slot: number, step: Step): Step {
  const encounter = encounters[slot];
  if (!encounter) return step;
  return {
    ...step, ...encounter,
    choices: encounter.choices.map((choice, i) => ({ ...choice, effect: step.choices[i].effect })),
  };
}
