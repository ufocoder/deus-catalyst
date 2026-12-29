import { msg, formatText } from './locales/index.ts';
import { loss, populationScene } from './game/aftermath.ts';
import { orbitalClimate, waterLoss } from './game/orbitalClimate.ts';
import { atmosphere, type System } from './world.ts';
import type { Chemistry, Population, Era, Step, Effect } from './game/types.ts';

// Decision indices refer to the displayed alternatives. -1 means no intervention.
function neglected(path: number[]) {
  return path.length >= 3 && path.slice(-3).every((i) => i === -1);
}

export function chemistryFailure(d: number[], s: Chemistry, world: System) {
  return chemistryOutcome(d, s, world)?.reason;
}

function below<K extends keyof (Chemistry & Population)>(stats: Record<NoInfer<K>, number>, limits: Record<K, number>) {
  return (Object.keys(limits) as K[]).filter(key => stats[key] < limits[key]);
}

export const metabolismGoal = { energy: 28, concentration: 30 } as const;
export const inheritanceGoal = { complexity: 55, stability: 32 } as const;

export function membraneFailure(path: readonly number[]) {
  if (path[15] === 2 || path[15] === -1) return loss('dilute', msg.survival.membrane);
}

const slowExchangeMinimum = 60;
const saturationGoal = 32;
const fragmentGoal = 48;
export function chemistryTargets(index: number): Chemistry {
  return {
    ...metabolismGoal, ...inheritanceGoal,
    ...(index <= 9 && { concentration: saturationGoal }),
    ...(index <= 14 && { complexity: fragmentGoal }),
  };
}

export function chemistryCheckpoint(index: number): Effect {
  if (index === 9) return { concentration: saturationGoal };
  if (index === 10) return { energy: 16, stability: 15 };
  if (index === 14) return { complexity: fragmentGoal };
  if (index === 24) return { ...metabolismGoal, ...inheritanceGoal };
  return {};
}

