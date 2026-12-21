import { msg, type ChoiceText } from '../locales/index.ts';
import type { Step, Era, Choice, Scene } from '../game/types.ts';
const strategies = {
  expand: { vitality: 10, ecosystem: -8 },
  adapt: { mutability: 9, vitality: -5 },
  specialize: { vitality: 7, mutability: -6 },
  learn: { intellect: 8, vitality: -5 },
  coexist: { ecosystem: 10, vitality: -3 },
};

function strategy({ label, outcome: note, why }: ChoiceText, key: keyof typeof strategies | Choice['effect']): Choice {
  return { label, why, effect: typeof key === 'string' ? strategies[key] : key, note };
}

type StageSpec = {
  name: string;
  scene: Scene;
  prompts: [string, string, Choice[]][];
};

const biologyStages: StageSpec[] = [
  {
    name: msg.biology.stages.body,
    scene: 'ocean',
    prompts: [
      [
        msg.biology.adhesion.title,
        msg.biology.adhesion.story,
        [
          strategy(msg.biology.adhesion.choice1, 'expand'),
          strategy(msg.biology.adhesion.choice2, 'adapt'),
          strategy(msg.biology.adhesion.choice3, { vitality: 0 }),
        ],
      ],
      [
        msg.biology.roles.title,
        msg.biology.roles.story,
        [
          strategy(msg.biology.roles.choice1, 'expand'),
          strategy(msg.biology.roles.choice2, 'adapt'),
          strategy(msg.biology.roles.choice3, 'specialize'),
        ],
      ],
      [
        msg.biology.shell.title,
        msg.biology.shell.story,
        [
          strategy(msg.biology.shell.choice1, 'expand'),
          strategy(msg.biology.shell.choice2, 'specialize'),
          strategy(msg.biology.shell.choice3, { vitality: -9, ecosystem: 7 }),
        ],
      ],
      [
        msg.biology.symmetry.title,
        msg.biology.symmetry.story,
        [
          strategy(msg.biology.symmetry.choice1, 'adapt'),
          strategy(msg.biology.symmetry.choice2, 'specialize'),
          strategy(msg.biology.symmetry.choice3, 'adapt'),
        ],
      ],
      [
        msg.biology.metabolism.title,
        msg.biology.metabolism.story,
        [
          strategy(msg.biology.metabolism.choice1, 'specialize'),
          strategy(msg.biology.metabolism.choice2, 'adapt'),
          strategy(msg.biology.metabolism.choice3, 'expand'),
        ],
      ],
    ],
  },
  {
    name: msg.biology.stages.ecosystem,
    scene: 'ocean',
    prompts: [
      [
        msg.biology.food.title,
        msg.biology.food.story,
        [
          strategy(msg.biology.food.choice1, 'coexist'),
          strategy(msg.biology.food.choice2, 'expand'),
          strategy(msg.biology.food.choice3, 'specialize'),
        ],
      ],
      [
        msg.biology.neighbours.title,
        msg.biology.neighbours.story,
        [
          strategy(msg.biology.neighbours.choice1, 'coexist'),
          strategy(msg.biology.neighbours.choice2, 'adapt'),
          strategy(msg.biology.neighbours.choice3, 'expand'),
        ],
      ],
      [
        msg.biology.relations.title,
        msg.biology.relations.story,
        [
          strategy(msg.biology.relations.choice1, 'coexist'),
          strategy(msg.biology.relations.choice2, 'adapt'),
          strategy(msg.biology.relations.choice3, 'specialize'),
        ],
      ],
      [
        msg.biology.oxygen.title,
        msg.biology.oxygen.story,
        [
          strategy(msg.biology.oxygen.choice1, 'expand'),
          strategy(msg.biology.oxygen.choice2, 'specialize'),
          strategy(msg.biology.oxygen.choice3, 'adapt'),
        ],
      ],
      [
        msg.biology.balance.title,
        msg.biology.balance.story,
        [
          strategy(msg.biology.balance.choice1, 'coexist'),
          strategy(msg.biology.balance.choice2, 'adapt'),
          strategy(msg.biology.balance.choice3, 'expand'),
        ],
      ],
    ],
  },
  {
    name: msg.biology.stages.nerves,
    scene: 'clay',
    prompts: [
      [
        msg.biology.neurons.title,
        msg.biology.neurons.story,
        [
          strategy(msg.biology.neurons.choice1, 'adapt'),
          strategy(msg.biology.neurons.choice2, 'learn'),
          strategy(msg.biology.neurons.choice3, { vitality: 4, mutability: -5 }),
        ],
      ],
      [
        msg.biology.senses.title,
        msg.biology.senses.story,
        [
          strategy(msg.biology.senses.choice1, 'learn'),
          strategy(msg.biology.senses.choice2, 'adapt'),
          strategy(msg.biology.senses.choice3, 'specialize'),
        ],
      ],
      [
        msg.biology.brain.title,
        msg.biology.brain.story,
        [
          strategy(msg.biology.brain.choice1, 'learn'),
          strategy(msg.biology.brain.choice2, 'adapt'),
          strategy(msg.biology.brain.choice3, { vitality: 5, intellect: -3 }),
        ],
      ],
      [
        msg.biology.reflexes.title,
        msg.biology.reflexes.story,
        [
          strategy(msg.biology.reflexes.choice1, 'specialize'),
          strategy(msg.biology.reflexes.choice2, 'learn'),
          strategy(msg.biology.reflexes.choice3, 'adapt'),
        ],
      ],
      [
        msg.biology.nervousSystem.title,
        msg.biology.nervousSystem.story,
        [
          strategy(msg.biology.nervousSystem.choice1, 'adapt'),
          strategy(msg.biology.nervousSystem.choice2, 'learn'),
          strategy(msg.biology.nervousSystem.choice3, 'specialize'),
        ],
      ],
    ],
  },
  {
    name: msg.biology.stages.behaviour,
    scene: 'clay',
    prompts: [
      [
        msg.biology.pack.title,
        msg.biology.pack.story,
        [
          strategy(msg.biology.pack.choice1, 'expand'),
          strategy(msg.biology.pack.choice2, 'adapt'),
          strategy(msg.biology.pack.choice3, 'specialize'),
        ],
      ],
      [
        msg.biology.meetings.title,
        msg.biology.meetings.story,
        [
          strategy(msg.biology.meetings.choice1, 'adapt'),
          strategy(msg.biology.meetings.choice2, 'learn'),
          strategy(msg.biology.meetings.choice3, 'expand'),
        ],
      ],
      [
        msg.biology.offspring.title,
        msg.biology.offspring.story,
        [
          strategy(msg.biology.offspring.choice1, 'specialize'),
          strategy(msg.biology.offspring.choice2, 'learn'),
          strategy(msg.biology.offspring.choice3, 'expand'),
        ],
      ],
      [
        msg.biology.aid.title,
        msg.biology.aid.story,
        [
          strategy(msg.biology.aid.choice1, 'coexist'),
          strategy(msg.biology.aid.choice2, 'learn'),
          strategy(msg.biology.aid.choice3, 'expand'),
        ],
      ],
      [
        msg.biology.behaviour.title,
        msg.biology.behaviour.story,
        [
          strategy(msg.biology.behaviour.choice1, 'adapt'),
          strategy(msg.biology.behaviour.choice2, 'learn'),
          strategy(msg.biology.behaviour.choice3, 'expand'),
        ],
      ],
    ],
  },
  {
    name: msg.biology.stages.extinction,
    scene: 'space',
    prompts: [
      [
        msg.biology.warning.title,
        msg.biology.warning.story,
        [
          strategy(msg.biology.warning.choice1, 'adapt'),
          strategy(msg.biology.warning.choice2, 'specialize'),
          strategy(msg.biology.warning.choice3, { vitality: -32 }),
        ],
      ],
      [
        msg.biology.risk.title,
        msg.biology.risk.story,
        [
          strategy(msg.biology.risk.choice1, 'specialize'),
          strategy(msg.biology.risk.choice2, 'adapt'),
          strategy(msg.biology.risk.choice3, 'expand'),
        ],
      ],
      [
        msg.biology.shelter.title,
        msg.biology.shelter.story,
        [
          strategy(msg.biology.shelter.choice1, 'specialize'),
          strategy(msg.biology.shelter.choice2, 'specialize'),
          strategy(msg.biology.shelter.choice3, { vitality: -36 }),
        ],
      ],
      [
        msg.biology.hunger.title,
        msg.biology.hunger.story,
        [
          strategy(msg.biology.hunger.choice1, 'adapt'),
          strategy(msg.biology.hunger.choice2, 'coexist'),
          strategy(msg.biology.hunger.choice3, 'expand'),
        ],
      ],
      [
        msg.biology.survivors.title,
        msg.biology.survivors.story,
        [
          strategy(msg.biology.survivors.choice1, 'adapt'),
          strategy(msg.biology.survivors.choice2, 'coexist'),
          strategy(msg.biology.survivors.choice3, 'expand'),
        ],
      ],
    ],
  },
  {
    name: msg.biology.stages.radiation,
    scene: 'ocean',
    prompts: [
      [
        msg.biology.niches.title,
        msg.biology.niches.story,
        [
          strategy(msg.biology.niches.choice1, 'adapt'),
          strategy(msg.biology.niches.choice2, 'coexist'),
          strategy(msg.biology.niches.choice3, 'expand'),
        ],
      ],
      [
        msg.biology.forms.title,
        msg.biology.forms.story,
        [
          strategy(msg.biology.forms.choice1, 'adapt'),
          strategy(msg.biology.forms.choice2, 'learn'),
          strategy(msg.biology.forms.choice3, 'expand'),
        ],
      ],
      [
        msg.biology.competition.title,
        msg.biology.competition.story,
        [
          strategy(msg.biology.competition.choice1, 'coexist'),
          strategy(msg.biology.competition.choice2, 'adapt'),
          strategy(msg.biology.competition.choice3, 'expand'),
        ],
      ],
      [
        msg.biology.dominance.title,
        msg.biology.dominance.story,
        [
          strategy(msg.biology.dominance.choice1, 'coexist'),
          strategy(msg.biology.dominance.choice2, 'adapt'),
          strategy(msg.biology.dominance.choice3, 'expand'),
        ],
      ],
      [
        msg.biology.diversity.title,
        msg.biology.diversity.story,
        [
          strategy(msg.biology.diversity.choice1, 'coexist'),
          strategy(msg.biology.diversity.choice2, 'adapt'),
          strategy(msg.biology.diversity.choice3, 'expand'),
        ],
      ],
    ],
  },
  {
    name: msg.biology.stages.dominance,
    scene: 'clay',
    prompts: [
      [
        msg.biology.decline.title,
        msg.biology.decline.story,
        [
          strategy(msg.biology.decline.choice1, 'expand'),
          strategy(msg.biology.decline.choice2, 'learn'),
          strategy(msg.biology.decline.choice3, 'expand'),
        ],
      ],
      [
        msg.biology.conflict.title,
        msg.biology.conflict.story,
        [
          strategy(msg.biology.conflict.choice1, 'coexist'),
          strategy(msg.biology.conflict.choice2, 'adapt'),
          strategy(msg.biology.conflict.choice3, 'expand'),
        ],
      ],
      [
        msg.biology.newBalance.title,
        msg.biology.newBalance.story,
        [
          strategy(msg.biology.newBalance.choice1, 'coexist'),
          strategy(msg.biology.newBalance.choice2, 'learn'),
          strategy(msg.biology.newBalance.choice3, 'expand'),
        ],
      ],
      [
        msg.biology.resilience.title,
        msg.biology.resilience.story,
        [
          strategy(msg.biology.resilience.choice1, 'coexist'),
          strategy(msg.biology.resilience.choice2, 'adapt'),
          strategy(msg.biology.resilience.choice3, 'specialize'),
        ],
      ],
      [
        msg.biology.successor.title,
        msg.biology.successor.story,
        [
          strategy(msg.biology.successor.choice1, 'coexist'),
          strategy(msg.biology.successor.choice2, 'learn'),
          strategy(msg.biology.successor.choice3, 'expand'),
        ],
      ],
    ],
  },
  {
    name: msg.biology.stages.adaptation,
    scene: 'space',
    prompts: [
      [
        msg.biology.climate.title,
        msg.biology.climate.story,
        [
          strategy(msg.biology.climate.choice1, 'adapt'),
          strategy(msg.biology.climate.choice2, { mutability: 7, ecosystem: -6 }),
          strategy(msg.biology.climate.choice3, 'specialize'),
        ],
      ],
      [
        msg.biology.famine.title,
        msg.biology.famine.story,
        [
          strategy(msg.biology.famine.choice1, 'adapt'),
          strategy(msg.biology.famine.choice2, 'learn'),
          strategy(msg.biology.famine.choice3, 'expand'),
        ],
      ],
      [
        msg.biology.predators.title,
        msg.biology.predators.story,
        [
          strategy(msg.biology.predators.choice1, 'specialize'),
          strategy(msg.biology.predators.choice2, 'learn'),
          strategy(msg.biology.predators.choice3, 'adapt'),
        ],
      ],
      [
        msg.biology.disease.title,
        msg.biology.disease.story,
        [
          strategy(msg.biology.disease.choice1, { vitality: 8, ecosystem: -5 }),
          strategy(msg.biology.disease.choice2, 'learn'),
          strategy(msg.biology.disease.choice3, { vitality: -35 }),
        ],
      ],
      [
        msg.biology.adaptation.title,
        msg.biology.adaptation.story,
        [
          strategy(msg.biology.adaptation.choice1, 'adapt'),
          strategy(msg.biology.adaptation.choice2, 'coexist'),
          strategy(msg.biology.adaptation.choice3, 'specialize'),
        ],
      ],
    ],
  },
  {
    name: msg.biology.stages.coexistence,
    scene: 'ocean',
    prompts: [
      [
        msg.biology.resources.title,
        msg.biology.resources.story,
        [
          strategy(msg.biology.resources.choice1, 'coexist'),
          strategy(msg.biology.resources.choice2, 'adapt'),
          strategy(msg.biology.resources.choice3, 'expand'),
        ],
      ],
      [
        msg.biology.symbiosis.title,
        msg.biology.symbiosis.story,
        [
          strategy(msg.biology.symbiosis.choice1, 'coexist'),
          strategy(msg.biology.symbiosis.choice2, 'learn'),
          strategy(msg.biology.symbiosis.choice3, 'expand'),
        ],
      ],
      [
        msg.biology.nicheSharing.title,
        msg.biology.nicheSharing.story,
        [
          strategy(msg.biology.nicheSharing.choice1, 'coexist'),
          strategy(msg.biology.nicheSharing.choice2, 'adapt'),
          strategy(msg.biology.nicheSharing.choice3, 'expand'),
        ],
      ],
      [
        msg.biology.migrants.title,
        msg.biology.migrants.story,
        [
          strategy(msg.biology.migrants.choice1, 'coexist'),
          strategy(msg.biology.migrants.choice2, 'learn'),
          strategy(msg.biology.migrants.choice3, 'expand'),
        ],
      ],
      [
        msg.biology.web.title,
        msg.biology.web.story,
        [
          strategy(msg.biology.web.choice1, 'coexist'),
          strategy(msg.biology.web.choice2, 'adapt'),
          strategy(msg.biology.web.choice3, 'specialize'),
        ],
      ],
    ],
  },
  {
    name: msg.biology.stages.teaching,
    scene: 'lineage',
    prompts: [
      [
        msg.biology.learningCost.title,
        msg.biology.learningCost.story,
        [
          strategy(msg.biology.learningCost.choice1, 'learn'),
          strategy(msg.biology.learningCost.choice2, 'learn'),
          strategy(msg.biology.learningCost.choice3, 'specialize'),
        ],
      ],
      [
        msg.biology.planning.title,
        msg.biology.planning.story,
        [
          strategy(msg.biology.planning.choice1, 'learn'),
          strategy(msg.biology.planning.choice2, 'learn'),
          strategy(msg.biology.planning.choice3, 'specialize'),
        ],
      ],
      [
        msg.biology.observation.title,
        msg.biology.observation.story,
        [
          strategy(msg.biology.observation.choice1, 'learn'),
          strategy(msg.biology.observation.choice2, 'learn'),
          strategy(msg.biology.observation.choice3, 'specialize'),
        ],
      ],
      [
        msg.biology.alarm.title,
        msg.biology.alarm.story,
        [
          strategy(msg.biology.alarm.choice1, 'learn'),
          strategy(msg.biology.alarm.choice2, 'learn'),
          strategy(msg.biology.alarm.choice3, 'specialize'),
        ],
      ],
      [
        msg.biology.teaching.title,
        msg.biology.teaching.story,
        [
          strategy(msg.biology.teaching.choice1, 'learn'),
          strategy(msg.biology.teaching.choice2, 'learn'),
          strategy(msg.biology.teaching.choice3, 'specialize'),
        ],
      ],
    ],
  },
];

