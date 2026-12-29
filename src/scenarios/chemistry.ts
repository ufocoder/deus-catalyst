import { msg, type ChoiceText } from '../locales/index.ts';
import type { Choice, Step } from '../game/types.ts';

function choice({ label, outcome, why }: ChoiceText, effect: Choice['effect']): Choice {
  return { label, why, effect, note: outcome };
}

export const steps: Step[] = [
  {
    title: msg.chemistry.planetBirth.title,
    text: msg.chemistry.planetBirth.story,
    scene: 'magma',
    choices: [
      choice(msg.chemistry.planetBirth.choice1, { energy: -8, stability: 12 }),
      choice(msg.chemistry.planetBirth.choice2, { energy: -16, stability: 18, concentration: -5 }),
      choice(msg.chemistry.planetBirth.choice3, { energy: 16, complexity: 5, stability: -14 }),
    ],
  },
  {
    title: msg.chemistry.steam.title,
    text: msg.chemistry.steam.story,
    scene: 'magma',
    choices: [
      choice(msg.chemistry.steam.choice1, { concentration: 12, stability: 5 }),
      choice(msg.chemistry.steam.choice2, { energy: 8, complexity: -5, stability: -12 }),
      choice(msg.chemistry.steam.choice3, { energy: -12, concentration: -12, stability: -8 }),
    ],
  },
  {
    title: msg.chemistry.oceans.title,
    text: msg.chemistry.oceans.story,
    scene: 'magma',
    choices: [
      choice(msg.chemistry.oceans.choice1, { concentration: 8, stability: -3 }),
      choice(msg.chemistry.oceans.choice2, { concentration: -6, stability: 12 }),
      choice(msg.chemistry.oceans.choice3, { concentration: 5, complexity: 4, stability: -5 }),
    ],
  },
  {
    title: msg.chemistry.spaceMatter.title,
    text: msg.chemistry.spaceMatter.story,
    scene: 'space',
    choices: [
      choice(msg.chemistry.spaceMatter.choice1, { concentration: 15, energy: 6, stability: -2 }),
      choice(msg.chemistry.spaceMatter.choice2, { concentration: 8, complexity: 5 }),
      choice(msg.chemistry.spaceMatter.choice3, { stability: 10, concentration: -5 }),
    ],
  },
  {
    title: msg.chemistry.energy.title,
    text: msg.chemistry.energy.story,
    scene: 'ocean',
    choices: [
      choice(msg.chemistry.energy.choice1, { energy: 14, complexity: 4, stability: -4 }),
      choice(msg.chemistry.energy.choice2, { energy: 10, complexity: 8, stability: -10 }),
      choice(msg.chemistry.energy.choice3, { energy: 7, complexity: 5, stability: -4 }),
    ],
  },
  {
    title: msg.chemistry.localChemistry.title,
    text: msg.chemistry.localChemistry.story,
    scene: 'ocean',
    choices: [
      choice(msg.chemistry.localChemistry.choice1, { concentration: 10, complexity: 4 }),
      choice(msg.chemistry.localChemistry.choice2, { stability: 10, concentration: -8 }),
      choice(msg.chemistry.localChemistry.choice3, { energy: 8, concentration: 5, stability: -7 }),
    ],
  },
  {
    title: msg.chemistry.collisions.title,
    text: msg.chemistry.collisions.story,
    scene: 'clay',
    choices: [
      choice(msg.chemistry.collisions.choice1, { complexity: 13, concentration: 8 }),
      choice(msg.chemistry.collisions.choice2, { concentration: 11, energy: 5, stability: -4 }),
      choice(msg.chemistry.collisions.choice3, { stability: 8, concentration: -10 }),
    ],
  },
  {
    title: msg.chemistry.waterCycles.title,
    text: msg.chemistry.waterCycles.story,
    scene: 'clay',
    choices: [
      choice(msg.chemistry.waterCycles.choice1, { complexity: 13, concentration: 9, stability: -4 }),
      choice(msg.chemistry.waterCycles.choice2, { stability: 8, complexity: 4 }),
      choice(msg.chemistry.waterCycles.choice3, { energy: 8, stability: -18, concentration: -6 }),
    ],
  },
  {
    title: msg.chemistry.minerals.title,
    text: msg.chemistry.minerals.story,
    scene: 'clay',
    choices: [
      choice(msg.chemistry.minerals.choice1, { complexity: 14, stability: 4 }),
      choice(msg.chemistry.minerals.choice2, { complexity: 8, energy: 8, stability: -5 }),
      choice(msg.chemistry.minerals.choice3, { stability: 6, complexity: -4 }),
    ],
  },
  {
    title: msg.chemistry.saturation.title,
    text: msg.chemistry.saturation.story,
    scene: 'ocean',
    choices: [
      choice(msg.chemistry.saturation.choice1, { concentration: 12, complexity: 4 }),
      choice(msg.chemistry.saturation.choice2, { stability: 7, concentration: -16 }),
      choice(msg.chemistry.saturation.choice3, { stability: 5, concentration: 5 }),
    ],
  },
  {
    title: msg.chemistry.chains.title,
    text: msg.chemistry.chains.story,
    scene: 'polymer',
    choices: [
      choice(msg.chemistry.chains.choice1, { complexity: 14, concentration: 5, stability: 4 }),
      choice(msg.chemistry.chains.choice2, { stability: 7, complexity: -6 }),
      choice(msg.chemistry.chains.choice3, { energy: 10, complexity: 7, stability: -10 }),
    ],
  },
  {
    title: msg.chemistry.catalyst.title,
    text: msg.chemistry.catalyst.story,
    scene: 'polymer',
    choices: [
      choice(msg.chemistry.catalyst.choice1, { complexity: 12, stability: 5 }),
      choice(msg.chemistry.catalyst.choice2, { complexity: 9, energy: 9, stability: -8 }),
      choice(msg.chemistry.catalyst.choice3, { stability: 6, complexity: -5 }),
    ],
  },
  {
    title: msg.chemistry.assembly.title,
    text: msg.chemistry.assembly.story,
    scene: 'polymer',
    choices: [
      choice(msg.chemistry.assembly.choice1, { complexity: 14, concentration: 6, stability: -4 }),
      choice(msg.chemistry.assembly.choice2, { stability: 9, complexity: 3 }),
      choice(msg.chemistry.assembly.choice3, { energy: 12, complexity: 6, stability: -16 }),
    ],
  },
  {
    title: msg.chemistry.rnaPeptides.title,
    text: msg.chemistry.rnaPeptides.story,
    scene: 'polymer',
    choices: [
      choice(msg.chemistry.rnaPeptides.choice1, { complexity: 12, stability: 8 }),
      choice(msg.chemistry.rnaPeptides.choice2, { complexity: 8, stability: -7 }),
      choice(msg.chemistry.rnaPeptides.choice3, { complexity: 11, stability: -9 }),
    ],
  },
  {
    title: msg.chemistry.chainTrial.title,
    text: msg.chemistry.chainTrial.story,
    scene: 'polymer',
    choices: [
      choice(msg.chemistry.chainTrial.choice1, { stability: 11, complexity: 7 }),
      choice(msg.chemistry.chainTrial.choice2, { energy: 5, complexity: -15 }),
      choice(msg.chemistry.chainTrial.choice3, { complexity: 5, concentration: -3 }),
    ],
  },
  {
    title: msg.chemistry.membrane.title,
    text: msg.chemistry.membrane.story,
    scene: 'cell',
    choices: [
      choice(msg.chemistry.membrane.choice1, { stability: 14, complexity: 5 }),
      choice(msg.chemistry.membrane.choice2, { stability: 8, concentration: -5 }),
      choice(msg.chemistry.membrane.choice3, { complexity: 5, stability: -14 }),
    ],
  },
  {
    title: msg.chemistry.capture.title,
    text: msg.chemistry.capture.story,
    scene: 'cell',
    choices: [
      choice(msg.chemistry.capture.choice1, { complexity: 13, stability: 8 }),
      choice(msg.chemistry.capture.choice2, { stability: 4, complexity: -6 }),
      choice(msg.chemistry.capture.choice3, { complexity: 6, energy: 5, stability: -4 }),
    ],
  },
  {
    title: msg.chemistry.metabolism.title,
    text: msg.chemistry.metabolism.story,
    scene: 'cell',
    choices: [
      choice(msg.chemistry.metabolism.choice1, { energy: 12, concentration: 4, stability: -4 }),
      choice(msg.chemistry.metabolism.choice2, { stability: 13, energy: -12, concentration: -15 }),
      choice(msg.chemistry.metabolism.choice3, { energy: 7, stability: 6 }),
    ],
  },
  {
    title: msg.chemistry.division.title,
    text: msg.chemistry.division.story,
    scene: 'cell',
    choices: [
      choice(msg.chemistry.division.choice1, { complexity: 10, energy: 5, stability: -5 }),
      choice(msg.chemistry.division.choice2, { stability: 8, complexity: -3 }),
      choice(msg.chemistry.division.choice3, { complexity: 4, stability: -8, concentration: 3 }),
    ],
  },
  {
    title: msg.chemistry.heredity.title,
    text: msg.chemistry.heredity.story,
    scene: 'cell',
    choices: [
      choice(msg.chemistry.heredity.choice1, { stability: 10, complexity: 7 }),
      choice(msg.chemistry.heredity.choice2, { complexity: 8, concentration: 4, stability: -5 }),
      choice(msg.chemistry.heredity.choice3, { stability: -8, complexity: 4 }),
    ],
  },
  {
    title: msg.chemistry.catalysis.title,
    text: msg.chemistry.catalysis.story,
    scene: 'cell',
    choices: [
      choice(msg.chemistry.catalysis.choice1, { complexity: 12, energy: 5 }),
      choice(msg.chemistry.catalysis.choice2, { stability: 8, complexity: 4 }),
      choice(msg.chemistry.catalysis.choice3, { energy: 10, complexity: 8, stability: -12 }),
    ],
  },
  {
    title: msg.chemistry.information.title,
    text: msg.chemistry.information.story,
    scene: 'cell',
    choices: [
      choice(msg.chemistry.information.choice1, { stability: 14, complexity: 6 }),
      choice(msg.chemistry.information.choice2, { complexity: 9, energy: 5, stability: -8 }),
      choice(msg.chemistry.information.choice3, { stability: 9, complexity: -4 }),
    ],
  },
  {
    title: msg.chemistry.cellEnergy.title,
    text: msg.chemistry.cellEnergy.story,
    scene: 'cell',
    choices: [
      choice(msg.chemistry.cellEnergy.choice1, { energy: 14, complexity: 4 }),
      choice(msg.chemistry.cellEnergy.choice2, { concentration: 8, energy: 5, stability: -4 }),
      choice(msg.chemistry.cellEnergy.choice3, { energy: -13, stability: 5 }),
    ],
  },
  {
    title: msg.chemistry.selection.title,
    text: msg.chemistry.selection.story,
    scene: 'cell',
    choices: [
      choice(msg.chemistry.selection.choice1, { complexity: 11, stability: 5 }),
      choice(msg.chemistry.selection.choice2, { stability: 13, complexity: -9 }),
      choice(msg.chemistry.selection.choice3, { complexity: 13, stability: -13 }),
    ],
  },
  {
    title: msg.chemistry.lineages.title,
    text: msg.chemistry.lineages.story,
    scene: 'lineage',
    choices: [
      choice(msg.chemistry.lineages.choice1, { energy: 6, concentration: 6, complexity: 6, stability: 8 }),
      choice(msg.chemistry.lineages.choice2, { complexity: 7, stability: -3 }),
      choice(msg.chemistry.lineages.choice3, { complexity: 5, energy: 3, stability: -12 }),
    ],
  },
];

