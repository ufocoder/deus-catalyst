import { pixelBrush } from './specimen.ts';
import { hash } from './noise.ts';
import { ease, light } from './hazardLight.ts';
const { cos, sin, atan2, hypot, min } = Math;

export type Weather = 'freeze' | 'ice' | 'flood' | 'eruption' | 'clear';

// Store elapsed seconds along each effect's own curve. Reverse from the
// visible frame if the player answers before the event has peaked.
export function weatherTransition(event: Weather, start: number, previous?: WeatherTransition): WeatherTransition {
  if (previous?.event === event) return previous;
  const { frost, flood, ash } = previous?.at(start) ?? { frost: event === 'ice' ? 4 : 0, flood: 0, ash: 0 };
  return {
    event,
    at(now) {
      const elapsed = Math.max(0, now - start);
      const advance = (value: number, active: boolean, duration: number) =>
        active ? Math.min(duration, value + elapsed) : Math.max(0, value - elapsed);
      return {
        frost: advance(frost, event === 'freeze' || event === 'ice', 4),
        flood: advance(flood, event === 'flood', 4.5),
        ash: advance(ash * 3, event === 'eruption', 3) / 3,
      };
    },
  };
}

export type WeatherTransition = {
  event: Weather;
  at: (seconds: number) => { frost: number; flood: number; ash: number };
};

export function coolingProgress(elapsed: number) {
  return ease(elapsed / 4);
}

// Only rocky planets grow polar caps.
export function iceFront(elapsed: number) {
  return .98 - .52 * coolingProgress(elapsed);
}

// The surge follows the terrain. Even a dry world fills its deepest
// basins, while an ocean world retains the summits above the flood.
export function floodLevel(water: number, elapsed: number) {
  const peak = Math.max(.42, Math.min(.655, water + .17), water + .025);
  return water + (peak - water) * ease(elapsed / 4.5);
}

// Approach from space, skim past the giant and bend towards the home orbit.
export function debrisPoint(
  cx: number,
  cy: number,
  giant: number[],
  home: number[],
  v: number,
  spread: number,
) {
  const a = atan2(giant[1] - cy, giant[0] - cx);
  const b = atan2(home[1] - cy, home[0] - cx);
  const turn = atan2(sin(b - a), cos(b - a));
  const r0 = hypot(giant[0] - cx, giant[1] - cy);
  const r1 = hypot(home[0] - cx, home[1] - cy);
  const side = r0 > r1 ? 1 : -1;
  const direction = turn < 0 ? -1 : 1;
  const pass = r0 + side * ((giant[2] ?? 14) + 7 + spread * 8);
  const u = (v - .3) / .7;
  const bend = direction * (.42 + spread * .18) * Math.exp(-turn * turn);
  const angle = a + turn * u + bend * (u < 0 ? u * Math.PI : sin(u * Math.PI));
  const radius = u < 0 ? pass + side * 48 * u * u : pass + (r1 - pass) * u * u * (3 - 2 * u);
  return [cx + radius * cos(angle), cy + radius * sin(angle)];
}
export function drawDebris(c: CanvasRenderingContext2D, giant: number[], home: number[], t: number) {
  const { box, dot } = pixelBrush(c);
  const cx = c.canvas.width / 2,
    cy = c.canvas.height / 2;
  c.save();
  const count = 6;
  for (let i = 0; i < count; i++) {
    // Stagger the fragments without letting faster ones pile up behind slower ones.
    const p = (t / 9 + (i + 0.25 + 0.5 * hash(i, 14)) / count) % 1;
    const point = (v: number) => debrisPoint(cx, cy, giant, home, v, hash(i, 8) - 0.5);
    const [u, v] = point(p);
    const bright = i % 3 === 0;
    c.globalAlpha =
      ease(p / .08) * ease((hypot(u - home[0], v - home[1]) - (home[2] ?? 10)) / 12);
    if (!c.globalAlpha) continue;
    for (let j = 5; j > 0; j--) {
      const [a, b] = point(Math.max(0, p - j * 0.004));
      box(a, b, 1, 1, 'rgba(255,154,83,' + (0.35 - 0.055 * j) + ')');
    }
    if (bright) {
      light(c, u, v, 6, '#ff803d', 0.25);
      dot(u, v, 1, '#f19858');
      box(u, v, 1, 1, '#ffe2a2');
    } else {
      box(u, v, 2, 2, '#e6955b');
    }
  }
  c.restore();
}

export function drawEscape(c: CanvasRenderingContext2D, r: number, t: number) {
  const { box } = pixelBrush(c);
  const cx = Math.floor(c.canvas.width / 2),
    cy = Math.floor(c.canvas.height / 2);
  c.save();
  light(c, cx - r * 1.9, cy - 15, r * 1.9, '#ff842f', 0.75);
  for (let i = 0; i < 40; i++) {
    const x = cx - r * 2 + ((t * 50 + i * 33) % (r * 1.65)),
      y = cy + (hash(i, 11) * 2 - 1) * r;
    if (hypot(cx - x, cy - y) < r + 11) continue;
    box(x, y, 2 + (i % 8), 1, '#ffc07966');
  }
  c.globalCompositeOperation = 'lighter';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 30; i++) {
      const s = hash(i, 21),
        n = i * 13.4;
      for (let j = 0; j < 90; j++) {
        const v = ((j + t * (8 + 9 * s) + n) % 90) / 90;
        const a = 1.42 * min(1, v * 2.35);
        const x = cx - (r + 2 + s * 6) * cos(a) + Math.max(0, v - 0.4) * r * 4;
        const y =
          cy + side * ((r + 3 + s * 5) * sin(a) + v ** 2 * (35 * s - 28) + sin(v * 14 - 3 * t + n) * v * 5);
        c.globalAlpha = (0.05 + 0.24 * Math.max(0, sin(v * 19 - t * 4 + n)) ** 5) * sin(Math.PI * v);
        box(x, y, 2 + (i % 3), 1, v < 0.3 ? '#ffa36e' : '#69cef9');
      }
    }
    c.globalAlpha = 1;
    light(c, cx - 0.4 * r, cy + side * (r - 2), r * 0.45, '#69ccff', 0.4 + 0.12 * sin(2 * t));
  }
  c.restore();
}
