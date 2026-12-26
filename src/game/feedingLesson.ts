import { msg } from '../locales/index.ts';
import { iceForm, creatureForm, creatureHabitat, gait } from '../morphology.ts';
import type { World } from '../world.ts';

export type FeedingLesson = keyof typeof msg.biology.observation.methods;

// Select from the visible adult anatomy, including specializations that replace the original body.
export function feedingLesson(home: World, biology: readonly number[]): FeedingLesson {
  const shape = creatureForm(home, biology);
  const env = creatureHabitat(home, biology);
  const mode = gait(home, biology);
  const f = msg.forms;
  if (
    mode === 'winged' ||
    shape === f.fourWinged ||
    shape === f.flapper ||
    shape === f.glider ||
    (env === 'air' && shape === f.wing)
  )
    return 'gust';
  if (shape === f.iceWalker) return 'stone';
  if (shape === f.crystalCrab) return 'shell';
  if (shape === f.lightWeaver) return 'net';
  if (shape === f.deepSinger) return 'filter';
  if (shape === f.cloudWhale || shape === f.halo) return 'filter';
  if (env === 'water' && (shape === f.octopus || shape === f.webbedOctopus)) return 'shell';
  if (shape === f.upright || shape === f.yeti || mode === 'upright' || shape === f.climber) return 'stone';
  if (shape === f.fanWing) return 'peck';
  if (env === 'land' && (shape === f.sixLegged || shape === f.armoured)) return 'bite';
  if (shape === f.jellyfish || shape === f.thunder || shape === f.balloon) return 'tendrils';
  if (shape === f.lightTrap || shape === f.network || shape === f.polyp || shape === f.skyReef || shape === f.fan) return 'net';
  if (shape === f.star || shape === f.rayDisc || shape === f.crown || shape === f.rosette) return 'rays';
  if (shape === f.bubbles || shape === f.amoeba) return 'absorb';
  return env === 'land' ? 'nudge' : 'current';
}

export function feedingExample(home: World, biology: readonly number[]) {
  const id = iceForm(home, biology);
  if (id) return msg.iceLineage[id].lesson;
  return msg.biology.observation.methods[feedingLesson(home, biology)];
}