type RegionalChoice = {
  why: string;
} & ({ label: string } | { labelGas: string; labelIce: string })
  & ({ outcome: string } | { outcomeGas: string; outcomeIce: string });
type RegionalOptions = { choice1: RegionalChoice; choice2: RegionalChoice; choice3: RegionalChoice };

function alternateRoute(gas: boolean): Step[] {
  const route = steps.slice();
  function scene(index: number, prompt: { title: string; story: string } & RegionalOptions) {
    const options = [prompt.choice1, prompt.choice2, prompt.choice3];
    route[index] = {
      ...steps[index],
      title: prompt.title,
      text: prompt.story,
      choices: options.map((copy, i) => ({
        ...steps[index].choices[i],
        label: 'label' in copy ? copy.label : gas ? copy.labelGas : copy.labelIce,
        note: 'outcome' in copy ? copy.outcome : gas ? copy.outcomeGas : copy.outcomeIce,
        why: copy.why,
      })),
    };
  }
  const { gas: clouds, ice, alternate: alt } = msg.chemistry;
  scene(0, gas ? clouds.clouds : ice.shelter);
  scene(1, gas ? clouds.vapour : ice.crust);
  scene(2, gas ? clouds.belt : ice.ocean);
  scene(3, alt.dust);
  const kind = gas ? 'gas' : 'ice';
  scene(4, { ...alt.energy, ...alt.energy[kind] });
  scene(5, { ...alt.localChemistry, ...alt.localChemistry[kind] });
  scene(6, alt.collisions);
  const story = gas ? 'storyGas' : 'storyIce';
  scene(7, { ...alt.waterCycles, story: alt.waterCycles[story] });
  scene(8, alt.minerals);
  route[9] = {
    ...steps[9],
    text: gas ? alt.saturation : alt.brine,
    choices: steps[9].choices.map((c, i) => !gas && i === 0
      ? { ...c, label: alt.freeze, note: alt.concentrated } : c),
  };
  route[10] = {
    ...steps[10],
    choices: steps[10].choices.map((c, i) => i === 2 ? { ...c, label: alt.heat } : c),
  };
  scene(12, { ...alt.assembly, story: alt.assembly[story] });
  return route;
}
export const planetRoutes = { rocky: steps, icy: alternateRoute(false), giant: alternateRoute(true) };