export function chemistryOutcome(d: number[], s: Chemistry, world: System) {
  const { energy, concentration, complexity, stability } = s;
  const last = d.length - 1;
  const choice = d[last];
  if (neglected(d))
    return loss('dilute', msg.survival.waiting);
  if (energy >= 90 && stability < 48)
    return loss('heat', msg.survival.heat, 'energy', 'stability');
  if (last >= 5 && concentration < 18)
    return loss('dilute', msg.survival.dilution, 'concentration');
  if (last >= 10 && (energy < 16 || stability < 15))
    return energy < 16
      ? loss('energy', msg.survival.energy, 'energy')
      : loss('fragments', msg.survival.weakBonds, 'stability');
  if (last === 2) {
    const reason = waterLoss(world, d);
    if (reason) {
      const frozen = world.kind === 'giant' ? 'frost' : 'ice';
      return loss(orbitalClimate(world, d).risk === 'heat' ? 'drought' : frozen, reason);
    }
  }
  if (world.kind !== 'rocky' && last < 10) {
    const gas = world.kind === 'giant';
    if (last === 1 && choice === 2 && d[0] !== 0)
      return gas
        ? loss('vapor', msg.survival.sinking)
        : loss('ice', msg.survival.crust);
    if (last === 2 && choice !== 1 && energy < 34)
      return gas
        ? loss('frost', msg.survival.coldZone, 'energy')
        : loss('ice', msg.survival.noHeat, 'energy');
    if (last === 3 && choice === 0 && stability < 42)
      return loss('impact', msg.survival.impact, 'stability');
    if (last === 7 && choice === 2 && (d[2] === 2 || d[6] === 1))
      return loss(gas ? 'vapor' : 'ice', msg.survival.evaporation);
    if (last === 9 && concentration < saturationGoal)
      return loss('dilute', msg.survival.exposure, 'concentration');
    return;
  }
  switch (last) {
    case 1:
      if (choice === 1 && world.volcanism === 2 && world.sunlight === 2 && atmosphere(world, d).pressure >= 4)
        return loss('greenhouse', msg.survival.sunlight);
      if (world.gravity < 6 && choice === 2 && d[0] !== 1)
        return loss('escape', msg.survival.lowHeat);
      if (d[0] === 2 && choice === 2)
        return loss('escape', msg.survival.bombardment);
      break;
    case 2:
      if (world.water === 0 && world.sunlight === 2 && choice === 2)
        return loss('drought', msg.survival.brightLight);
      if (d[0] === 2 && d[1] === 1 && choice !== 1)
        return loss('greenhouse', msg.survival.oceanLoss);
      break;
    case 3:
      if (choice === 0 && stability < 42)
        return loss('impact', msg.survival.vaporization, 'stability');
      break;
    case 4:
      if (choice === 1 && world.flares === 2 && atmosphere(world, d).pressure < 1 && d[2] !== 1)
        return loss('radiation', msg.survival.flares);
      if (choice === 1 && d[1] === 2 && d[2] !== 1)
        return loss('radiation', msg.survival.stripped);
      break;
    case 7:
      if (choice === 2 && (d[2] === 2 || d[6] === 1))
        return loss('drought', msg.survival.isolation);
      break;
    case 9:
      if (concentration < saturationGoal)
        return loss('dilute', msg.survival.saturation, 'concentration');
      break;
    case 12: {
      if (choice !== 2) break;
      const heat: (keyof Chemistry)[] = [];
      if (energy > 70) heat.push('energy');
      if (stability < 45) heat.push('stability');
      if (heat.length)
        return loss('heat', formatText(msg.survival.overheating, { energy, stability }), ...heat);
      break;
    }
    case 14:
      if (complexity < fragmentGoal || (choice === 1 && d[13] !== 0))
        return loss('fragments', msg.survival.fragments, ...below(s, { complexity: fragmentGoal }));
      break;
    case 15:
      return membraneFailure(d);
    case 16:
      if (choice !== 0 && choice !== 2) return loss('empty', msg.survival.empty);
      if (d[13] === 1 && d[14] !== 0)
        return loss('fragments', msg.survival.dissolved);
      break;
    case 17:
      if (choice === -1) return loss('starvation', msg.survival.starvation);
      if (choice === 1 && concentration < slowExchangeMinimum)
        return loss('starvation', formatText(msg.survival.slowExchange,
          { value: concentration, minimum: slowExchangeMinimum }), 'concentration');
      if (choice === 0 && stability < 50)
        return loss('leak', msg.survival.porous, 'stability');
      break;
    case 18:
      if (choice === 2 && (complexity < 70 || stability < 55))
        return loss('division', msg.survival.randomDivision, ...below(s, { complexity: 70, stability: 55 }));
      break;
    case 19:
      if (d[18] === -1 || (d[18] === 1 && choice !== 0))
        return loss('rupture', msg.survival.slowGrowth);
      if (choice === -1 && d[18] === 2)
        return loss('empty', msg.survival.selection);
      break;
    case 20:
      if (choice === 2 && energy < 45) return loss('energy', msg.survival.energyReserve, 'energy');
      break;
    case 21:
      if (choice === 0 && (complexity < 65 || d[20] === -1))
        return loss('mutation', msg.survival.transition, ...below(s, { complexity: 65 }));
      break;
    case 22:
      if (choice === 0 && d[17] === 0)
        return loss('leak', msg.survival.openPores);
      if (choice === 1 && concentration < 48)
        return loss('starvation', msg.survival.organicShortage, 'concentration');
      if (choice === 2 && energy < 34)
        return loss('energy', msg.survival.metabolism, 'energy');
      break;
    case 23:
      if (choice === 2 && (d[21] === 1 || stability < 48))
        return loss('mutation', msg.survival.copyErrors, ...below(s, { stability: 48 }));
      break;
    case 24:
      if (d[22] === -1 || energy < metabolismGoal.energy || concentration < metabolismGoal.concentration)
        return loss('starvation', msg.survival.protocells, ...below(s, metabolismGoal));
      if (d[21] === -1 || complexity < inheritanceGoal.complexity || stability < inheritanceGoal.stability)
        return loss('mutation', msg.survival.copies, ...below(s, inheritanceGoal));
      if (choice === 1 && d[23] === 1)
        return loss('uniform', msg.survival.uniformity);
      if (choice === 2 && (energy < 60 || concentration < 55))
        return loss('starvation', msg.survival.rapidMetabolism, ...below(s, { energy: 60, concentration: 55 }));
      if (choice === -1 && (energy < 50 || stability < 60))
        return loss('rupture', msg.survival.neglect, ...below(s, { energy: 50, stability: 60 }));
  }
}

export const learningTarget = 65;
const survivalMinimum = { vitality: 12, ecosystem: 14, mutability: 1 };
const feedingMinimum = 35;
const refugeMinimum = { mutability: 30, ecosystem: 30, vitality: 28 };
const climateMinimum = 36;
export const tissueGoal = { vitality: 34, ecosystem: 34 };
export const organismGoal = { vitality: 50, ecosystem: 46, mutability: climateMinimum };

