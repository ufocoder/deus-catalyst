import { habitatState, breedingSeason } from './wildlife.ts';
import { adaptationFor, adaptationGain } from './adaptations.ts';
import { biospheres, type Biosphere } from './biospheres.ts';
import { msg, formatText } from '../locales/index.ts';
import { diminishingGain, saturationGain } from './balance.ts';
import { depletionScene, loss } from './aftermath.ts';
import { coldStress, stellarStress } from './orbitalClimate.ts';
import { turnDuration } from './stars.ts';
import type { Stats, Stat, Effect, Step, Choice } from './types.ts';
import { formEffect } from './formTraits.ts';
import { anatomyPath, cellTurns, evolutionRoutes } from '../scenarios/evolution.ts';
import { biologyRoutes } from '../scenarios/biology.ts';
import { chemistryStats, biologyStats, biologyStatsAt } from './indicators.ts';
import { atmosphere, orbitalEvent, type System } from '../world.ts';
import { chemistryOutcome, biologyFailure, branchEnd } from '../survival.ts';
import { bodyForm, speciesName } from '../morphology.ts';
import { elapsedTime } from '../presentation.ts';

export function decisionGain(episode: 1 | 2, step: Step, key: Stat, value: number, delta: number) {
  if (episode === 1) return key === 'complexity'
    ? saturationGain(value, diminishingGain(value, delta, 70), 50)
    : saturationGain(value, delta, 63);
  if (step.chapter !== 3) return delta;
  if (key === 'intellect') return diminishingGain(value, delta, 48);
  return saturationGain(value, diminishingGain(value, delta, 65), 72);
}

