import type { System } from '../world.ts';
import { ease } from './hazardLight.ts';
import { hash, noise } from './noise.ts';
import { blend, clamp, mix, renderPixels, warm, white, type Color } from './pixelScene.ts';

export const mergerDuration = 4;
export type Merger = NonNullable<System['merger']>;

export function drawMerger(ctx: CanvasRenderingContext2D, { incoming, survivor }: Merger) {
  const { abs, sin, cos, sqrt, exp, round } = Math;
  const seed = incoming.phase + survivor.phase * 3;
  const left = 31 + survivor.power * 3, right = 26 + incoming.power * 3;
  const combined = Math.cbrt(left ** 3 + right ** 3);
  const cinder = [255, 78, 28];
  return renderPixels(ctx, b => {
    b.space(seed, [66, 50, 105]);
    b.glint(88, 52, [165, 202, 255], .8);
    b.glint(300, 128, warm, .65);

    // Sample a fixed crust on the sphere. The same faults light up as the shock travels.
    function rock(cx: number, cy: number, radius: number, phase: number, sunlit: Color, heat: number) {
      const r = round(radius);
      b.glow(cx, cy, r * 1.8, heat ? cinder : sunlit, .32 + heat);
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        const x = i / r, y = j / r, depth = 1 - x * x - y * y;
        if (depth < 0) continue;
        const z = sqrt(depth), u = x * 4 + phase + z, v = y * 4 - phase;
        const land = noise(u, v) + .32 * noise(3 * u, 3 * v) + .1 * hash(i, j);
        const light = clamp(.31 * z - .63 * x - .67 * y + .24 * (land - .5));
        const rim = exp(-z * 6);
        const stone = blend([28, 20, 43], sunlit, round(light * 7) / 7);
        const fault = abs(land - .69);
        const hot = clamp(heat * (1.2 - fault * 3 + rim));
        const lava = blend(cinder, white, clamp((hot - .68) * 3));
        b.dot(cx + i, cy + j, blend(stone, lava, hot));
        if (rim > .08) b.dot(cx + i, cy + j, white, rim * (.16 + .6 * light));
      }
    }

    return time => {
      const t = time - 1.45;
      const gap = 48 * (1 - (time / 1.45) ** 1.6);
      const join = ease(t / .83);
      const flare = ease(t / .18) * (1 - ease((t - .32) / .77));
      const heat = ease(t / .55) * (1 - .54 * ease((t - .7) / 1.8));
      const offset = (r: number) => t < 0 ? r + gap : r * (1 - join);
      const a = offset(left), d = offset(right);
      rock(200 - a * .96, 90 + a * .28, mix(left, combined, join), survivor.phase, [236, 148, 101], heat);
      if (join < 1)
        rock(200 + d * .96, 90 - d * .28, right * (1 - join * .75), incoming.phase, [182, 161, 168], flare);
      if (t <= 0) return;

      // Two fans of ejecta bend away from the contact point, fading into the dust.
      for (let i = 0; i < 180; i++) {
        const angle = hash(i, seed) * 2.4 - .9 + (i % 2) * Math.PI;
        const travel = (35 + hash(seed, i) * 150) * Math.log1p(t * 2.5);
        const x = 200 + sin(angle) * travel, y = 90 + cos(angle) * travel + 16 * t * t;
        const power = 1 - ease((t - .24) / (.5 + hash(i, 8) * 1.9));
        if (power <= 0) continue;
        b.line(x, y, x - sin(angle) * 5, y - cos(angle) * 5, cinder, .55 * power);
        b.dot(x, y, white, power);
        if (i % 4 === 0) b.glow(x, y, 7, warm, .75 * power);
      }
      b.glow(200, 90, 158, cinder, 2.2 * flare);
      b.glow(200, 90, 84, white, 3 * flare);
      b.glow(200, 90, 190, warm, 2 * flare, 6);
    };
  });
}
