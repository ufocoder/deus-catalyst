import { evolvedForm } from '../game/formTraits.ts';
import { adaptations, livingSail, stellarSprite } from './stellarSails.ts';
import type { Cast } from './epilogueStage.ts';
import { solarSails as octopus, sailingOctopod } from './octopods.ts';
import { msg } from '../locales/index.ts';
import { creatureForm, forms } from '../morphology.ts';
import type { World } from '../world.ts';
import { hash, noise } from './noise.ts';
import { tau } from './specimen.ts';
import {
  type Color,
  field,
  mix,
  type Point,
  type PixelScene,
  blend,
  clamp,
  white,
  warm,
  aqua,
  dark,
} from './pixelScene.ts';
import { ease } from './hazardLight.ts';
type Brush = Parameters<PixelScene>[0];
const { round, cos, sin, PI, sqrt, max } = Math;
function rosetteSprite(brush: Brush, actor?: ReturnType<Cast>) {
  if (actor) return livingSail(brush, actor, [152, 247, 255], 1.62);
  const { dot, line, glow, glint } = brush;
  return function (cx: number, cy: number, r: number, t: number, young: boolean) {
    const rim = young ? [255, 224, 132] : [152, 247, 255],
      base = young ? [166, 55, 46] : [66, 55, 150];
    const scale = young ? 0.32 + 0.68 * ease(t / 5) : 0.975 + 0.025 * sin(t);
    const a = t * 0.064 + (young ? 0.6 : 0);
    const p = (angle: number, d: number): Point => [cx + cos(angle) * d * r, cy + sin(angle) * d * r * 0.82];
    glow(cx, cy, r * 1.44, young ? warm : [135, 94, 249], 0.3);
    for (let i = 0; i < 6; i++) {
      let phi = a + (i * tau) / 6;
      const reach = scale * (0.95 + 0.045 * sin(t * 0.71 + i * 1.05));
      for (let j = 0; j <= r * 1.6; j++) {
        const u = j / (1.6 * r),
          d = 0.13 + reach * 0.86 * u;
        const breadth = 0.46 * sqrt(max(0, 1 - u * u)) * (1 - 0.18 * u) * scale;
        let b = phi + 0.21 * u * u;
        for (let k = -22; k <= 22; k++) {
          const v = k / 22,
            light = 0.26 + 0.21 * cos(7 * v) + 0.2 * u + 0.14 * sin(14 * u - t + i);
          dot(...p(b + breadth * v, d), blend(base, rim, clamp(light)), 0.83);
        }
        for (const k of [-1, -0.53, 0, 0.53, 1])
          dot(...p(b + breadth * k, d), k === 0 ? white : rim, k === 0 ? 0.97 : 0.74);
      }
      const tip = p(phi + 0.21, reach * 0.86 + 0.13);
      glow(...tip, r * 0.19, rim, 0.52 + 0.33 * cos(t + i));
      dot(...tip, white);
    }
    for (let j = 0; j < 120; j++) {
      line(...p((j * tau) / 120, 0), ...p((j * tau) / 120, 0.215), dark);
      dot(...p((j * tau) / 120, 0.23), rim);
    }
    for (let j = 0; j < 6; j++) dot(...p(a + (j * tau) / 6, 0.14), warm);
    glint(cx, cy, young ? warm : aqua, r / 30);
  };
}
const rosette = (brush: Brush, cast?: Cast) => {
  const { space, globe, sun } = brush;
  const animal = rosetteSprite(brush, cast?.(brush));
  space(22, [84, 42, 101]);
  const earth = globe(109, 0.79, -0.56, -0.44, -0.16);
  sun(330, 40, 0.7, 0.81);
  return (t: number) => {
    earth(330, 226, t * 0.32);
    animal(116 + 4 * cos(t * 0.26), 73 + 3 * sin(t * 0.4), 38, t + 2, false);
    animal(251 + 3 * sin(t * 0.4), 82 + 4 * cos(t * 0.33), 67, t, false);
    animal(163 + 3 * sin(t * 0.27), 123 - 5 * ease(t / 5), 28, t, true);
  };
};
function wanderersSprite(brush: Brush, actor?: ReturnType<Cast>) {
  if (actor) return livingSail(brush, actor, [111, 255, 221], 99);
  const { dot, line, glow } = brush;
  return function (cx: number, cy: number, size: number, t: number, baby: boolean) {
    const spread = baby ? 0.21 + 0.79 * ease(t / 6) : 0.9 + 0.06 * sin(t * 0.64);
    const edge = baby ? [255, 207, 110] : [111, 255, 221],
      body = baby ? [198, 81, 56] : [22, 108, 151];
    const point = (x: number, y: number): Point => [cx + size * (x + y * 0.22), cy + size * (y - x * 0.22)];
    const stroke = (x: number, y: number, a: number, b: number, c: Color, p = 1) =>
      line(...point(x, y), ...point(a, b), c, p);
    glow(cx, cy, 57 * size, edge, 0.17);
    for (const sign of [-1, 1]) {
      const wing = (u: number, v: number) => {
        const reach = spread * (42 + 2.6 * sin(t * 0.77 + u * 3));
        const lead = 20 - 25 * u - 17 * u ** 3 + 6 * sin(u * PI);
        const tail = mix(-26 + 11 * sin(PI * u) - 8 * u ** 3 - 3 * cos(PI * 5 * u), lead, u ** 5);
        const x = mix(lead, tail, v) + sin(PI * u) * sin(t * 0.82 + v * 1.8) * 3;
        const y = sign * (3 + reach * u * (1 - 0.18 * v * (1 - u)) + 2 * sin(u * PI) * sin(t * 0.68 + u * 3));
        return point(x, y);
      };
      for (let i = 0; i < 70 * size; i++) {
        const u = i / (70 * size);
        for (let j = 0; j < 50 * size; j++) {
          const v = j / (50 * size),
            shine = 0.08 + 0.27 * sin(PI * u) + 0.13 * sin(26 * u + 3 * v - t * 0.62);
          dot(...wing(u, v), blend(body, edge, shine), 0.82);
        }
      }
      for (let k = 0; k <= 7; k++) {
        let prev = wing(0, 0);
        for (let i = 1; i <= 53; i++) {
          let u = i / 53,
            v = (k / 7) * u ** 0.68;
          let w = wing(u, v);
          line(...prev, ...w, k === 0 ? white : edge, k === 0 ? 0.85 : 0.57);
          prev = w;
        }
        const a = wing(1, k / 7);
        dot(...a, white);
      }
      for (let i = 0; i < 9; i++) dot(...wing(0.15 + i * 0.092, 0.22), white, 0.88);
      for (let k = 0; k < 3; k++) {
        let prev = point(-14, sign * 3);
        for (let i = 1; i <= 47; i++) {
          const u = i / 47,
            v = point(-14 - u * (48 - 7 * k), sign * (3 + u * k * 5) + u * 4 * sin(u * 6 + t * 0.8 + k));
          line(...prev, ...v, k === 0 ? edge : body, 1 - 0.6 * u);
          prev = v;
        }
      }
      stroke(17, sign * 2, 25, sign * 6, edge);
      stroke(25, sign * 6, 33, sign * 5, white, 0.84);
    }
    for (let i = -23; i <= 22; i++) {
      const h = round(6 * sqrt(max(0, 1 - (i / 23) ** 2)));
      stroke(i, -h, i, h, dark);
      stroke(i, -h, i, -h * 0.42, body);
      dot(...point(i, -h), edge, 0.82);
    }
    for (let i = -17; i < 13; i += 4) stroke(i, -2, i + 1, 1, edge, 0.65 + 0.3 * sin(t + i));
    glow(...point(12, -2), 5 * size, edge, 0.83);
    stroke(12, -2, 15, -2, white);
  };
}
const wanderers = (brush: Brush, cast?: Cast) => {
  const { space, globe, sun } = brush;
  const animal = wanderersSprite(brush, cast?.(brush));
  space(5, [54, 57, 113]);
  const earth = globe(115, 0.69, -0.61, -0.37, 0.28);
  sun(207, 32, 0.59, 0.78);
  return (t: number) => {
    earth(62, 212, t * 0.46);
    animal(126 + 4 * sin(t * 0.25), 74 + 3 * sin(t * 0.5), 0.69, t + 2, false);
    animal(265 + 5 * sin(t * 0.24), 82 + 3 * cos(t * 0.46), 1.12, t, false);
    animal(178 + 4 * sin(t * 0.26), 129 - 7 * ease(t / 6) + 2 * cos(t * 0.51), 0.52, t, true);
  };
};

