import type { Medium } from '../game/settlements.ts';
import { msg } from '../locales/index.ts';
import { hash } from './noise.ts';
import { flightMoons, type FlightSky } from './flightMoons.ts';
import { projects } from '../game/horizons.ts';
import {
  type Point,
  type Color,
  type PixelScene,
  blend,
  field,
  clamp,
  white,
  warm,
  cool,
  dark,
} from './pixelScene.ts';
import { ease } from './hazardLight.ts';
const { floor, round, cos, sin, abs, sqrt, max, exp } = Math;
const transit =
  (world: FlightSky, medium: Medium): PixelScene =>
  ({ dot, box, line, glow, mountain, pebble }) => {
    for (let y = 0; y < 180; y++) {
      const u = y / 135,
        col =
          u < 0.6
            ? blend([8, 11, 30], [87, 43, 82], u / 0.6)
            : blend([87, 43, 82], [252, 103, 63], clamp((u - 0.6) * 2.5));
      for (let x = 0; x < 400; x++) {
        dot(x, y, col);
        if (hash(x, y) > 0.997) dot(x, y, white, 0.7);
        if (field(x / 73 + 1, y / 9) > 0.65) dot(x, y, [247, 142, 132], 0.13);
      }
    }
    const [primary, ...others] = flightMoons(world, 'transit');
    if (primary) {
      const { x, y, radius, icy } = primary;
      const low = icy ? [103, 134, 200] : [255, 117, 64];
      const high = icy ? [228, 250, 255] : [255, 237, 164];
      glow(x, y, 115, icy ? cool : [255, 90, 29], 0.63);
      for (let j = -radius; j <= radius; j++)
        for (let i = -radius; i <= radius; i++) {
          const r = (i * i + j * j) / (radius * radius);
          if (r > 1) continue;
          const h = field(i / 19 + 5, j / 24 + 3),
            d = field(i / 8, j / 7);
          let col = blend(low, high, clamp(0.65 - j * 0.006 + 0.18 * sqrt(1 - r)));
          if (h > 0.56) col = blend(col, icy ? [52, 94, 151] : [163, 65, 56], 0.19 + (d > 0.55 ? 0.13 : 0));
          if (r > 0.974) col = icy ? [204, 247, 255] : [255, 220, 140];
          dot(x + i, y + j, col);
        }
      for (const moon of others) pebble(moon.x, moon.y, moon.radius, 1, moon.icy);
    } else {
      glow(188, 118, 145, [255, 129, 59], 0.83, 63);
    }
    for (let j = 76; j < 137; j++)
      for (let i = 0; i < 400; i++) {
        const m = field(i / 63, j / 4 + i * 0.002);
        if (m > 0.57) dot(i, j, [126, 42, 63], (m > 0.69 ? 0.5 : 0.23) * ease((j - 76) / 38));
      }
    if (medium === 'land') {
      mountain(127, 41, 3, [[85, 33, 66], [127, 42, 70], [245, 119, 72]]);
      mountain(147, 50, 9, [[34, 21, 48], [79, 31, 61], [194, 79, 63]]);
    } else {
      for (let y = 115; y < 180; y++)
        for (let x = 0; x < 400; x++) {
          const n = field(x / 52, y / 7) + (y - 129) / 29;
          if (n > .52) dot(x, y, blend([249, 146, 104], [36, 28, 73], clamp((n - .52) * 2)));
        }
    }
    for (let i = 0; i < 290; i++) {
      const x = 85 + hash(i, 2) * 234,
        y = 141 + hash(i, 3) * 13;
      dot(x, y, i % 4 ? warm : white, 0.7);
    }
    if (medium === 'land') mountain(163, 49, 11, [dark, [27, 22, 47], [91, 48, 72]]);
    else {
      for (let j = 0; j < 20; j++) {
        const inset = j < 5 ? 0 : (j - 5) * 2;
        box(53 + inset, 152 + j, 288 - inset * 2, 1, j % 6 ? dark : [52, 33, 65]);
      }
      for (const x of [100, 289]) {
        box(x - 15, 172, 30, 3, dark);
        box(x - 11, 175, 22, 1, medium === 'air' ? [147, 248, 255] : warm);
      }
      for (let i = 0; i < 35; i++) box(59 + i * 8, 153, 2, 1, warm);
    }
    // Two tracking dishes frame the distant launch.
    for (const [x, y, s] of [
      [100, 124, 1],
      [289, 138, -0.71],
    ]) {
      for (let i = 0; i < 34; i++) {
        const w = round(2 + i * 0.23);
        box(x - w, y + i, w * 2 + 1, 1, dark);
      }
      for (let i = -28; i <= 28; i++) {
        const a = x + s * i,
          b = y + s * i * 0.48 - abs(s) * i * i * 0.017;
        line(a, b, a, b - 5, dark);
        dot(a, b - 6, [170, 84, 86]);
        if (i % 14 === 0) line(a, b, x + 14 * s, y - 30 * abs(s), dark);
      }
      box(x + 14 * s - 2, y - 31 * abs(s), 5, 4, dark);
    }
    return (t: number) => {
      const a = 1 - exp(-t / 8),
        y = 103 - 68 * a,
        x = 181 + 39 * a * a + 6 * a,
        dx = 0.1 + 1.12 * a;
      for (let j = 0; j < 136 - y; j++) {
        const f = j / (136 - y),
          cx = x - (x - 172) * f * (2 - f) + sin(j * 0.27 - t) * f * 1.6;
        const w = floor(1 + f * 3 + f * cos(j * 0.44 - t));
        box(cx - w, y + j, 2 * w + 1, 1, [241, 128, 93], 0.81 - 0.44 * f);
        if (j < 22) box(cx, y + j, 1, 1, white, 1 - j / 23);
      }
      for (let j = 0; j <= 16; j++) {
        const w = j < 3 ? 2 : j < 12 ? 1 : 0;
        box(x + j * dx - w, y - j, w * 2 + 1, 1, dark);
      }
      glow(x, y + 3, 12, warm, 0.86);
      glow(x, y + 1, 5, white, 1.3);
      glow(172, 134, 25, [255, 101, 39], 0.6 - a * 0.28);
      dot(114, 93, warm, 0.54 + 0.4 * sin(t * 2));
    };
  };
