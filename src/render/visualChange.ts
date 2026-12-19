import type { PlanetLife } from '../game/planetLife';
import { animationSubject } from '../game/observation';
import type { Chemistry, Era, View } from '../game/types';
import type { System } from '../world';
import type { SpecimenState } from './specimen';
import { draw } from './planet';
import { paint } from './paint';

export type AppearanceFrame = {
  subject: View;
  world: System;
  life?: PlanetLife;
  stats: Chemistry;
  era: Era;
  specimen: SpecimenState;
};

// Compare the same rotation and pose. Idle motion and orbiting moons are not evolution.
function pixels(frame: AppearanceFrame, planet: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = planet ? 80 : 180;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  if (planet) {
    draw(ctx, 80, 80, frame.specimen.chemistry, frame.stats, frame.era, frame.world, false, [], 0, 1, false, true, undefined, undefined, frame.life);
  } else {
    paint(ctx, frame.specimen, 0, true);
  }
  return new Uint32Array(ctx.getImageData(0, 0, canvas.width, canvas.height).data.buffer);
}

export function visualChange(before: AppearanceFrame, after: AppearanceFrame): View | undefined {
  // The first cell appears before a life-stage view exists in the chemistry episode.
  if (before.subject === 'planet' && after.subject === 'cell' && after.era === 'origins') return 'cell';
  const target = animationSubject(before.subject, after.specimen.kind, after.era);
  if (!target || before.era === 'radiation' || before.era === 'eruption' || before.era === 'comet') return;
  if (target !== 'planet' && before.specimen.kind !== after.specimen.kind) return target;
  const a = pixels(before, target === 'planet');
  const b = pixels(after, target === 'planet');
  if (a.some((pixel, i) => pixel !== b[i])) return target;
}
