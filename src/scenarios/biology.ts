import { msg, type ChoiceText } from '../locales/index.ts';
import type { Step, Era, Choice, Scene } from '../game/types.ts';
const strategies = {
  expand: { vitality: 10, ecosystem: -8 },
  adapt: { mutability: 9, vitality: -5 },
  specialize: { vitality: 7, mutability: -6 },
  learn: { intellect: 8, vitality: -5 },
  coexist: { ecosystem: 10, vitality: -3 },
};

function strategy({ label, outcome: note }: ChoiceText, key: keyof typeof strategies): Choice {
  return { label, effect: strategies[key], note };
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
          {
            label: msg.biology.adhesion.choice3.label,
            effect: { vitality: 0 },
            note: msg.biology.adhesion.choice3.outcome,
          },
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
          {
            label: msg.biology.shell.choice3.label,
            effect: { vitality: -9 },
            note: msg.biology.shell.choice3.outcome,
          },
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
          {
            label: msg.biology.neurons.choice3.label,
            effect: { vitality: -8 },
            note: msg.biology.neurons.choice3.outcome,
          },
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
          {
            label: msg.biology.brain.choice3.label,
            effect: { vitality: -9 },
            note: msg.biology.brain.choice3.outcome,
          },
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
          {
            label: msg.biology.warning.choice3.label,
            effect: { vitality: -32 },
            note: msg.biology.warning.choice3.outcome,
          },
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
          {
            label: msg.biology.shelter.choice3.label,
            effect: { vitality: -36 },
            note: msg.biology.shelter.choice3.outcome,
          },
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
          strategy(msg.biology.climate.choice2, 'adapt'),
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
          strategy(msg.biology.disease.choice1, 'coexist'),
          strategy(msg.biology.disease.choice2, 'learn'),
          {
            label: msg.biology.disease.choice3.label,
            effect: { vitality: -35 },
            note: msg.biology.disease.choice3.outcome,
          },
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
          {
            label: msg.biology.comet.choice1.label,
            effect: { vitality: 5, mutability: 4 },
            note: msg.biology.comet.choice1.outcome,
          },
          {
            label: msg.biology.comet.choice2.label,
            effect: { ecosystem: 8, vitality: -5 },
            note: msg.biology.comet.choice2.outcome,
          },
          {
            label: msg.biology.comet.choice3.label,
            effect: { vitality: -65 },
            note: msg.biology.comet.choice3.outcome,
          },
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
          {
            label: msg.biology.radiation.choice1.label,
            effect: { vitality: 8, mutability: 3 },
            note: msg.biology.radiation.choice1.outcome,
          },
          {
            label: msg.biology.radiation.choice2.label,
            effect: { mutability: 10, vitality: -4 },
            note: msg.biology.radiation.choice2.outcome,
          },
          {
            label: msg.biology.radiation.choice3.label,
            effect: { vitality: -35 },
            note: msg.biology.radiation.choice3.outcome,
          },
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
          {
            label: msg.biology.eruption.choice1.label,
            effect: { vitality: 8, ecosystem: 5 },
            note: msg.biology.eruption.choice1.outcome,
          },
          {
            label: msg.biology.eruption.choice2.label,
            effect: { vitality: 6, mutability: 7 },
            note: msg.biology.eruption.choice2.outcome,
          },
          {
            label: msg.biology.eruption.choice3.label,
            effect: { vitality: -40 },
            note: msg.biology.eruption.choice3.outcome,
          },
        ],
      ),
    );
});

