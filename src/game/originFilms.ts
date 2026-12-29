import type { World } from '../world.ts';
import { msg } from '../locales/index.ts';

export const originSeconds = { ocean: 6, reactions: 4.5, chains: 4.5, shell: 4.5, division: 4.5, birth: 6 };
export type OriginFilm = keyof typeof originSeconds;
export function isOriginFilm(scene: string): scene is OriginFilm {
  return Object.hasOwn(originSeconds, scene);
}

// Call only after a successful turn. The last choice can also be deliberate inaction.
export function originFilm(kind: World['kind'], choices: readonly number[]): OriginFilm | 'organic' | undefined {
  switch (choices.length) {
    case 3: return kind === 'rocky' ? 'ocean' : undefined;
    case 5: return 'organic';
    case 6: return 'reactions';
    case 11: return 'chains';
    case 16: return [0, 1].includes(choices[15]) ? 'shell' : undefined;
    case 19: return [0, 2].includes(choices[18]) ? 'division' : undefined;
    case 25: return 'birth';
  }
}

export function originCaption(scene: OriginFilm, choices: readonly number[]) {
  const text = msg.transitions.origins;
  if (scene === 'ocean' && choices[2] === 2) return text.lakes;
  if (scene === 'shell' && choices[15] === 1) return text.mineral;
  if (scene === 'division' && choices[18] === 2) return text.fragments;
  return text[scene];
}
