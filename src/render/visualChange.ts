import type { Chemistry, Era, View } from '../game/types';
import type { System } from '../world';
import type { SpecimenState } from './specimen';
import { draw } from './planet';
import { paint } from './paint';

export type AppearanceFrame = {
  subject: View;
  world: System;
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
    draw(ctx, 80, 80, frame.specimen.chemistry, frame.stats, frame.era, frame.world, false, [], 0, 1, false, true);
  } else {
    paint(ctx, frame.specimen, 0, true);
  }
  return new Uint32Array(ctx.getImageData(0, 0, canvas.width, canvas.height).data.buffer);
}

export function visualChange(before: AppearanceFrame, after: AppearanceFrame): View | undefined {
  const planet = after.subject === 'planet';
  if (!planet && before.subject !== after.subject) return after.subject;
  if (planet && after.era === 'comet') return 'planet';
  const a = pixels(before, planet);
  const b = pixels(after, planet);
  if (a.some((pixel, i) => pixel !== b[i])) return after.subject;
}
