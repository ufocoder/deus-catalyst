import { msg } from '../locales/index.ts';
import type { Population, Stat, Step } from './types.ts';
export const descriptions: Record<Stat, string> = msg.indicators.descriptions;

export function traitEffects(traits: readonly string[], kind: keyof typeof planetNames) {
  const effects: [number, string][] = [];
  if (traits.includes(msg.traits.thermophile)) effects.push([10, msg.indicators.effects.heat]);
  if (traits.includes(msg.traits.cryophile)) effects.push([8, kind === 'giant'
    ? msg.indicators.effects.cold
    : msg.indicators.effects.volcano]);
  if (traits.includes(msg.traits.lipids)) effects.push([20, msg.indicators.effects.epidemic]);
  if (traits.includes(msg.traits.radiation)) effects.push([15, msg.indicators.effects.radiation]);
  if (traits.includes(msg.traits.mutator)) {
    effects.push([5, msg.indicators.effects.adaptation], [-1, msg.indicators.effects.learning]);
  }
  return effects;
}

// Only the current reading and its own marker determine the meter colour.
// Forecasts describe the individual choices, not the current reading.
export function statStatus(value: number, target?: number, hot = false) {
  if (hot) return 'hot';
  if (target === undefined) return 'neutral';
  return value >= target ? 'reached' : 'below';
}

export const chemistryStats: { id: Stat; label: string; short: string }[] = [
  { id: 'energy', ...msg.indicators.stats.energy },
  { id: 'concentration', ...msg.indicators.stats.concentration },
  { id: 'complexity', ...msg.indicators.stats.complexity },
  { id: 'stability', ...msg.indicators.stats.stability },
];
export const biologyStats: {
  id: keyof Population;
  label: string;
  short: string;
}[] = [
  { id: 'vitality', ...msg.indicators.stats.vitality },
  { id: 'mutability', ...msg.indicators.stats.mutability },
  { id: 'ecosystem', ...msg.indicators.stats.ecosystem },
  { id: 'intellect', ...msg.indicators.stats.intellect },
];

const cellStats = biologyStats.filter(stat => stat.id !== 'ecosystem' && stat.id !== 'intellect');
const colonyStats = biologyStats.filter(stat => stat.id !== 'intellect');

export function biologyStatsAt(route: readonly Step[], index: number) {
  const colony = route[0]?.chapter === 2 ? 5 : route.findIndex(step => step.stage === 1 && step.phase === 1);
  const neurons = route.findIndex(step => step.stage === 3 && step.phase === 0);
  if (colony < 0 || index < colony) return cellStats;
  if (neurons < 0 || index < neurons) return colonyStats;
  return biologyStats;
}

export const planetNames = msg.indicators.planetNames;