// The colony shares one continuous sail. Its young unfurl it from head to tail.
function threadSprite(brush: Brush, actor?: ReturnType<Cast>) {
  if (actor) return livingSail(brush, actor, [120, 246, 236], 108);
  const { glow, glint, line, oval, dot } = brush;
  return function (x: number, y: number, r: number, t: number, young = false) {
    const edge = young ? [255, 211, 119] : [120, 246, 236];
    const base = young ? [171, 41, 61] : [64, 40, 152];
    const path = (u: number, v: number): Point => {
      const phase = t * 0.69 - u * 8;
      const spread = young ? 0.1 + 0.9 * ease((t - 3 * u) / 3) : 1;
      const width = spread * 22 * sin(PI * u) ** 0.7 * (1 + 0.19 * sin(phase + 2));
      const dy = width * v;
      return [
        x + r * (64 - 135 * u + dy * 0.32 * cos(phase)),
        y + r * (u * 39 - 19 + 15 * sin(phase) + dy * (0.7 + 0.3 * sin(phase))),
      ];
    };
    glow(x, y, 75 * r, edge, 0.17);
    for (let i = 1; i <= 200; i++) {
      const u = i / 200,
        prev = (i - 1) / 200;
      for (let j = -12; j < 12; j++) {
        const v = j / 12;
        const light = 0.27 + 0.17 * cos(u * 18 - t * 0.8 + v * 3) + 0.19 * cos(v * 9) + 0.14 * v * v;
        line(...path(u, v), ...path(u, v + 1 / 12), blend(base, edge, light), 0.62);
      }
      for (const v of [-1, -0.54, 0, 0.54, 1])
        line(
          ...path(prev, v),
          ...path(u, v),
          v === 0 ? white : edge,
          v === 0 || Math.abs(v) === 1 ? 0.88 : 0.36,
        );
    }
    for (let i = 0; i < 11; i++) {
      const p = path(0.045 + i * 0.086, 0);
      const size = r * (2.3 + 1.6 * cos(i * 0.14));
      oval(...p, size + 1, size + 1, dark);
      oval(...p, size, size, base);
      oval(p[0] + size * 0.23, p[1] - size * 0.22, size * 0.7, size * 0.64, edge);
      dot(p[0] + 1, p[1] - 1, white);
      glow(...p, 11 * r, edge, 0.68 + 0.31 * cos(i * 0.63 - t));
    }
    glint(...path(0.03, 0), edge, r * 1.6);
  };
}
const thread = (brush: Brush, cast?: Cast) => {
  const { space, globe, sun } = brush;
  const colony = threadSprite(brush, cast?.(brush));
  space(27, [85, 42, 122]);
  const earth = globe(127, 0.48, -0.64, -0.58, 0.22);
  sun(219, 35, 0.69, 0.8);
  return (t: number) => {
    earth(326, 248, t * 0.25);
    colony(112 + 3 * sin(t * 0.4), 63, 0.63, t + 3);
    colony(252 + 5 * sin(t * 0.23), 79, 1.08, t);
    colony(127 + 9 * ease(t / 6), 135 - 6 * ease(t / 6), 0.58, t, true);
  };
};

