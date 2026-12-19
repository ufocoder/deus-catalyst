import { msg, formatText } from '../locales/index.ts';
import { foodWeb } from '../game/neighbours.ts';
import { movementChoice } from '../game/locomotion.ts';
import { gaitOptions, canSpecialize, movementOptions, type Specialization } from '../morphology.ts';
import type { World } from '../world.ts';
import type { Choice, Step } from '../game/types.ts';

const adaptations: Record<Specialization, Choice> = {
  [msg.forms.sail]: {
    label: msg.movement.sail.label,
    effect: { mutability: 7, ecosystem: -4 },
    note: msg.movement.sail.note,
  },
  [msg.forms.lightTrap]: {
    label: msg.movement.lightTrap.label,
    effect: { vitality: 8, ecosystem: -5 },
    note: msg.movement.lightTrap.note,
  },
  [msg.forms.balloon]: {
    label: msg.movement.balloon.label,
    effect: { vitality: 6, mutability: -3 },
    note: msg.movement.balloon.note,
  },
  [msg.forms.upright]: {
    label: msg.movement.upright.label,
    effect: { intellect: 8, mutability: -5 },
    note: msg.movement.upright.note,
  },
  [msg.forms.glider]: {
    label: msg.movement.glider.label,
    effect: { vitality: 7, mutability: -4 },
    note: msg.movement.glider.note,
  },
  [msg.forms.flapper]: {
    label: msg.movement.flapper.label,
    effect: { vitality: -6, mutability: 9 },
    note: msg.movement.flapper.note,
  },
  [msg.forms.sixLegged]: {
    label: msg.movement.sixLegged.label,
    effect: { vitality: 7, mutability: -5 },
    note: msg.movement.sixLegged.note,
  },
  [msg.forms.armoured]: {
    label: msg.movement.armoured.label,
    effect: { vitality: 10, mutability: -7 },
    note: msg.movement.armoured.note,
  },
  [msg.forms.fourWinged]: {
    label: msg.movement.fourWinged.label,
    effect: { intellect: 8, vitality: -6 },
    note: msg.movement.fourWinged.note,
  },
  [msg.forms.flipper]: {
    label: msg.movement.flipper.label,
    effect: { mutability: 9, vitality: -4 },
    note: msg.movement.flipper.note,
  },
};

export function movementStep(step: Step, home: World, path: readonly number[]): Step {
  if (step.chapter === 3 && step.stage === 9 && step.phase === 4 && step.neighbourPlan !== 'single') return foodWeb(step, home, path);
  if (step.stage === 1 && step.phase === 3) {
    const extra = path[2] === 0
      ? { label: msg.movement.crown.label, effect: { vitality: 6, mutability: -4 },
          note: msg.movement.crown.note }
      : { label: msg.movement.braid.label, effect: { mutability: 7, vitality: -4 },
          note: msg.movement.braid.note };
    return { ...step, choices: [...step.choices, extra] };
  }
  if (step.stage !== 6) return step;
  if (step.phase === 0) return withNewNiche(step, home, path);
  const modes = gaitOptions(home, path);
  if (step.phase === 1 && modes.length) {
    const terrain = home.kind === 'icy' ? msg.movement.terrain.ice
      : home.kind === 'giant' ? msg.movement.terrain.air
      : home.gravity >= 10 ? msg.movement.terrain.gravity
      : msg.movement.terrain.land;
    return { ...step, view: 'creature', title: msg.movement.gaitTitle,
      text: formatText(msg.movement.gaitPrompt, { terrain }),
      choices: modes.map(id => movementChoice(id, home)) };
  }
  if (!canSpecialize(home, path)) return step;
  const ice = home.kind === 'icy';
  const options = movementOptions(home, path);
  if (step.phase !== 1 || !options.length) return step;
  const story =
    options.includes(msg.forms.upright)
      ? msg.movement.shore
      : options[0] === msg.forms.sixLegged
      ? msg.movement.traits
      : ice
        ? msg.movement.wings
        : home.gravity >= 10
          ? msg.movement.gravity
          : msg.movement.broad;
  const choices = options.map((form) => adaptations[form]);
  return {
    ...step,
    title: msg.movement.gaitTitle,
    text: formatText(msg.movement.inheritance, { story }),
    choices,
  };
}

function withNewNiche(step: Step, home: World, path: readonly number[]): Step {
  const ice = home.kind === 'icy', gas = home.kind === 'giant';
  if (canSpecialize(home, path)) {
    const habitat = ice
      ? msg.movement.current
      : gas
        ? msg.movement.clouds
        : msg.movement.generations;
    const labels = [
      gas ? msg.movement.layers : msg.movement.adapt,
      ice ? msg.movement.water : msg.movement.air,
      gas
        ? msg.movement.drift
        : ice
          ? msg.movement.attach
          : msg.movement.cracks,
    ];
    step = {
      ...step,
      view: 'creature',
      title: msg.movement.habitatTitle,
      text: formatText(msg.movement.habitatPrompt, { habitat }),
      choices: step.choices.map((choice, i) => ({
        ...choice,
        label: labels[i],
        note: [
          gas ? msg.movement.layersOutcome : msg.movement.depthOutcome,
          msg.movement.extensions,
          msg.movement.habitatOutcome,
        ][i],
      })),
    };
  }
  const label = ice ? msg.movement.explore : gas ? msg.movement.travel : msg.movement.cliffs;
  return { ...step, view: home.kind === 'rocky' ? 'creature' : step.view, choices: [...step.choices, {
    label, effect: { mutability: 6, vitality: -4 },
    note: gas ? msg.movement.search : msg.movement.climb,
  }] };
}
