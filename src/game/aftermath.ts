import { msg } from '../locales/index.ts';
import type { Stat, Step } from './types.ts';

export const captions = msg.aftermath;
export type AftermathScene = keyof typeof captions;

export function loss(art: AftermathScene, reason: string, ...critical: Stat[]) {
  return { art, reason, critical };
}

export function populationScene(step: Pick<Step, 'stage' | 'phase' | 'era'>, fallback: AftermathScene): AftermathScene {
  if (step.era === 'comet') return 'impact';
  if (step.era === 'radiation' || step.era === 'eruption') return step.era;
  if (step.stage === 8 && step.phase === 3) return 'infection';
  if (step.stage === 8 && step.phase === 0) return 'climate';
  if (step.stage === 8 && step.phase === 1) return 'famine';
  return fallback;
}

const depleted: Record<Stat, AftermathScene> = {
  energy: 'energy', concentration: 'dilute', complexity: 'fragments', stability: 'fragments',
  ecosystem: 'famine', vitality: 'extinction', mutability: 'extinction', intellect: 'extinction',
};

export function depletionScene(id: Stat, step: Step, stress: boolean): AftermathScene {
  if (stress && id === 'stability') return 'radiation';
  if (id === 'stability' && (step.scene === 'cell' || step.scene === 'lineage')) return 'rupture';
  return populationScene(step, depleted[id]);
}

export function cloudScene(cause: AftermathScene): AftermathScene {
  if (cause === 'famine') return 'cloudFamine';
  if (cause === 'eruption' || cause === 'climate') return 'storm';
  return cause;
}
