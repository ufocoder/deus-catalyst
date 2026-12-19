import { msg, formatText } from '../locales/index.ts';
import type { AftermathScene } from './aftermath';

const tips: Partial<Record<AftermathScene, string>> = {
  energy: msg.retryAdvice.energy,
  heat: msg.retryAdvice.heat,
  fragments: msg.retryAdvice.fragments,
  radiation: msg.retryAdvice.radiation,
  dilute: msg.retryAdvice.dilute,
  ice: msg.retryAdvice.ice,
  vapor: msg.retryAdvice.vapor,
  frost: msg.retryAdvice.frost,
  starvation: msg.retryAdvice.starvation,
  mutation: msg.retryAdvice.mutation,
  uniform: msg.retryAdvice.uniform,
  rupture: msg.retryAdvice.rupture,
  famine: msg.retryAdvice.famine,
  infection: msg.retryAdvice.infection,
};

export function retryAdvice(art: AftermathScene | undefined, episode: number, step: number, alternative?: string) {
  if (art === 'vapor' && step === 1)
    return msg.retryAdvice.updraft;
  if (alternative) return formatText(msg.retryAdvice.alternative, { alternative });
  return (art && tips[art]) ?? (episode === 1
    ? msg.retryAdvice.chemistry
    : msg.retryAdvice.evolution);
}
