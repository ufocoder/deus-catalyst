import { msg } from '../locales/index.ts';
import type { Choice, Stats, Step } from './types.ts';
import type { System } from '../world.ts';

export const novaGoal = { complexity: 60, stability: 40, concentration: 35 } as const;

export const novaMission = [
  msg.supernova.title,
  msg.supernova.introduction,
];

export const novaSteps: Step[] = [
  {
    title: msg.supernova.carbonDust.title,
    scene: 'space',
    text: msg.supernova.carbonDust.story,
    choices: [
      { label: msg.supernova.carbonDust.choice1.label, effect: { concentration: 18, stability: 8 }, note: msg.supernova.carbonDust.choice1.outcome },
      { label: msg.supernova.carbonDust.choice2.label, effect: { concentration: 8, complexity: 8, stability: 12 }, note: msg.supernova.carbonDust.choice2.outcome },
      { label: msg.supernova.carbonDust.choice3.label, effect: { energy: 15, stability: -22, complexity: 12 }, note: msg.supernova.carbonDust.choice3.outcome },
    ],
  },
  {
    title: msg.supernova.chains.title,
    scene: 'polymer',
    text: msg.supernova.chains.story,
    choices: [
      { label: msg.supernova.chains.choice1.label, effect: { complexity: 30, stability: -28 }, note: msg.supernova.chains.choice1.outcome },
      { label: msg.supernova.chains.choice2.label, effect: { complexity: 22, energy: -10, concentration: -5 }, note: msg.supernova.chains.choice2.outcome },
      { label: msg.supernova.chains.choice3.label, effect: { stability: 16, complexity: 4 }, note: msg.supernova.chains.choice3.outcome },
    ],
  },
  {
    title: msg.supernova.shelter.title,
    scene: 'space',
    text: msg.supernova.shelter.story,
    choices: [
      { label: msg.supernova.shelter.choice1.label, effect: { stability: 22, concentration: -10 }, note: msg.supernova.shelter.choice1.outcome },
      { label: msg.supernova.shelter.choice2.label, effect: { stability: 8, concentration: 5 }, note: msg.supernova.shelter.choice2.outcome },
      { label: msg.supernova.shelter.choice3.label, effect: { complexity: 10, stability: -32 }, note: msg.supernova.shelter.choice3.outcome },
    ],
  },
];

export function novaDuration(world: System, waiting: boolean) {
  return (world.lifetime - world.initialAge) * (waiting ? 0.45 : 0.3);
}

export function novaTurn(world: System, stats: Stats, choice: Choice, waiting: boolean) {
  const duration = novaDuration(world, waiting);
  const next = { ...stats };
  const timely = duration < world.remaining;
  if (timely) {
    for (const key of ['energy', 'concentration', 'complexity', 'stability'] as const)
      next[key] = Math.max(0, Math.min(100, stats[key] + (choice.effect[key] ?? 0)));
  }
  return { stats: next, duration, timely };
}

export function novaOutcome(s: Stats) {
  if (s.complexity < novaGoal.complexity) return { bonus: 0, message: msg.supernova.deadline };
  if (s.stability < novaGoal.stability) return { bonus: 0, message: msg.supernova.destroyed };
  if (s.concentration < novaGoal.concentration) return { bonus: 0, message: msg.supernova.shockwave };
  const bonus = s.stability >= 60 && s.concentration >= 50 ? 15 : 10;
  return { bonus, message: msg.supernova.survived };
}