type HabitatPrompt = [title: string, text: string, labels: [string, string, string], notes: [string, string, string]];
function habitatRoute(overrides: Record<number, HabitatPrompt>) {
  return episode2Steps.map((step, i) => {
    const change = overrides[i];
    if (!change) return step;
    const [title, text, labels, notes] = change;
    return {
      ...step,
      title,
      text,
      choices: step.choices.map((c, j) => ({
        ...c,
        label: labels[j],
        note: notes[j],
      })),
    };
  });
}
export const cloudBiology = habitatRoute({
  5: [
    msg.biology.air.food.title,
    msg.biology.air.food.story,
    [msg.biology.air.food.choice1.label, msg.biology.air.food.choice2.label, msg.biology.air.food.choice3.label],
    [msg.biology.air.food.choice1.outcome, msg.biology.air.food.choice2.outcome, msg.biology.air.food.choice3.outcome],
  ],
  8: [
    msg.biology.air.altitude.title,
    msg.biology.air.altitude.story,
    [msg.biology.air.altitude.choice1.label, msg.biology.air.altitude.choice2.label, msg.biology.air.altitude.choice3.label],
    [msg.biology.air.altitude.choice1.outcome, msg.biology.air.altitude.choice2.outcome, msg.biology.air.altitude.choice3.outcome],
  ],
  12: [
    msg.biology.air.senses.title,
    msg.biology.air.senses.story,
    [msg.biology.air.senses.choice1.label, msg.biology.air.senses.choice2.label, msg.biology.air.senses.choice3.label],
    [msg.biology.air.senses.choice1.outcome, msg.biology.air.senses.choice2.outcome, msg.biology.air.senses.choice3.outcome],
  ],
  16: [
    msg.biology.air.flares.title,
    msg.biology.air.flares.story,
    [msg.biology.air.flares.choice1.label, msg.biology.air.flares.choice2.label, msg.biology.air.flares.choice3.label],
    [
      msg.biology.air.flares.choice1.outcome,
      msg.biology.air.flares.choice2.outcome,
      msg.biology.air.flares.choice3.outcome,
    ],
  ],
  24: [
    msg.biology.air.vortices.title,
    msg.biology.air.vortices.story,
    [msg.biology.air.vortices.choice1.label, msg.biology.air.vortices.choice2.label, msg.biology.air.vortices.choice3.label],
    [msg.biology.air.vortices.choice1.outcome, msg.biology.air.vortices.choice2.outcome, msg.biology.air.vortices.choice3.outcome],
  ],
  27: [
    msg.biology.air.migration.title,
    msg.biology.air.migration.story,
    [msg.biology.air.migration.choice1.label, msg.biology.air.migration.choice2.label, msg.biology.air.migration.choice3.label],
    [msg.biology.air.migration.choice1.outcome, msg.biology.air.migration.choice2.outcome, msg.biology.air.migration.choice3.outcome],
  ],
  37: [
    msg.biology.air.storm.title,
    msg.biology.air.storm.story,
    [msg.biology.air.storm.choice1.label, msg.biology.air.storm.choice2.label, msg.biology.air.storm.choice3.label],
    [
      msg.biology.air.storm.choice1.outcome,
      msg.biology.air.storm.choice2.outcome,
      msg.biology.air.storm.choice3.outcome,
    ],
  ],
  45: [
    msg.biology.air.niches.title,
    msg.biology.air.niches.story,
    [msg.biology.air.niches.choice1.label, msg.biology.air.niches.choice2.label, msg.biology.air.niches.choice3.label],
    [msg.biology.air.niches.choice1.outcome, msg.biology.air.niches.choice2.outcome, msg.biology.air.niches.choice3.outcome],
  ],
});
export const iceBiology = habitatRoute({
  5: [
    msg.biology.ice.darkness.title,
    msg.biology.ice.darkness.story,
    [msg.biology.ice.darkness.choice1.label, msg.biology.ice.darkness.choice2.label, msg.biology.ice.darkness.choice3.label],
    [msg.biology.ice.darkness.choice1.outcome, msg.biology.ice.darkness.choice2.outcome, msg.biology.ice.darkness.choice3.outcome],
  ],
  8: [
    msg.biology.ice.currents.title,
    msg.biology.ice.currents.story,
    [msg.biology.ice.currents.choice1.label, msg.biology.ice.currents.choice2.label, msg.biology.ice.currents.choice3.label],
    [msg.biology.ice.currents.choice1.outcome, msg.biology.ice.currents.choice2.outcome, msg.biology.ice.currents.choice3.outcome],
  ],
  12: [
    msg.biology.ice.senses.title,
    msg.biology.ice.senses.story,
    [msg.biology.ice.senses.choice1.label, msg.biology.ice.senses.choice2.label, msg.biology.ice.senses.choice3.label],
    [msg.biology.ice.senses.choice1.outcome, msg.biology.ice.senses.choice2.outcome, msg.biology.ice.senses.choice3.outcome],
  ],
  16: [
    msg.biology.ice.flares.title,
    msg.biology.ice.flares.story,
    [msg.biology.ice.flares.choice1.label, msg.biology.ice.flares.choice2.label, msg.biology.ice.flares.choice3.label],
    [
      msg.biology.ice.flares.choice1.outcome,
      msg.biology.ice.flares.choice2.outcome,
      msg.biology.ice.flares.choice3.outcome,
    ],
  ],
  24: [
    msg.biology.ice.faults.title,
    msg.biology.ice.faults.story,
    [msg.biology.ice.faults.choice1.label, msg.biology.ice.faults.choice2.label, msg.biology.ice.faults.choice3.label],
    [msg.biology.ice.faults.choice1.outcome, msg.biology.ice.faults.choice2.outcome, msg.biology.ice.faults.choice3.outcome],
  ],
  27: [
    msg.biology.ice.migration.title,
    msg.biology.ice.migration.story,
    [msg.biology.ice.migration.choice1.label, msg.biology.ice.migration.choice2.label, msg.biology.ice.migration.choice3.label],
    [msg.biology.ice.migration.choice1.outcome, msg.biology.ice.migration.choice2.outcome, msg.biology.ice.migration.choice3.outcome],
  ],
  37: [
    msg.biology.ice.eruption.title,
    msg.biology.ice.eruption.story,
    [msg.biology.ice.eruption.choice1.label, msg.biology.ice.eruption.choice2.label, msg.biology.ice.eruption.choice3.label],
    [msg.biology.ice.eruption.choice1.outcome, msg.biology.ice.eruption.choice2.outcome, msg.biology.ice.eruption.choice3.outcome],
  ],
});
export const biologyRoutes = { rocky: episode2Steps, icy: iceBiology, giant: cloudBiology };