const makeEvent = (era: Era, title: string, text: string, scene: Scene, choices: Choice[]): Step => ({
  era,
  title,
  text,
  scene,
  choices,
});
export const episode2Steps: Step[] = [];
// Environmental questions within a species stage return to the planetary view.
const environmentQuestions = new Set(['2.5', '6.1', '6.5', '7.4', '8.1', '9.5']);
biologyStages.forEach((stage, stageIndex) => {
  stage.prompts.forEach(([title, text, choices], promptIndex) => {
    episode2Steps.push({
      stage: stageIndex + 1,
      phase: promptIndex,
      hazard: stageIndex !== 7 ? undefined : promptIndex === 0 ? 'freeze' : promptIndex === 3 ? 'epidemic' : undefined,
      view:
        stageIndex === 0 && promptIndex < 3
          ? 'cell'
          : environmentQuestions.has(`${stageIndex + 1}.${promptIndex + 1}`)
            ? 'planet'
            : 'creature',
      title,
      text,
      scene: stage.scene,
      choices,
    });
  });
  if (stageIndex === 1)
    episode2Steps.push(
      makeEvent(
        'comet',
        msg.biology.comet.title,
        msg.biology.comet.story,
        'space',
        [
          strategy(msg.biology.comet.choice1, { vitality: 5, mutability: 4 }),
          strategy(msg.biology.comet.choice2, { ecosystem: 8, vitality: -5 }),
          strategy(msg.biology.comet.choice3, { vitality: -65 }),
        ],
      ),
    );
  if (stageIndex === 2)
    episode2Steps.push(
      makeEvent(
        'radiation',
        msg.biology.radiation.title,
        msg.biology.radiation.story,
        'space',
        [
          strategy(msg.biology.radiation.choice1, { vitality: 8, mutability: 3 }),
          strategy(msg.biology.radiation.choice2, { mutability: 10, vitality: -4 }),
          strategy(msg.biology.radiation.choice3, { vitality: -35 }),
        ],
      ),
    );
  if (stageIndex === 6)
    episode2Steps.push(
      makeEvent(
        'eruption',
        msg.biology.eruption.title,
        msg.biology.eruption.story,
        'magma',
        [
          strategy(msg.biology.eruption.choice1, { vitality: 8, ecosystem: 5 }),
          strategy(msg.biology.eruption.choice2, { vitality: 6, mutability: 7 }),
          strategy(msg.biology.eruption.choice3, { vitality: -40 }),
        ],
      ),
    );
});

