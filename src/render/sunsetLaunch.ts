import type { PerformanceScene } from './epilogueStage.ts';
import { gold } from './epilogueStage.ts';
import { flightMoons, type FlightSky } from './flightMoons.ts';
import { ease } from './hazardLight.ts';
import { hash } from './noise.ts';
import { cool, dark, warm, white } from './pixelScene.ts';

const { sin, round } = Math;
const pad = 171, base = 136;

// Cool the upper sky once, keeping the sun, bright stars and horizon warm.
function twilight(data: Uint8ClampedArray, width: number) {
  const horizon = 90;
  for (let y = 0; y < horizon; y++) {
    const night = ease((horizon - y) / 70);
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const shade = night * (1 - ease((data[i + 1] - 20) / 55));
      data[i] *= 1 - .95 * shade;
      data[i + 1] += 6 * shade;
      data[i + 2] += 14 * shade;
    }
  }
}

export function sunsetLaunch(image: HTMLImageElement, world: FlightSky): PerformanceScene {
  return cast => b => {
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 180;
    const c = canvas.getContext('2d')!;
    c.drawImage(image, 0, -34, 400, 225);
    b.data.set(c.getImageData(0, 0, 400, 180).data);
    twilight(b.data, canvas.width);
    for (const moon of flightMoons(world, 'orbit')) {
      b.pebble(moon.x, moon.y, moon.radius, moon.x < pad ? 1 : -1, moon.icy);
    }
    const actor = cast(b);
    return t => {
      const burn = ease((t - .45) / .95);
      const lift = Math.max(0, t - 1.3);
      const y = base - round(2.94 * lift ** 2);
      const flare = burn * (1 - ease((t - 1.6) / 4));
      // Broken reflections across the bay and the warning light on the tower.
      b.glow(177, 126, 4, warm, .45 + .4 * sin(t * 5));
      for (let i = 0; i < 75; i++) {
        const row = 142 + 31 * hash(i, 2);
        const x = pad + 55 * hash(i, 3) - 13 + 2 * sin(i + t * 1.3);
        b.box(x, row, 1 + 6 * hash(i, 5), 1, gold, (.2 + flare * .3) * (.5 + .5 * sin(i + t * 3)));
      }
      for (let i = 0; i < 55; i++) {
        const age = (t - .55 - hash(i, 1) * 2.4) / 4;
        if (age <= 0 || age >= 1) continue;
        const x = pad + (i % 2 ? 1 : -1) * (4 + 39 * hash(i, 4)) * age;
        const r = 1 + 6 * age;
        b.oval(x, base - age * 10 * hash(i, 7), r * 1.5, r * .68,
          i % 3 ? [255, 179, 127] : [228, 129, 126], .72 * (1 - age));
      }
      b.glow(pad, base, 27, warm, flare);
      for (let j = 0; j < base - y; j++) {
        const x = pad + sin(j * .17 + t) * j * .015;
        const r = 1 + j * .045;
        b.line(x - r, y + j, x + r, y + j, [244, 139, 89], .68 - .004 * j);
        b.line(x - r, y + j, x, y + j, white, .65 - .005 * j);
      }
      const flame = burn * (9 + 1.6 * sin(t * 24));
      b.glow(pad, y + 3, 10, warm, burn);
      b.line(pad, y, pad, y + flame, white, burn);
      b.glow(pad, y + 1, 4, white, burn);
      b.line(pad, y - 14, pad, y, dark);
      b.box(pad - 1, y - 11, 3, 11, dark);
      b.line(pad - 1, y - 11, pad - 1, y - 5, cool, .55 * ease((60 - y) / 40));
      b.line(pad + 1, y - 10, pad + 1, y - 4, gold);
      for (const side of [-1, 1]) b.line(pad + side, y - 4, pad + side * 3, y, dark);
      const pose = { flip: true, backView: true, tint: [255, 68, 51], light: [255, 157 + 48 * flare, 111] };
      actor(t, 308, 169, 86, pose);
      // Follow the rocket on a short arc around the child's shoulder.
      const angle = Math.atan2(y - 7 - 150, pad - 262);
      actor(t + .3, 268, 169, 48, {
        ...pose,
        target: [262 + 9 * Math.cos(angle), 150 + 9 * sin(angle)],
      });
    };
  };
}