export function wandererScene(world: World, biology: readonly number[]) {
  const id = evolvedForm(world, biology);
  const style = id && adaptations[id];
  if (style) return style;
  const species = id ? msg.forms[id] : creatureForm(world, biology);
  if (species === msg.forms.octopus || species === msg.forms.webbedOctopus) return 'octopus';
  if (forms[2].some((form) => form === species)) return 'thread';
  return forms[1].some((form) => form === species) ? 'rosette' : 'wanderers';
}

type Sail = ReturnType<typeof wandererScene>;

export function sailingFamily(form: Sail, cast?: Cast): PixelScene {
  if (form === 'rosette' || form === 'thread' || form === 'wanderers') return b => sails[form](b, cast);
  if (form === 'octopus' && !cast) return octopus;
  return b => {
    const swim = form === 'octopus' ? livingSail(b, cast!(b), aqua, 2.04) : stellarSprite(form, b, cast?.(b));
    const nebula = {
      coil: [92, 48, 144], orbit: [107, 47, 76], crystal: [38, 101, 144],
      fins: [52, 65, 135], streamers: [16, 104, 119], kite: [115, 49, 93], octopus: [33, 88, 137],
    };
    b.space(3 + form.length, nebula[form]);
    const home = b.globe(112, .78, -.56, -.35, .2);
    b.sun(204, 34, .71);
    return t => {
      home(47, 230, t * .34);
      swim(128 + 4 * sin(t * .4), 57 + 3 * cos(t * .56), 35, t + .9, false);
      swim(271 + 5 * sin(t * .27), 78 + 4 * sin(t * .39), 51, t, false);
      swim(178 + 4 * sin(t * .64), 123 - 8 * ease(t / 6), 26, t, true);
    };
  };
}