export function populationCheckpoint(step: Step): Effect {
  const { stage, phase } = step;
  if (step.chapter === 2 && stage === 1 && phase === 1) return tissueGoal;
  if (step.chapter === 2 && stage === 1 && phase === 3) return organismGoal;
  if (stage === 2 && phase === 4) return { ecosystem: feedingMinimum };
  if (stage === 5 && phase === 4) return refugeMinimum;
  if (stage === 8 && phase === 0) return { mutability: climateMinimum };
  if (stage === 10 && phase === 4) return { intellect: learningTarget };
  return {};
}

// Only unconditional checkpoints count. A particular choice may need more.
export function biologyTargets(steps: readonly Step[], index: number): Population {
  const upcoming = steps.slice(index);
  const ahead = (stage: number, phase: number) =>
    upcoming.some(step => step.stage === stage && step.phase === phase);
  if (steps[index]?.chapter === 2)
    return { ...organismGoal, ...(ahead(1, 1) ? tissueGoal : {}), intellect: learningTarget };
  const refuge = ahead(5, 4);
  return {
    intellect: learningTarget,
    vitality: refuge ? refugeMinimum.vitality : survivalMinimum.vitality,
    ecosystem: ahead(2, 4) ? feedingMinimum : refuge ? refugeMinimum.ecosystem : survivalMinimum.ecosystem,
    mutability: refuge ? refugeMinimum.mutability : ahead(8, 0) ? climateMinimum : survivalMinimum.mutability,
  };
}

export function biologyFailure(
  d: number[],
  s: Population,
  stage?: number,
  phase?: number,
  event?: Era,
  kind: System['kind'] = 'rocky',
  traits = d,
  chapter?: Step['chapter'],
) {
  const choice = d[d.length - 1];
  const scene = () => populationScene({ stage, phase, era: event }, 'extinction');
  if (neglected(d))
    return loss(scene(), msg.survival.changingEnvironment);
  if (event && choice === -1) return loss(scene(), msg.survival.threat);
  if (!(stage === 1 && phase === 0) && s.ecosystem < survivalMinimum.ecosystem) {
    const reason = kind === 'giant'
      ? msg.survival.clouds
      : msg.survival.food;
    return loss('famine', reason, 'ecosystem');
  }
  if (s.vitality < survivalMinimum.vitality)
    return loss(scene(), msg.survival.losses, 'vitality');

  if (stage === 1 && phase === (chapter === 2 ? 2 : 4) && traits[1] === 2 && traits[2] === 0)
    return loss('starvation', msg.survival.armour);
  if (chapter === 2 && stage === 1 && phase === 1) {
    const missing = below(s, tissueGoal);
    if (missing.length) return loss(scene(), msg.survival.tissues, ...missing);
  }
  if (chapter === 2 && stage === 1 && phase === 3) {
    const missing = below(s, organismGoal);
    if (missing.length)
      return loss(scene(), msg.survival.colony, ...missing);
  }
  if (stage === 2 && phase === 4 && s.ecosystem < feedingMinimum)
    return loss('famine', msg.survival.feedingGrounds, 'ecosystem');

  if (stage === 5 && phase === 2 && choice === 1 && d[5] === 0 && s.mutability < 48)
    return kind === 'icy'
      ? loss('deep', msg.survival.distance, 'mutability')
      : loss('deep', msg.survival.depth, 'mutability');
  if (stage === 5 && phase === 4) {
    const missing = below(s, refugeMinimum);
    if (missing.length)
      return loss(scene(), msg.survival.aftermath, ...missing);
  }
  if (event === 'eruption' && choice === 0 && s.ecosystem < 40)
    return loss('famine', msg.survival.foodWeb, 'ecosystem');
  if (stage === 8 && phase === 0 && s.mutability < climateMinimum)
    return loss('climate', msg.survival.climate, 'mutability');
}

export function branchEnd(d: number[], s: Population, stage?: number, phase?: number) {
  const choice = d.at(-1)!;
  if (stage === 1 && phase === 0 && (choice === 2 || choice === -1))
    return msg.survival.single;
  if (stage === 3 && phase === 4 && (d[11] === -1 || d[13] === -1))
    return msg.survival.senses;
  if (
    stage === 10 &&
    phase === 4 &&
    (s.intellect < learningTarget || (choice !== 0 && choice !== 1))
  )
    return msg.survival.learning;
}
