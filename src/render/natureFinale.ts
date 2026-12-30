import { sceneMedium, type Medium } from '../game/settlements';
import { atmosphere, fronds, livingShelf } from './epilogueHabitat';
import type { Destiny } from '../game/civilizations';
import { ease, light } from './hazardLight';
import { hash } from './noise';
import { aqua, blend, blue, cool, dark, mix, renderPixels, warm, white, type Color, type PixelScene } from './pixelScene';
import { gardenLandscape } from './eternalGarden';
import { draw, planetRadius } from './planet';
import { paint } from './paint';
import { pixelBrush, type SpecimenState } from './specimen';
import type { Game } from '../game/createGame';

const { sin, cos, PI, max, abs, round } = Math;
const jade = [31, 174, 143], gold = [255, 202, 113];
type Brush = Parameters<PixelScene>[0];

// Curved blades share a vein and narrow to a tip. Depth comes from the shaded underside.
function leaf(b: Brush, x: number, y: number, dx: number, dy: number, width: number, tint: Color) {
  const size = max(1, Math.ceil(Math.hypot(dx, dy)));
  for (let j = 0; j <= size; j++) {
    const f = j / size, arc = sin(PI * f);
    const u = x + dx * f, v = y + dy * f - arc * width * 1.4;
    const rx = -dy / size * width * arc, ry = dx / size * width * arc;
    b.line(u - rx, v - ry, u + rx, v + ry, blend(dark, tint, .18 + .52 * f));
    b.line(u, v, u + rx, v + ry, dark, .45);
    b.dot(u, v, tint, .76);
    b.dot(u - rx, v - ry, tint, .47);
  }
}

function frond(b: Brush, x: number, y: number, h: number, wind: number, col: Color) {
  const tip = (f: number) => x + wind * f * f + h * .08 * sin(f * 5);
  for (let i = 1; i < h; i++) {
    const u = tip(i / h);
    b.line(u, y - i, u + 2, y - i, dark);
    b.dot(u, y - i, col);
  }
  for (let i = 0; i < 9; i++) {
    const f = .18 + .09 * i, r = h * (.34 - .23 * f);
    leaf(b, tip(f), y - f * h, (i % 2 ? -1 : 1) * r, -r * (.4 + f), r * .26, col);
  }
}

