import { colonyTurn, disasterTurn, observationTurn, sensesTurn } from '../scenarios/evolution.ts';
import type { JournalRecord } from './journal.ts';

export const trialStat = { membrane: 'stability', colony: 'vitality', senses: 'mutability', rescue: 'vitality', lesson: 'intellect' } as const;
export type Trial = keyof typeof trialStat;

export function validTrialScore(kind: Trial, points: number) {
  if (points === 0) return true; // Skipped
  if (kind === 'colony') return points === 3;
  return kind === 'membrane' ? [3, 4, 5].includes(points) : points === 4;
}

// Run between decisions, after the player has acquired the relevant trait.
export function trialAt(episode: 1 | 2, turn: number, split: boolean, chemistry: readonly number[],
  biology: readonly number[], history: readonly JournalRecord[]): Trial | undefined {
  let kind: Trial | undefined;
  if (episode === 1 && turn === 16 && [0, 1].includes(chemistry[15])) kind = 'membrane';
  if (episode === 2 && split && turn === colonyTurn + 2 && biology[0] >= 0) kind = 'colony';
  if (episode === 2 && turn === (split ? sensesTurn + 1 : 13) && biology[12] >= 0) kind = 'senses';
  if (episode === 2 && turn === (split ? disasterTurn + 1 : 38)) kind = 'rescue';
  if (episode === 2 && turn === (split ? observationTurn + 1 : 51)) kind = 'lesson';
  return kind && !history.some(item => item.trial === kind) ? kind : undefined;
}

export const membraneRadius = 78;
const offsets = [-1.28, -.85, -.44, -.13, .37, 2.4, 2.77, 3.31];

// The counters, artwork and click all use the same positions.
export function membraneFrame(seconds: number) {
  let food = 0, spikes = 0;
  const particles = offsets.map((offset, i) => {
    const angle = i * 2.4 + seconds * .22;
    const radius = membraneRadius + 32 * Math.sin(seconds * .85 + offset + 2);
    const toxic = i >= 5;
    const inside = radius < membraneRadius;
    if (inside) {
      if (toxic) spikes++;
      else food++;
    }
    return { x: radius * Math.cos(angle), y: radius * Math.sin(angle), toxic, inside };
  });
  return { particles, food, spikes, reward: food >= 3 && !spikes ? food : 0 };
}

export type Target = 'food' | 'predator' | 'kin';
export const targets: Target[] = ['food', 'predator', 'kin'];

export function senseOrder(random = Math.random) {
  const order = targets.slice();
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
