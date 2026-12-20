import type { msg } from '../locales/index.ts';
import { competitionTurn } from './cellProfile.ts';
import type { AftermathScene } from './aftermath.ts';
import type { LostCity } from '../render/incident';

export type DefeatScene = keyof typeof msg.defeatScenes;

// Keep the disaster itself for impacts, infections and stellar explosions.
export function biologicalDefeat(chapter: number, turn: number, art?: AftermathScene): DefeatScene | undefined {
  if (!art || !['rupture', 'leak', 'starvation', 'energy', 'extinction', 'famine', 'fragments'].includes(art)) return;
  if (chapter === 1) return turn >= 16 ? 'membrane' : undefined;
  if (chapter === 2) return turn < competitionTurn ? 'membrane' : 'colony';
  if (chapter === 3 || chapter === 4) return 'last';
}

export function projectDefeat({ society, incident }: LostCity): DefeatScene | undefined {
  if (incident === 'signal') return 'signal';
  if (incident !== 'war' && society.levels[2] === 0) return 'ruins';
}
