import type { FormId } from '../game/formTraits.ts';
import type { Brush, Cast } from './epilogueStage.ts';
import { ease } from './hazardLight.ts';
import { blend, white, warm, type Color, type Point } from './pixelScene.ts';

const { sin, cos, PI, round, abs, ceil } = Math;
export const sailColors = {
  coil: [170, 140, 255],
  orbit: [255, 164, 87],
  crystal: [118, 209, 255],
  streamers: [87, 220, 199],
  fins: [108, 183, 255],
  kite: [249, 121, 98],
};
type Style = keyof typeof sailColors;
export const adaptations: Partial<Record<FormId, Style>> = {
  spiral: 'coil', vortex: 'coil',
  kamnezvon: 'crystal', echolov: 'orbit',
  halo: 'orbit', rayDisc: 'orbit', bubbles: 'orbit',
  iceWalker: 'crystal', iceBorer: 'crystal', lightWeaver: 'crystal', crystalCrab: 'crystal', yeti: 'crystal',
  deepSinger: 'streamers', ribbon: 'streamers', thunder: 'streamers', combTail: 'streamers',
  iceSeal: 'fins', flipper: 'fins', cloudWhale: 'fins', spindle: 'fins',
  sail: 'kite', lightSail: 'kite', balloon: 'kite', skyReef: 'kite', lightTrap: 'kite',
};

// With a known lineage the silhouette itself is the sail. Never paint a
// second membrane across it. Old scenes without an actor use the fallback.
export function livingSail(b: Brush, actor: ReturnType<Cast>, tint: Color, scale: number) {
  return (x: number, y: number, r: number, t: number, young = false) => {
    const light = young ? [255, 207, 110] : tint;
    const size = round(r * scale * (young ? .68 + .32 * ease(t / 5) : 1));
    b.glow(x, y, size * .72, light, .21);
    actor(t, x, y, size, { floating: true, light });
  };
}

// Each membrane grows from the body. Sample continuous ribs in screen pixels
// so the folds stay connected even on the smallest member of the family.
export function stellarSprite(style: Style, b: Brush, actor?: ReturnType<Cast>) {
  if (actor) return livingSail(b, actor, sailColors[style], 2.04);
  return (x: number, y: number, r: number, t: number, young: boolean) => {
    const open = young ? .26 + .74 * ease(t / 5) : .98 + .02 * sin(t);
    const tint: Color = young ? warm : sailColors[style];
    const rim = blend(tint, white, .62);
    const span = r * open;
    const point = (u: number, v: number): Point => [x + span * u, y + span * v];
    b.glow(x, y, r * 1.25, tint, .23);
    function film(curve: (u: number, v: number) => Point, ribs: number, length = 1.5) {
      const n = ceil(span * length * 1.5);
      let left = curve(0, -1), right = curve(0, 1);
      for (let i = 1; i <= n; i++) {
        const u = i / n;
        const a = curve(u, -1), z = curve(u, 1);
        const fold = .5 + .5 * cos(u * ribs * 2 * PI);
        const pulse = .5 + .5 * sin(u * 7 - t * 1.3);
        b.line(...a, ...z, tint, .07 + .19 * fold + .12 * pulse);
        if (Math.floor(u * ribs) !== Math.floor((i - 1) * ribs / n)) b.line(...a, ...z, rim, .53);
        b.line(...left, ...a, rim, .88);
        b.line(...right, ...z, tint, .84);
        left = a;
        right = z;
      }
    }
    if (style === 'orbit') {
      // Two open crescents grow out of the flanks, leaving the poles free.
      for (const side of [-1, 1]) {
        film((u, v) => {
          const a = (u - .5) * 2.45;
          const radius = .86 + .21 * v * sin(PI * u) + .05 * sin(t + a);
          return point(side * radius * cos(a), .92 * sin(a));
        }, 7, 2.5);
        for (const sign of [-1, 1])
          b.line(x, y, ...point(side * .68, sign * .38), rim, .56);
      }
    } else if (style === 'coil') {
      const arc = (u: number, v: number) => {
        const a = .12 * sin(t) + u * PI * 2.45;
        const radius = .14 + .97 * u + .18 * v * sin(PI * u);
        return point(cos(a) * radius, sin(a) * radius * .96);
      };
      film(arc, 18, 7);
      const tip = arc(1, 0);
      b.glow(...tip, r * .19, rim, .8);
      b.glint(...tip, white, r / 62);
    } else if (style === 'crystal') {
      for (let i = 0; i < 8; i++) {
        const a = PI * (.125 + i / 4) + .05 * sin(t * .6);
        film((u, v) => {
          const d = u * (i % 2 ? .89 : 1.12);
          const w = v * .22 * (1 - abs(u - .67) / (u < .67 ? .67 : .33));
          return point(d * cos(a) - w * sin(a), d * sin(a) + w * cos(a));
        }, 3);
      }
    } else if (style === 'streamers') {
      for (let i = -1; i <= 1; i++)
        film((u, v) => point(-1.48 * u, u * (.56 * i + .16 * sin(7 * u - 1.4 * t + i)) +
          .12 * v * sin(PI * u)), 6, 2);
    } else {
      for (const side of [-1, 1]) {
        if (style === 'kite') {
          film((u, v) => point(side * u * (.92 + .06 * sin(t)), -.87 * u +
            .45 * (v - .32) * sin(PI * u) + .09 * u * sin(4 * u - t)), 7);
        } else {
          for (const sign of [-1, 1])
            film((u, v) => point(side * u * (1.13 - .18 * sign),
              sign * (.65 * u + .26 * (1 + v) * sin(PI * u)) + .07 * u * sin(t + 4 * u)), 5);
        }
      }
    }
  };
}
