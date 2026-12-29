import { msg } from '../locales/index.ts';
import type { World } from '../world.ts';
import type { Choice } from './types.ts';

// The fourth niche is new. Existing saves keep their original anatomy.
export const newNiche = 3;
const traits = msg.locomotion;
export type Gait = keyof typeof traits;

export function movementChoice(id: Gait, home: World): Choice {
  const { label, outcome: note, why } = traits[id];
  const heavy = home.gravity >= 10;
  const effect = id === 'upright' ? { intellect: 8, mutability: -5 }
    : id === 'climber' ? { intellect: 7, ecosystem: -4 }
    : id === 'arms' || id === 'spider' ? { intellect: 6, vitality: -3 }
    : id === 'crab' || id === 'hoof' || id === 'kamnezvon' ? { vitality: 9, ecosystem: -5 }
    : id === 'sole' || id === 'sail' || id === 'echolov' ? { ecosystem: 6, mutability: -3 }
    : id === 'snake' || id === 'winged' ? { mutability: 7, ecosystem: -4 }
    : ['jet', 'jump', 'roll', 'bird'].includes(id)
      ? { mutability: 9, vitality: heavy ? -7 : -4 }
      : { vitality: heavy ? 9 : 6, mutability: -4 };
  return { label, note, why, effect };
}

export function movementNote(id: Gait) {
  return traits[id].outcome;
}