export const sails = { rosette, octopus, thread, wanderers };
export const wandererCaptions = {
  ...msg.wanderers,
  rosette: msg.wanderers.corona,
  octopus: msg.wanderers.dome,
};

// The camera travels with the parents as the youngster finds its own course.
export function crossing(form: Sail, cast?: Cast): PixelScene {
  return brush => {
    const { dot, space, sun, glint, glow } = brush;
    const actor = cast?.(brush);
    const sprite = form === 'octopus' ? (actor ? livingSail(brush, actor, aqua, 2.04) : sailingOctopod(brush))
      : form === 'rosette' ? rosetteSprite(brush, actor)
      : form === 'wanderers' ? wanderersSprite(brush, actor)
      : form === 'thread' ? threadSprite(brush, actor)
      : stellarSprite(form, brush, actor);
    const scale = form === 'wanderers' ? .94 : form === 'thread' ? .86 : form === 'rosette' ? 46 : 43;
    space(44, [35, 67, 117]);
    for (let x = 0; x < 400; x++) {
      for (let y = 0; y < 180; y++) {
        const d = y + x * 0.34 - 149 + sin(x / 46) * 11;
        const dust = field(x / 61, d / 18 + 5);
        const strand = d + 47 * (dust - 0.5);
        const weight = Math.exp(-strand * strand / 560) * dust;
        dot(x, y, blend([98, 76, 195], [255, 118, 89], ease((x - 130) / 190)), weight * 0.85);
        if (hash(x, y) + 0.11 * weight > 0.998) dot(x, y, white, noise(x, y + 9) * 0.65);
      }
    }
    glow(290, 53, 137, [238, 92, 48], 0.65);
    sun(304, 48, 1.16);
    return t => {
      const glide = ease((t - 1) / 12);
      const catchUp = ease((t - 1.7) / 6.7);
      const away = ease((t - 8) / 6);
      const size = scale * (1 - 0.39 * away);
      for (let i = 0; i < 80; i++) {
        const x = 400 - (hash(22, i) * 400 + t * (2 + 7 * hash(i, 2))) % 400;
        dot(x, hash(i, 16) * 180 - x * 0.31 + 62, aqua, 0.48);
      }
      const x = 130 + glide * 83;
      const y = 98 - glide * 21;
      sprite(x + 24, y - 42 + 3 * sin(t * 0.53), size * 0.63, t, false);
      sprite(x + 92, y + 16 + 3 * cos(t * 0.47), size * 0.92, t + 2, false);
      const cx = x - 44 + 36 * catchUp, cy = y + 24 - catchUp * 10 + sin(t) * 2;
      sprite(cx, cy, size * 0.5, t, true);
      const flash = Math.exp(-(((t - 5) / 1.1) ** 2));
      glow(cx, cy, 44, warm, 0.58 * flash);
      glint(304, 48, white, 1.4 + 0.55 * cos(t));
    };
  };
}