function valley(id: Destiny, medium: Medium): PixelScene {
  return b => {
    const { space, mountain, glow, glint, dot, line, oval } = b;
    const watch = id === 'watch', frost = id === 'sleep', green = id === 'living';
    const hue = watch ? [82, 59, 162] : frost ? [30, 79, 156] : green ? [43, 109, 112] : [106, 57, 134];
    const sky = medium === 'air';
    const drift = medium === 'land' ? undefined : atmosphere(b, medium, watch ? 320 : 81);
    if (!drift) {
      space(21, hue);
      glow(207, 107, 254, green ? warm : hue, green ? .85 : .7, 100);
      glow(174, 114, 196, watch || frost ? blue : [236, 98, 117], .9, 47);
      if (green || id === 'seeds') {
        glow(251, 89, 84, warm, .72);
        oval(251, 89, 16, 16, gold);
        glow(251, 89, 24, white, .6);
        for (let i = 0; i < 10; i++) line(214 + i * 4, 91 + i, 278 + i * 3, 91 + i, [209, 99, 110], .28);
      }
      mountain(105, 47, 21, [blend(dark, hue, .6), blend(hue, cool, .21), frost ? white : gold]);
      mountain(122, 34, 3, [[14, 30, 60], [45, 70, 99], cool]);
      for (let j = 0; j < 340; j++) {
        const x = hash(j, 2) * 400, y = 124 + hash(j, 7) * 38;
        line(x, y, x + hash(j, 1) * 13, y, green ? warm : cool, .04 + hash(j, 8) * .14);
      }
      mountain(144, 22, 8, [dark, [22, 59, 78], aqua]);
      for (const x of [49, 90, 313, 345]) {
        const h = 35 + hash(x, 6) * 54;
        frond(b, x, 146, h, x < 200 ? -14 : 16, blend(dark, frost ? cool : jade, .44));
      }
    } else {
      glow(200, 102, 182, green ? jade : hue, .62, 71);
      if (watch || frost) for (let y = 0; y < 180; y++)
        line(0, y, 399, y, frost ? blue : dark, .38);
      if (id === 'merge' || id === 'alliance')
        glow(200, 107, 126, id === 'merge' ? [178, 76, 222] : warm, .72, 39);
      livingShelf(b, sky, 200, 150, 128);
      for (const x of [44, 352]) {
        livingShelf(b, sky, x, 118, 45);
        frond(b, x, 118, 60, x < 200 ? 18 : -16, blend(dark, frost ? cool : jade, .58));
      }
    }
    const stars = [[116,69],[152,42],[179,72],[213,61],[239,34],[269,53],[282,84]];
    return seconds => {
      drift?.(seconds);
      if (drift) for (const x of [80, 95, 305, 320])
        fronds(b, x, 151, sky ? 33 : 53 + 15 * cos(x), seconds, sky);
      const phase = seconds * PI / 6;
      if (watch) {
        const amount = (.5 - .5 * cos(phase)) * stars.length;
        stars.forEach(([x, y], i) => {
          const lit = ease(amount - i + 1);
          if (i) {
            const [u,v] = stars[i - 1];
            line(u, v, mix(u,x,lit), mix(v,y,lit), cool, .46);
          }
          glint(x, y, i === 4 ? warm : cool, .4 + lit * .96);
          glow(x, y, 14, i === 4 ? warm : cool, .36 * lit);
        });
      } else if (frost) {
        const dawn = .5 - .5 * cos(phase);
        glow(200, 67, 144, warm, .42 * dawn, 37);
        for (let i = 0; i < 80; i++) {
          const x = hash(i, 2) * 400 + seconds * 2 % 400;
          const y = (hash(i, 8) * 180 + seconds * (3 + i % 4)) % 180;
          dot((x + 400 + 6 * sin(y * .1 + i)) % 400, y, white, .7 - .46 * dawn);
        }
      } else if (green) {
        for (let i = 0; i < 13; i++) {
          const x = 89 + i * 18;
          const scale = .54 - .46 * cos(phase - i * .24);
          const height = 14 + (23 + hash(i, 8) * 44) * scale;
          frond(b, x, 151 + 5 * sin(i), height, 7 * sin(i + phase), blend(jade, aqua, scale * .28));
        }
      } else if (id === 'garden') {
        for (let i = 0; i < 17; i++) {
          const h = 16 + hash(i, 2) * 55;
          const x = 89 + i * 14, sway = 8 * sin(phase + i);
          const y = 151 - h, bloom = 2 + 5 * ease((seconds - i * .17) / 4);
          const tint = i % 2 ? [245, 106, 170] : gold;
          frond(b, x, 151, h, sway, jade);
          const tip = x + sway + h * .08 * sin(5);
          for (let k = 0; k < 7; k++) {
            const a = k * 2 * PI / 7 + .25 * sin(phase + i);
            leaf(b, tip, y, bloom * cos(a), bloom * sin(a), bloom * .25, tint);
          }
          glow(tip, y, 15, tint, .52);
          dot(tip, y, white);
        }
      } else if (id === 'seeds') {
        // A sparse procession of buoyant capsules. Filaments bend with the current.
        for (let i = 0; i < 7; i++) {
          const f = (seconds * .057 + i / 7) % 1;
          const x = 40 + f * 320, y = 132 - 90 * f + 15 * sin(phase + i * 2);
          const r = i % 3 === 0 ? 6 : 3;
          for (let j = -2; j <= 2; j++) {
            for (let k = 0; k < r * 5; k++) {
              const u = k / (5 * r);
              dot(x - k, y + k * .44 + j * r * u + 2 * sin(u * 5 + phase) * u, aqua, .77 * (1 - u));
            }
          }
          glow(x, y, r * 4, aqua, .48);
          oval(x, y, r, r, [30, 127, 144]);
          oval(x + 1, y - 1, r * .82, r * .82, aqua);
          oval(x, y, r * .6, r * .6, [53, 78, 118]);
          glint(x, y, gold, r * .2);
        }
      }
    };
  };
}

