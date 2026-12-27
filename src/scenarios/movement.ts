import { msg, formatText } from '../locales/index.ts';
import { feedingExample } from '../game/feedingLesson.ts';
import { habitatEncounter } from './encounters.ts';
import { foodWeb } from '../game/neighbours.ts';
import { movementChoice } from '../game/locomotion.ts';
import { gaitOptions, canSpecialize, cloudOption, movementOptions, type CloudForm, iceOptions, iceNiche, type Specialization } from '../morphology.ts';
import { systemAt, type World, type System } from '../world.ts';
import { orbitalClimate } from '../game/orbitalClimate.ts';
import type { Choice, Step } from '../game/types.ts';

const cloudEffects: Record<CloudForm, Choice['effect']> = {
  halo: { ecosystem: 8, mutability: -5 },
  cloudWhale: { vitality: 9, ecosystem: -6 },
  thunder: { ecosystem: 8, vitality: -5 },
  skyReef: { vitality: 7, mutability: -4 },
  vortex: { mutability: 8, vitality: -5 },
  lightSail: { ecosystem: 7, mutability: -4 },
};

const adaptations: Record<Specialization, Choice> = {
  [msg.forms.sail]: {
    ...msg.movement.sail,
    effect: { mutability: 7, ecosystem: -4 },
  },
  [msg.forms.lightTrap]: {
    ...msg.movement.lightTrap,
    effect: { vitality: 8, ecosystem: -5 },
  },
  [msg.forms.balloon]: {
    ...msg.movement.balloon,
    effect: { vitality: 6, mutability: -3 },
  },
  [msg.forms.yeti]: {
    ...msg.movement.yeti,
    effect: { vitality: 7, intellect: 3, mutability: -6 },
  },
  [msg.forms.upright]: {
    ...msg.movement.upright,
    effect: { intellect: 8, mutability: -5 },
  },
  [msg.forms.glider]: {
    ...msg.movement.glider,
    effect: { vitality: 7, mutability: -4 },
  },
  [msg.forms.flapper]: {
    ...msg.movement.flapper,
    effect: { vitality: -6, mutability: 9 },
  },
  [msg.forms.sixLegged]: {
    ...msg.movement.sixLegged,
    effect: { vitality: 7, mutability: -5 },
  },
  [msg.forms.armoured]: {
    ...msg.movement.armoured,
    effect: { vitality: 10, mutability: -7 },
  },
  [msg.forms.fourWinged]: {
    ...msg.movement.fourWinged,
    effect: { intellect: 8, vitality: -6 },
  },
  [msg.forms.flipper]: {
    ...msg.movement.flipper,
    effect: { mutability: 9, vitality: -4 },
  },
};

export function movementStep(step: Step, home: World, path: readonly number[], world?: System, chemistry: readonly number[] = []): Step {
  if (step.encounterSlot !== undefined) return habitatEncounter(step, home, path);
  if (step.stage === 10 && step.phase === 2) {
    return { ...step, text: `${feedingExample(home, path)} ${msg.biology.observation.question}` };
  }
  if (step.chapter === 3 && step.stage === 9 && step.phase === 4 && step.neighbourPlan !== 'single') return foodWeb(step, home, path);
  if (step.stage === 1 && step.phase === 3) {
    const extra = path[2] === 0
      ? { ...msg.movement.crown, effect: { vitality: 6, mutability: -4 } }
      : { ...msg.movement.braid, effect: { mutability: 7, vitality: -4 } };
    return { ...step, choices: [...step.choices, extra] };
  }
  if (step.stage !== 6) return step;
  if (step.phase === 0) return withNewNiche(step, home, path);
  if (home.kind === 'icy' && path[27] === iceNiche && step.phase === 1) {
    const ids = iceOptions(home, path);
    const copy = msg.iceLineage;
    // Keep the existing three feeding trade-offs, including the cost of each strategy.
    return { ...step, view: 'creature', title: copy.title,
      text: ids[0] === 'iceSeal' ? copy.swimmers : copy.reef,
      choices: ids.map((id, i) => ({ ...step.choices[i], ...copy[id].choice })) };
  }
  const cloud = cloudOption(home, path);
  if (step.phase === 1 && cloud) {
    const { story, ...choice } = msg.movement[cloud];
    const choices = [...step.choices, { ...choice, effect: cloudEffects[cloud] }];
    // Append the ring filter after the original four choices to preserve saved routes.
    if (cloud === 'vortex') choices.push({ ...msg.movement.halo, effect: cloudEffects.halo });
    return { ...step, text: formatText(msg.movement.cloudFeeding, { story }), choices };
  }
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
  if (step.phase !== 1) return step;
  const coldShore = home.kind === 'rocky' && path[27] === 2 &&
    orbitalClimate(world ?? systemAt(home, home.brightening), chemistry).risk === 'freeze';
  const options = movementOptions(home, path, coldShore);
  if (!options.length) return step;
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
        why: msg.movement.habitatCosts[i],
        note: [
          gas ? msg.movement.layersOutcome : msg.movement.depthOutcome,
          msg.movement.extensions,
          msg.movement.habitatOutcome,
        ][i],
      })),
    };
  }
  const lineage = ice && step.chapter === 3 ? [{
    ...(iceOptions(home, path)[0] === 'iceSeal' ? msg.iceLineage.swim : msg.iceLineage.reefEntry),
    effect: step.choices[0].effect,
  }] : [];
  const label = ice ? msg.movement.explore : gas ? msg.movement.travel : msg.movement.cliffs;
  return { ...step, view: home.kind === 'rocky' ? 'creature' : step.view, choices: [...step.choices, {
    label, why: msg.movement.habitatCosts[3], effect: { mutability: 6, vitality: -4 },
    note: gas ? msg.movement.search : msg.movement.climb,
  }, ...lineage] };
}
