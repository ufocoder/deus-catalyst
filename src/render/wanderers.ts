import { creatureForm, forms } from '../morphology.ts';
import type { World } from '../world.ts';
import { tau } from './specimen.ts';
import {
  type Color,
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
const { round, cos, sin, PI, sqrt, max, hypot } = Math;
const rosette: PixelScene = ({ space, globe, sun, dot, line, glow, glint }) => {
  space(22, [84, 42, 101]);
  const earth = globe(109, 0.79, -0.56, -0.44, -0.16);
  sun(306, 51, 0.7, 0.81);
  function animal(cx: number, cy: number, r: number, t: number, young: boolean) {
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
  }
  return (t: number) => {
    earth(330, 226, t * 0.32);
    animal(116 + 4 * cos(t * 0.26), 73 + 3 * sin(t * 0.4), 38, t + 2, false);
    animal(251 + 3 * sin(t * 0.4), 82 + 4 * cos(t * 0.33), 67, t, false);
    animal(163 + 3 * sin(t * 0.27), 123 - 5 * ease(t / 5), 28, t, true);
  };
};
const octopus: PixelScene = ({ space, globe, sun, dot, line, glow }) => {
  space(3, [28, 87, 118]);
  const earth = globe(107, 0.78, -0.56, -0.35, 0.2);
  sun(309, 51, 0.58, 0.9);
  function animal(cx: number, cy: number, r: number, t: number, baby: boolean) {
    const spread = baby ? 0.22 + 0.78 * ease(t / 6) : 0.95 + 0.05 * cos(0.63 * t);
    const rim = baby ? [255, 226, 137] : [127, 252, 214],
      base = baby ? [181, 68, 31] : [17, 89, 140];
    const p = (x: number, y: number): Point => [cx + (x + 0.23 * y) * r, cy + (y - 0.23 * x) * r];
    const arm = (i: number, u: number) => {
      let k = i / 3.5 - 1;
      const x = -1.42 * u + 0.84 * u * k * k + 0.18 * cos(t * 0.78 + i) * u ** 2;
      const y =
        k * (0.23 + spread * (1.12 * sin(u * 2.35) - 0.16 * u)) + 0.085 * sin(7 * u + i * 0.35 + t) * u;
      return p(x, y);
    };
    glow(cx - r * 0.6, cy, r * 1.4, rim, 0.16);
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < r * 4; j++) {
        let u = j / (r * 4);
        if (u > 0.65 + 0.07 * cos(i * 0.93)) break;
        let l = arm(i, u),
          q = arm(i + 1, u);
        line(...l, ...q, blend(base, rim, 0.19 + 0.16 * sin(u * 17 + t)), 0.68);
      }
    for (let i = 0; i < 8; i++) {
      let old = arm(i, 0);
      for (let j = 1; j <= 64; j++) {
        let u = j / 64,
          w = arm(i, u);
        line(...old, ...w, u < 0.8 ? rim : white, 0.9);
        if (j % 9 === 1) dot(w[0] + 1, w[1] + 1, white);
        old = w;
      }
      glow(...old, r * 0.12, rim, 0.44);
    }
    for (let j = -r * 0.46; j < r * 0.46; j += 0.55) {
      const v = j / (0.46 * r),
        w = sqrt(max(0, 1 - v * v));
      for (let x = 0.37 - w * 0.53; x < 0.37 + w * 0.53; x += 0.64 / r) {
        const h = clamp(0.88 - 0.68 * hypot((x - 0.51) * 1.3, v + 0.36));
        dot(...p(x, 0.46 * v), blend(base, rim, h));
      }
    }
    for (let i = 0; i < 7; i++) dot(...p(0.04 + i * 0.089, -0.24 + 0.14 * sin(i * 0.67)), white, 0.8);
    for (const s of [-1, 1]) {
      let e = p(0.05, s * 0.212);
      for (let y = -round(r * 0.075); y <= round(r * 0.075); y++)
        line(e[0] - r * 0.125, e[1] + y, e[0] + r * 0.125, e[1] + y, dark);
      line(e[0] - 0.09 * r, e[1], e[0] + 0.09 * r, e[1], white);
      glow(...e, r * 0.21, rim, 0.38);
    }
  }
  return (t: number) => {
    earth(61, 227, t * 0.34);
    animal(126 + 4 * sin(t * 0.4), 68 + 4 * cos(t * 0.56), 32, t + 0.9, false);
    animal(271 + 4 * sin(t * 0.27), 84 + 3 * sin(t * 0.39), 51, t, false);
    animal(180 + 3 * sin(t * 0.64), 123 - 6 * ease(t / 6), 24, t, true);
  };
};
const wanderers: PixelScene = ({ space, globe, sun, dot, line, glow }) => {
  space(5, [54, 57, 113]);
  const earth = globe(115, 0.69, -0.61, -0.37, 0.28);
  sun(320, 54, 0.59, 0.78);
  function animal(cx: number, cy: number, size: number, t: number, baby: boolean) {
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
  }
  return (t: number) => {
    earth(62, 212, t * 0.46);
    animal(126 + 4 * sin(t * 0.25), 74 + 3 * sin(t * 0.5), 0.69, t + 2, false);
    animal(265 + 5 * sin(t * 0.24), 82 + 3 * cos(t * 0.46), 1.12, t, false);
    animal(178 + 4 * sin(t * 0.26), 129 - 7 * ease(t / 6) + 2 * cos(t * 0.51), 0.52, t, true);
  };
};

// The colony shares one continuous sail. Its young unfurl it from head to tail.
const thread: PixelScene = ({ space, globe, sun, glow, glint, line, oval, dot }) => {
  space(27, [85, 42, 122]);
  const earth = globe(127, 0.48, -0.64, -0.58, 0.22);
  sun(219, 35, 0.69, 0.8);
  function colony(x: number, y: number, r: number, t: number, young = false) {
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
  }
  return (t) => {
    earth(326, 248, t * 0.25);
    colony(112 + 3 * sin(t * 0.4), 63, 0.63, t + 3);
    colony(252 + 5 * sin(t * 0.23), 79, 1.08, t);
    colony(127 + 9 * ease(t / 6), 135 - 6 * ease(t / 6), 0.58, t, true);
  };
};

export function wandererScene(world: World, biology: readonly number[]) {
  const species = creatureForm(world, biology);
  if (species === 'Восьмирукий' || species === 'Перепончатый восьмирукий') return 'octopus';
  if (forms[2].some((form) => form === species)) return 'thread';
  return forms[1].some((form) => form === species) ? 'rosette' : 'wanderers';
}

export const sails = { rosette, octopus, thread, wanderers };
export const wandererCaptions = {
  thread: 'Световая нить. Между двумя колониями детёныш разворачивает золотистую ленту паруса.',
  rosette: 'Солнечный венец. Детёныш раскрывает шесть золотых лепестков между взрослыми странниками.',
  octopus: 'Живой купол. Восьмирукие странники расправляют паруса над планетой. Рядом плывёт детёныш.',
};