export function natureFinale(c: CanvasRenderingContext2D, g: Game, id: Destiny) {
  const home = g.planet(), chemistry = g.decisions(), stats = g.stats(), life = g.surface();
  const { dot } = pixelBrush(c);
  if (id === 'planetMind') {
    const radius = planetRadius(home, 400, 180, true);
    return (t: number) => {
      draw(c, 400, 180, chemistry, stats, 'biosphere', home, false, [], t * .045, 1, false, true, undefined, undefined, life);
      // A single wave of recognition travels around the player's actual planet.
      for (let i = 0; i < 11; i++) {
        const f = (i + 1) / 12;
        const x = 200 + radius * (2 * f - 1), y = 90 + radius * sin(f * 7) * .3;
        const energy = max(0, cos(t * PI / 4 - f * 4)) ** 6;
        light(c, x, y, 4 + 19 * energy, '#5affdd', .36 + .64 * energy);
        dot(x, y, energy > .4 ? 1 : 0, '#eaffff');
      }
    };
  }
  const medium = sceneMedium(g.origin(), g.biology());
  if (id === 'garden' && medium === 'land') return renderPixels(c, gardenLandscape(false));
  const backdrop = renderPixels(c, valley(id, medium));
  if (id === 'living' || id === 'seeds' || id === 'garden') return backdrop;
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 180;
  const ctx = sprite.getContext('2d')!;
  const state: SpecimenState = { home, chemistry, biology: g.biology(), kind: 'creature',
    title: '', solitary: true, stage: 10, phase: 4, intellect: stats.intellect };
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'medium';
  function actor(x: number, y: number, size: number, flip = false) {
    c.save();
    c.translate(x, y);
    if (flip) c.scale(-1, 1);
    c.drawImage(sprite, -size / 2, -size / 2, size, size);
    c.restore();
  }
  return (t: number) => {
    backdrop(t);
    const phase = t * PI / 6, dawn = .5 - .5 * cos(phase);
    paint(ctx, state, id === 'sleep' ? t * .25 : t, true);
    if (id === 'watch') {
      actor(158, 118, 80);
      actor(207, 126, 48, true);
    } else if (id === 'sleep') {
      for (const x of [109, 200, 291]) {
        const y = x === 200 ? 107 : 119;
        const size = x === 200 ? 112 : 80;
        const center = y - dawn * 5;
        const pulse = dawn * (.65 + .35 * sin(t * 3 - Math.abs(x - 200) / 39));
        const shadow = c.createRadialGradient(x, center, 0, x, center, size * .64);
        shadow.addColorStop(0, '#04122cee');
        shadow.addColorStop(1, '#04122c00');
        c.fillStyle = shadow;
        c.fillRect(x - size, center - size, size * 2, size * 2);
        light(c, x, center, size * .53, '#52deff', pulse * .32);
        actor(x, center, size);
        light(c, x, center, 9, '#ffa96b', pulse * .46);
      }
    } else {
      const separation = id === 'merge' ? 56 - 31 * dawn : 54;
      actor(200 - separation, 101, 132);
      if (id === 'merge') actor(200 + separation, 101, 132, true);
      else {
        // A smaller partner with an amber, ribbed bell and trailing cilia.
        const x = 247, y = round(91 + 5 * sin(t));
        for (let j = -4; j <= 4; j++) for (let k = 0; k < 27 - abs(j) * 3; k++)
          dot(x + j * 4 + sin(k * .24 + t + j) * 3, y + k, 0, k % 5 ? '#e38a71' : '#ffe3a2');
        for (let j = -23; j <= 23; j++) {
          const h = Math.sqrt(1 - (j / 23) ** 2);
          const rim = y + 2 * cos(j * .66);
          for (let k = 0; k < 21 * h; k++) dot(x + j, rim - k, 0,
            k > 18 * h ? '#ffecb3' : k > 12 * h ? '#fbac6d' : cos(j * .66) > .3 ? '#cd684e' : '#813463');
        }
        light(c, x, y - 7, 29, '#ff863d', .56);
      }
      const beat = id === 'merge' ? dawn : .5 + .5 * sin(phase * 2);
      light(c, mix(200 - separation, 200 + separation, beat), 102, 14, '#ffe6ad', .76);
      if (id === 'merge') light(c, 200, 108, 38, '#7bffe2', .67 * dawn ** 3);
    }
  };
}