// Draw a cylindrical hull in the local frame of its flight path.
function craft(
  { dot, line }: Pick<Parameters<PixelScene>[0], 'dot' | 'line'>,
  cx: number,
  cy: number,
  angle: number,
  size: number,
  section: 'stage' | 'orbiter',
  daylight = 1,
) {
  const ct = cos(angle),
    st = sin(angle);
  const point = (u: number, v: number): Point => [
    cx + size * (u * ct - v * st),
    cy + size * (u * st + v * ct),
  ];
  const seg = (u: number, v: number, a: number, b: number, c: Color, p = 1) =>
    line(...point(u, v), ...point(a, b), c, p);
  const stage = section === 'stage',
    start = stage ? -36 : -14,
    end = stage ? -14 : 51;
  const ramp = [
    [13, 19, 40],
    [43, 54, 87],
    [87, 100, 132],
    [154, 157, 175],
    [224, 211, 196],
    [255, 234, 189],
  ].map((c) => blend([11, 24, 50], c, 0.28 + 0.72 * daylight));
  for (let u = start; u <= end; u += 0.48) {
    const radius = u > 28 ? 10 * sqrt(1 - ((u - 28) / 23) ** 2) : u < -12 ? 11 : 10;
    for (let v = -radius; v <= radius; v += 0.56) {
      const k = floor(clamp(0.51 - (0.52 * v) / max(1, radius)) * 5.99);
      let color = ramp[k];
      if (abs(u + 12) < 1.5 || abs(u - 17) < 1.3) color = ramp[max(0, k - 3)];
      if (abs(u - 24) < 2 || abs(u + 25) < 2) color = blend([109, 30, 44], warm, k / 5);
      if (u > 33 && u < 40 && v > -7 && v < 2) color = v < -5 ? cool : dark;
      dot(...point(u, v), color);
    }
  }
  if (!stage) {
    for (let i = -8; i < 17; i += 5) {
      seg(i, -2, i + 2, -2, dark);
      seg(i, -1, i + 2, -1, i % 3 ? cool : white);
    }
    seg(1, 2, 11, 2, [66, 73, 107]);
    seg(4, 4, 7, 4, warm);
    seg(1, -10, 10, -10, white);
  }
  for (let j = 0; j < 9; j += 0.35)
    seg(start - j, -5 - j * 0.35, start - j, 5 + j * 0.35, ramp[floor(j) % 4 ? 1 : 0]);
}
const separation: PixelScene = ({ space, globe, sun, glow, dot, line }) => {
  space(11, [37, 61, 83]);
  const earth = globe(345, 0.38, -0.54, -0.74, 0.06);
  return (t: number) => {
    const f = 1 - exp(-t / 7);
    sun(271, 101 - 18 * f, 1.44, 0.95);
    earth(160, 427, t * 0.45);
    glow(268, 99, 93, [255, 132, 44], 0.65, 11);
    glow(270, 99, 36, [255, 246, 165], 0.77, 3);
    craft({ dot, line }, 190 - 86 * f, 75 + 32 * f, -0.29 - 0.6 * f, 1.04, 'stage');
    craft({ dot, line }, 202 + 32 * f, 70 - 15 * f, -0.29, 1.08, 'orbiter');
    const x = 176 + 32 * f,
      y = 78 - 15 * f;
    glow(x, y, 13, cool, ease((f - 0.44) * 4) * 0.68);
    for (let i = 0; i < 6; i++)
      dot(x - 4 - hash(i, 0) * 40 * f, y + f * (hash(i, 9) * 26 - 6), white, (1 - f) * 0.72);
  };
};
const orbit =
  (world: FlightSky, sense?: number): PixelScene =>
  ({ space, globe, glint, pebble, dot, line, glow, sun }) => {
    space(6, [29, 42, 85]);
    const radius = 335;
    const earth = globe(radius, 0.39, -0.42, -0.86, 0.46);
    const moons = flightMoons(world, 'orbit');
    return (t: number) => {
      // The camera catches up as the ship crosses the terminator.
      const track = 1 - exp(-t / 7);
      const cx = round(302 - 54 * track),
        cy = round(radius + 74 + 18 * track);
      const horizon = (x: number) => cy - sqrt(radius ** 2 - (x - cx) ** 2);
      const dawn = ease((t - 0.5) / 8);
      const sx = 297 - 21 * track,
        sy = horizon(sx) + 10 - 21 * dawn;
      for (const moon of moons)
        pebble(moon.x - 4 * track, moon.y, moon.radius, moon.x < sx ? 1 : -1, moon.icy);
      sun(sx, sy, 1.36, 0.16 + 0.84 * dawn);
      earth(cx, cy, -t * 0.58);
      for (let x = 0; x < 400; x++) {
        const edge = horizon(x),
          light = exp(-(((x - sx) / 67) ** 2));
        dot(x, edge - 1, cool, 0.68);
        dot(x, edge, white, 0.24 + 0.75 * light);
        for (let j = 1; j <= 10; j++)
          dot(x, edge - j, warm, light * (0.25 + dawn * 0.65) * (1 - j / 10) ** 2);
      }
      const flare = ease((dawn - 0.35) * 4);
      glow(sx, sy, 105, [255, 133, 54], flare * 0.58, 25);
      glow(sx, sy, 98, [255, 190, 118], flare * 0.64, 2);
      glow(sx, sy, 10, white, flare);

      const x = 159 + 34 * track + 3 * sin(t * 0.19),
        y = 93 - 13 * track + 2 * cos(t * 0.24);
      const size = 0.86 + 0.73 * track;
      const angle = -0.44 + 0.23 * track + 0.025 * sin(t * 0.16);
      // The arrays turn edge-on as the camera passes the orbital module.
      const bank = 0.9 - 0.27 * track + 0.04 * sin(t * 0.23);
      const dx = cos(angle),
        dy = sin(angle),
        skew = 0.52 - 0.19 * track;
      const point = (u: number, v: number): Point => [
        x + size * (u * dx + v * skew),
        y + size * (u * dy + v * bank),
      ];
      const rim = blend([86, 128, 187], [255, 213, 139], dawn);
      const sweep = 72 - 144 * ease((t - 3) / 7);
      // Sample each screen pixel once to keep the fine grid intact while banking.
      const det = size * (dx * bank - dy * skew);
      const width = Math.ceil(size * (19 * dx + 56 * skew));
      const height = Math.ceil(size * (19 * abs(dy) + 56 * bank));
      for (let py = floor(y) - height; py <= y + height; py++) {
        for (let px = floor(x) - width; px <= x + width; px++) {
          const u = ((px - x) * bank - (py - y) * skew) / det + 3;
          const v = ((py - y) * dx - (px - x) * dy) / det;
          if (abs(u) > 16 || abs(v) > 56) continue;
          if (abs(v) < 16) {
            if (abs(u) < 2) dot(px, py, u > 1 ? rim : dark);
            continue;
          }
          const frame = (abs(v) - 16) % 10;
          const cell = (u + 16) % 8;
          const shine = exp(-(((v + 0.22 * u - sweep) / 7) ** 2));
          const blue = blend([18, 30, 75], [57, 110, 178], 0.32 + 0.46 * dawn + 0.2 * (v / 56));
          const glass = blend(blue, [255, 235, 182], shine * (0.69 + u * 0.015));
          // The ancestral sensory channel determines how the array transmits.
          if (sense != null && abs(u) < 14 && frame > 2 && frame < 4) {
            const pulse = .5 + .5*cos(t*2.7 + (sense === 0 ? 0 : v*.16));
            dot(px, py, blend(glass, sense === 0 ? [107,255,234] : sense === 1 ? [162,241,129] : cool, .2+.55*pulse));
            continue;
          }
          dot(px, py, frame < 0.85 || u > 15 ? rim : cell < 0.95 || frame > 9 ? dark : glass);
        }
      }
      craft({ dot, line }, ...point(-14, 0), angle, size, 'orbiter', dawn);
      const flash = exp(-(((sweep + 42) / 8) ** 2));
      if (flash > 0.04) glint(...point(13, -46), white, 2.4 * flash);
    };
  };

export function flightShots(world: FlightSky, medium: Medium = 'land', sense?: number) {
  const opening = medium === 'land' ? { name: msg.flightShots.bay, caption: projects.flight.caption } : msg.habitat[medium];
  const count = world.moons.length;
  const mountainView =
    count === 0
      ? medium === 'land' ? { name: msg.flightShots.mountains, caption: msg.flightShots.launch } : msg.habitat.ascent
      : count === 1
        ? { name: msg.flightShots.moon, caption: msg.flightShots.crossing }
        : { name: msg.flightShots.moons, caption: msg.flightShots.flyby };
  return [
    { ...opening, duration: 8, stillTime: 0, paint: undefined },
    { ...mountainView, duration: 9, stillTime: 6, paint: transit(world, medium) },
    {
      name: msg.flightShots.separation,
      caption: msg.flightShots.edge,
      duration: 10, stillTime: 6,
      paint: separation,
    },
    {
      name: msg.flightShots.orbit,
      caption: msg.flightShots.planet,
      duration: 12, stillTime: 8,
      paint: orbit(world,sense),
    },
  ];
}
