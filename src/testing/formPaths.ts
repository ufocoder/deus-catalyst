import type { FormId } from '../game/formTraits.ts';
import { cellStrategy, creatureStrategy } from '../game/flightCheck.ts';

// Choices for ancestry, symmetry, habitat and specialization in the split campaign.
export const shapeTurns = [10, 15, 19, 24, 37, 38];
export const examples = {
  spindle: [0, '212111'],
  glider: [0, '212121'],
  flapper: [0, '212122'],
  fourWinged: [0, '212123'],
  sail: [0, '212124'],
  sixLegged: [0, '212131'],
  armoured: [0, '212133'],
  upright: [0, '212134'],
  combTail: [0, '212141'],
  fanWing: [0, '212144'],
  climber: [0, '212145'],
  rayDisc: [0, '212211'],
  spider: [0, '212244'],
  network: [0, '212311'],
  braid: [0, '212411'],
  ribbon: [0, '211111'],
  polyp: [0, '211211'],
  spiral: [0, '211311'],
  crown: [0, '211411'],
  octopus: [0, '222111'],
  wing: [0, '221111'],
  rosette: [0, '221211'],
  fan: [0, '221311'],
  webbedOctopus: [0, '122111'],
  segmented: [0, '121111'],
  jellyfish: [0, '121211'],
  bubbles: [0, '121311'],
  leaf: [3, '212111'],
  lightSail: [3, '212114'],
  balloon: [3, '212124'],
  star: [3, '212211'],
  vortex: [3, '212214'],
  amoeba: [3, '212311'],
  skyReef: [3, '212314'],
  thunder: [3, '212414'],
  halo: [3, '212215'],
  cloudWhale: [3, '233114'],
  flipper: [4, '212121'],
  lightTrap: [4, '212124'],
  iceBorer: [4, '212151'],
  crystalCrab: [4, '212152'],
  lightWeaver: [4, '212153'],
  iceSeal: [4, '211151'],
  deepSinger: [4, '211152'],
  iceWalker: [4, '211153'],
  yeti: [6, '212135'],
  kamnezvon: [0, '212245'],
  echolov: [0, '212345'],
} satisfies Record<FormId, [number, string]>;

export function formPath(code: string) {
  const path = [...cellStrategy + creatureStrategy];
  shapeTurns.forEach((turn, i) => path[turn] = code[i]);
  return path.join('');
}