function clamp(value: number) {
  return Math.max(0, Math.min(100, value));
}
function seeded(seed: number) {
  let value = seed || 1;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

export function inheritedTraits(s: Stats) {
  const traits: string[] = [];
  if (s.energy >= 88) traits.push(msg.traits.thermophile);
  if (s.energy <= 40) traits.push(msg.traits.cryophile);
  if (s.concentration >= 88) traits.push(msg.traits.lipids);
  if (s.complexity >= 82 && s.stability <= 45) traits.push(msg.traits.mutator);
  if (s.stability >= 88) traits.push(msg.traits.radiation);
  return traits;
}
export function initialPopulation(stats: Stats, biosphere?: Biosphere) {
  const habitat = biosphere && biospheres[biosphere];
  return {
    vitality: (habitat?.vitality ?? 0) + (stats.energy >= 80 ? 60 : stats.energy < 20 ? 30 : clamp(Math.round(30 + stats.energy * 0.375))),
    ecosystem: (habitat?.ecosystem ?? 0) + (stats.concentration >= 80
        ? 60
        : stats.concentration < 20
          ? 40
          : clamp(Math.round(40 + stats.concentration * 0.25))),
    intellect: stats.complexity >= 80 ? 30 : stats.complexity < 20 ? 10 : 20,
    mutability: (habitat?.mutability ?? 0) + (stats.stability >= 80 ? 30 : stats.stability < 20 ? 70 : clamp(Math.round(70 - stats.stability * 0.5))),
  };
}

export function influenceFor(world: System, episode: 1 | 2, index: number, step: Step) {
  return orbitalEvent(
    world,
    episode === 1 ? index : -1,
    step.stage === 8 && step.phase === 0 ? 'climate' : step.era,
  );
}

export const maxWaitGain = 4;
export function waitingChoice(run: number, index: number, stats: Stats, episode: 1 | 2): Choice {
  const keyStats = episode === 1 ? chemistryStats : biologyStats;
  const random = seeded(run * 7919 + index * 83 + stats[keyStats[0].id] * 3);
  const deltas: Effect = {};
  keyStats.forEach(({ id }) => {
    deltas[id] = Math.round(random() * (maxWaitGain + 6) - 6);
  });
  return {
    label: msg.actions.wait,
    effect: deltas,
    note: msg.turn.environment,
  };
}

type Turn = {
  episode: 1 | 2;
  world: System;
  step: Step;
  stats: Stats;
  chemistry: number[];
  biology: number[];
};

export function applyInheritedTraits(next: Stats, step: Step, world: System) {
  const traits = inheritedTraits(next);
  const climate = step.stage === 8 && step.phase === 0;
  if (traits.includes(msg.traits.thermophile) && climate) next.mutability = clamp(next.mutability + 10);
  if (traits.includes(msg.traits.cryophile) && (climate || (step.era === 'eruption' && world.kind !== 'giant')))
    next.vitality = clamp(next.vitality + 8);
  if (traits.includes(msg.traits.lipids) && step.stage === 8 && step.phase === 3)
    next.vitality = clamp(next.vitality + 20);
  if (traits.includes(msg.traits.radiation) && step.era === 'radiation')
    next.vitality = clamp(next.vitality + 15);
  if (traits.includes(msg.traits.mutator)) {
    if (!step.chapter) {
      // Preserve the balance of saved runs with a single biology chapter.
      next.mutability = clamp(next.mutability + 5);
      next.intellect = clamp(next.intellect - 1);
    } else if (step.hazard || step.era) {
      next.mutability = clamp(next.mutability + 5);
      next.vitality = clamp(next.vitality - 1);
    }
  }
}

function applyEnvironment(
  next: Stats,
  episode: 1 | 2,
  world: System,
  step: Step,
  decisions: number[],
  index: number,
  option: number,
) {
  const air = atmosphere(world, decisions);
  if (episode === 1) {
    const { gas, pressure } = air;
    if (index === 1 && world.kind === 'rocky') {
      const heat = (gas === 0 ? 0 : 4) + (pressure >= 8 ? 5 : pressure < 1 ? -5 : 0);
      next.energy = clamp(next.energy + heat);
    }
    if (index === 4 || index === 7 || index === 10) {
      const loss = stellarStress(world, decisions);
      next.stability = clamp(next.stability - loss.stability);
      next.energy = clamp(next.energy - loss.energy);
      if (loss.stability || loss.energy) {
        const changes = [];
        if (loss.stability) changes.push(formatText(msg.turn.radiation, { loss: loss.stability }));
        if (loss.energy) changes.push(formatText(msg.turn.cold, { loss: loss.energy }));
        return ' ' + changes.join('. ') + '.';
      }
    }
    if (world.kind !== 'giant' && index === 5 && decisions[5] === 0) next.energy = clamp(next.energy + (world.volcanism - 1) * 6);
  } else if (world.kind !== 'icy' && step.era === 'radiation' && option === 0) {
    next.vitality = clamp(next.vitality - (world.flares + world.star.uv) * (air.pressure < 1 ? 8 : 3));
  }
}

function baseDuration(step: Step, index: number, episode: 1 | 2) {
  return step.duration ?? elapsedTime(index, episode === 1 ? undefined : (step.stage ?? 0), step.phase);
}

export function turnTimeRanges(world: System, steps: readonly Step[], chapter: 2 | 3) {
  const regular: number[] = [];
  const disasters: number[] = [];
  steps.forEach((step, index) => {
    if ((step.chapter ?? 2) !== chapter) return;
    const group = chapter === 3 && step.era ? disasters : regular;
    group.push(baseDuration(step, index, 2));
  });
  return {
    regular: durationBounds(world, regular),
    disaster: disasters.length ? durationBounds(world, disasters) : undefined,
  };
}

function durationBounds(world: System, durations: number[]) {
  const shortest = Math.min(...durations);
  const longest = Math.max(...durations);
  return {
    decision: {
      min: turnDuration(world.star, shortest, false, 100),
      max: turnDuration(world.star, longest, false, 0),
    },
    wait: {
      min: turnDuration(world.star, shortest, true, 0),
      max: turnDuration(world.star, longest, true, 0),
    },
  };
}

export function choiceEffect(step: Step, option: number, world: System, choice: Choice): Effect {
  if (step.chapter !== 3 || step.stage !== 10 || option < 0 || option > 1) return choice.effect;
  // Both methods require effort. Feeding teachers costs extra supplies.
  const scarce = world.kind === 'icy' || world.sunlight === 0;
  return option === 0
    ? { vitality: -5, intellect: 6 }
    : { vitality: -4, ecosystem: scarce ? -9 : -7, intellect: 8 };
}

// Input paths contain only completed decisions. Waiting is recorded as -1.
// Evaluate the environment after applying the choice, before time advances.
export function resolveTurn({ episode, world, step, stats, chemistry, biology }: Turn, choice: Choice) {
  const index = episode === 1 ? chemistry.length : biology.length;
  const option = step.choices.indexOf(choice);
  const decisions = episode === 1 ? [...chemistry, option] : chemistry;
  const population = episode === 2 ? [...biology, option] : biology;
  const activeStats = episode === 1 ? chemistryStats : biologyStatsAt((step.chapter ? evolutionRoutes : biologyRoutes)[world.kind], index);

  const next = { ...stats };
  const effect = choiceEffect(step, option, world, choice);
  for (const [key, delta] of Object.entries(effect) as [Stat, number][]) {
    const gain = option >= 0 ? decisionGain(episode, step, key, stats[key], delta) : delta;
    next[key] = clamp(next[key] + gain);
  }
  if (episode === 2) applyInheritedTraits(next, step, world);
  const stress = applyEnvironment(next, episode, world, step, decisions, index, option) ?? '';
  const orbitalChanges: string[] = [];
  const event = influenceFor(world, episode, index, step);
  if (event) {
    const effects: Effect = event.apply(option);
    for (const { id, label } of activeStats) {
      const before = next[id];
      next[id] = clamp(before + (effects[id] ?? 0));
      const change = next[id] - before;
      if (change) orbitalChanges.push(label + ' ' + (change > 0 ? '+' : '') + change);
    }
  }
  const impact = orbitalChanges.length ? ' ' + event?.hint + ' ' + orbitalChanges.join(', ') + '.' : '';
  // Keep inherited values intact until their meters unlock, including on random turns.
  if (episode === 2) {
    for (const { id } of biologyStats) {
      if (!activeStats.some(stat => stat.id === id)) next[id] = stats[id];
    }
  }
  const link = adaptationFor(episode, step, chemistry, biology);
  let legacy: string | undefined;
  if (link && link.response === option && next[link.stat] > 0 && next[link.stat] < 100) {
    next[link.stat] = clamp(next[link.stat] + adaptationGain);
    legacy = link.note;
  }
  // The form at the start of the decision applies. Waiting never triggers a trait.
  const modifier = episode === 2 && step.chapter === 3 && option >= 0
    ? formEffect(world, anatomyPath(biology), index - cellTurns + 1, option) : undefined;
  let formNote: string | undefined;
  if (modifier && next[modifier.stat] > 0) {
    const before = next[modifier.stat];
    next[modifier.stat] = clamp(before + modifier.delta);
    const applied = next[modifier.stat] - before;
    if (applied) formNote = modifier.describe(applied);
  }
  const traits = step.chapter ? anatomyPath(population) : population;
  let ecologyNote: string | undefined;
  if (episode === 2 && step.chapter === 3 && step.stage === 4 && step.phase === 2 && option >= 0 && next.vitality > 0) {
    const env = habitatState(world, traits, chemistry, next, step.stage);
    const change = env && breedingSeason(env);
    if (change && next.vitality + change <= 100) {
      next.vitality += change;
      ecologyNote = (change > 0 ? msg.wildlife.born : msg.wildlife.low) + ' · ' +
        msg.indicators.stats.vitality.short + (change > 0 ? ' +1' : ' −1');
    }
  }
  const dead = activeStats.find(({ id }) => next[id] <= 0);

  const failure = dead
    ? loss(depletionScene(dead.id, step, !!stress), choice.effect[dead.id] === -100
      ? choice.note
      : stress && dead.id === 'stability'
        ? msg.turn.stellarRadiation
        : stress && dead.id === 'energy'
          ? msg.turn.cooling
          : formatText(msg.turn.depleted, { stat: dead.label }), dead.id)
    : episode === 1
      ? chemistryOutcome(decisions, next, world)
      : biologyFailure(population, next, step.stage, step.phase, step.era, world.kind, traits, step.chapter);

  const ending = episode === 2 && !failure ? branchEnd(traits, next, step.stage, step.phase) : undefined;
  const reason = failure?.reason ?? ending;
  const duration = baseDuration(step, index, episode);
  const cooling = episode === 1 && index >= 4 ? coldStress(world) : 0;
  const elapsed = turnDuration(world.star, duration, option < 0, episode === 1 ? stats.complexity : stats.mutability) * (1 + cooling * 0.5);
  const shape =
    episode === 2 && step.stage === 1 && step.phase === 3 && !reason
      ? formatText(msg.turn.shape, { form: speciesName(bodyForm(world, traits)) })
      : '';
  const entry = `${step.title} · ${choice.label} — ${reason ?? choice.note}${stress}${impact}${shape}${formNote ? ' · ' + formNote : ''}${ecologyNote ? ' · ' + ecologyNote : ''}`;
  return {
    legacy,
    formNote,
    ecologyNote,
    survived: !!ending,
    art: failure?.art,
    critical: failure?.critical ?? [],
    stats: next,
    chemistry: decisions,
    biology: population,
    reason,
    elapsed,
    entry,
  };
}