type HabitatPrompt = { title: string; story: string; choice1: ChoiceText; choice2: ChoiceText; choice3: ChoiceText };
function habitatRoute(overrides: Record<number, HabitatPrompt>) {
  return episode2Steps.map((step, i) => {
    const change = overrides[i];
    if (!change) return step;
    const copies = [change.choice1, change.choice2, change.choice3];
    return {
      ...step,
      title: change.title,
      text: change.story,
      choices: step.choices.map((choice, j) => ({
        ...choice, label: copies[j].label, note: copies[j].outcome, why: copies[j].why,
      })),
    };
  });
}
export const cloudBiology = habitatRoute({
  5: msg.biology.air.food,
  8: msg.biology.air.altitude,
  12: msg.biology.air.senses,
  16: msg.biology.air.flares,
  24: msg.biology.air.vortices,
  27: msg.biology.air.migration,
  37: msg.biology.air.storm,
  45: msg.biology.air.niches,
});
export const iceBiology = habitatRoute({
  5: msg.biology.ice.darkness,
  8: msg.biology.ice.currents,
  12: msg.biology.ice.senses,
  16: msg.biology.ice.flares,
  24: msg.biology.ice.faults,
  27: msg.biology.ice.migration,
  37: msg.biology.ice.eruption,
});
export const biologyRoutes = { rocky: episode2Steps, icy: iceBiology, giant: cloudBiology };
