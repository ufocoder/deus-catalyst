import { atmosphere } from './epilogueHabitat.ts';
import { gold, motes, ridge, type Brush, type PerformanceScene } from './epilogueStage.ts';
import { ease } from './hazardLight.ts';
import { aqua, blend, cool, dark, white, type Color, type PixelScene } from './pixelScene.ts';

const { sin, cos, PI, abs, max, sqrt, atan2, round } = Math;
const iris = [133, 87, 206], teal = [22, 149, 172], coral = [255, 115, 91];
const midnight = [17, 14, 58], pearl = [187, 255, 240], peacock = [41, 214, 196];
const tau = PI * 2;

// Side view of a photosynthetic mantle. Its folds open once. The glints
// travel along fixed ribs even when the animal is drifting in shadow.
function starborn(b: Brush, x: number, y: number, size: number, t: number, open: number, flash = 0, facing = 1) {
  if (size < .05) return;
  const scale = size * (.72 + .28 * open);
  const tilt = -.14 + .012 * t;
  const X = (u: number) => x + facing * scale * u;
  const Y = (u: number, v: number) => y + (v + tilt * u) * scale;
  const light = blend(aqua, gold, flash);
  b.glow(x, y, 85 * scale, teal, .5, 65 * scale);

  // Fine sensory threads and pearls around the edge of the mantle.
  function feeler(u: number, v: number, du: number, dv: number, curve: number, color: Color) {
    let px = X(u), py = Y(u, v);
    for (let j = 1; j <= 56; j++) {
      const f = j / 56;
      const a = u + du * f * open;
      const nextX = X(a), nextY = Y(a, v + open * (dv * f + curve * sin(f * PI)));
      b.line(px, py, nextX, nextY, color, open * (.42 + .24 * cos(8 * f - t)));
      px = nextX;
      py = nextY;
    }
    b.glow(px, py, scale * 5, color, open * .85);
    b.dot(px, py, white, open);
  }
  feeler(-9, 8, -118, -4, 20, cool);
  feeler(-9, 5, -103, -47, -18, light);
  feeler(-9, 6, -99, 32, 13, gold);
  feeler(22, -9, 48, -25, -14, gold);
  feeler(25, -6, 55, -10, -9, light);
  feeler(18, 8, 41, 12, 4, light);
  feeler(15, 11, 33, 22, 6, cool);

  // Darker, receding sheets are visible through the near ones.
  function veil(length: number, tip: number, arc: number, depth: number, tint: Color, phase: number) {
    const span = round(scale * (27 + open * (length - 27)));
    for (let j = 0; j < span; j++) {
      const f = j / span, u = -j / scale;
      const curve = sin(f * PI);
      const axis = Y(u, open * (tip * f + arc * curve) + 3 * sin(f * tau + phase));
      const height = scale * ((1 - f) * 11 + depth * curve ** .67 * open);
      const px = X(u);
      const edge = blend(tint, white, .42 + .32 * curve);
      const glow = max(0, cos(f * 6 - t * 1.65 + phase)) ** 6;
      for (let k = -Math.floor(height); k <= height; k++) {
        const v = k / height;
        const fold = .5 + .5 * cos(v * 10 + 3 * cos(f * 4 + phase));
        const tissue = blend(midnight, tint, (.31 + .64 * fold) * (.5 + .5 * abs(v)));
        b.dot(px, axis + k, tissue, .84);
        const vein = abs(sin(PI * (v * 2.6 + curve * 1.5 + .17 * sin(10 * f))));
        if (vein < .13) b.dot(px, axis + k, edge, .39 + .36 * glow);
        if (abs(v) > .76) b.dot(px, axis + k, tint, .47 * fold);
        if (abs(v) < .64 && cos(57 * f + v * 3) > .95) b.dot(px, axis + k, light, .34 * vein);
      }
      b.dot(px, axis - height, edge, .91);
      b.dot(px, axis + height, tint, .86);
      const keel = axis + height * (.33 + .21 * sin(f * 6 + phase));
      b.dot(px, keel, edge, .58);
      if (j % 9 === 0) {
        b.dot(px, keel + 2, gold, .85);
        b.glow(px, keel, 5 * scale, tint, .5 * open);
      }
      if (j % 7 === 0) {
        b.dot(px, axis - height + 2, gold, .62);
        b.glow(px, axis - height, 7 * scale, tint, (.24 + .38 * glow) * open);
      }
    }
  }
  veil(87, 41, 13, 11, iris, 1);
  veil(79, -57, -7, 17, [130, 126, 255], 3);
  veil(113, -29, -17, 19, peacock, 0);
  veil(101, 23, 3, 17, [72, 152, 246], 2);
  veil(88, -12, 4, 14, teal, 4);

  // Arched prow, cheek plates and a reflective, dark eye.
  const length = round((25 + 24 * open) * scale);
  for (let j = 0; j < length; j++) {
    const f = j / length, u = j / scale;
    const px = X(u), top = Y(u, -24 + 17 * f - 2 * sin(f * PI));
    const h = scale * sqrt(1 - f ** 3) * (48 - 27 * f);
    b.line(px, top, px, top + h, midnight);
    b.line(px, top, px, top + .71 * h, teal, .8);
    b.line(px, top, px, top + .32 * h, peacock, .85);
    b.dot(px, top, pearl);
    b.dot(px, top + h, cool);
    b.dot(px, top + .71 * h, gold, .77);
    for (let k = 1; k < 4; k++)
      b.dot(px, top + h * (.7 + .075 * k + .06 * sin(12 * f)), iris, .86);
  }
  const eye = 11 + 24 * open;
  if (open > .25) {
    const ex = X(eye), ey = Y(eye, -5);
    b.oval(ex, ey, 7 * scale, 5 * scale, peacock);
    b.oval(ex, ey, 5 * scale, 4 * scale, dark);
    b.oval(ex + facing * scale, ey, 2 * scale, 2 * scale, gold);
    b.dot(ex + facing * scale, ey - scale, white);
  }

  // A nacreous shell. Each turn of the spiral shades the chamber below it.
  const radius = 30 * scale;
  const sx = X(-3), sy = y - 3 * scale;
  for (let j = -Math.ceil(radius); j <= radius; j++) {
    for (let i = -Math.ceil(radius); i <= radius; i++) {
      const u = facing * i / radius, v = j / radius, r = sqrt(u * u + v * v);
      if (r > 1) continue;
      const angle = atan2(v, u);
      const phase = angle + r * 11.6 + .5;
      const seam = .5 + .5 * cos(phase);
      const chamber = .5 + .5 * cos(19 * angle + 7 * r);
      const sun = .5 + .5 * cos(angle + 1);
      const sheen = (.38 + .62 * sun) * (.43 + .57 * chamber);
      const film = blend(iris, peacock, .5 + .5 * sin(phase + r * 2));
      const base = blend(midnight, film, (.2 + .76 * sheen) * (1 - seam ** 4));
      const px = sx + i, py = sy + j;
      b.dot(px, py, base);
      b.dot(px, py, light, sheen * max(0, sin(phase)) ** 4);
      if (chamber < .03) b.dot(px, py, cool, .39 * (1 - seam));
      if (seam > .93) b.dot(px, py, coral, .51);
      if (seam > .982) b.dot(px, py, gold, .91);
      if (r > .88) b.dot(px, py, pearl, .76 * sun);
      if (r > .95) b.dot(px, py, light, .85);
    }
  }
  b.glow(sx, sy, (19 + 26 * flash) * scale, coral, 1.08);
  b.glow(sx, sy, (10 + 16 * flash) * scale, gold, .97);
  b.glint(sx, sy, white, (1 + 1.6 * flash) * scale);
  b.glow(X(11), Y(11, -27), scale * 12, pearl, .75);
  for (let i = 0; i < 8; i++) {
    const u = 25 - i * 6, v = 12 + 17 * sin((i + 1) / 9 * PI);
    const strength = max(0, cos(t * 1.6 - i * .55));
    b.glow(X(u), Y(u, v), 6 * scale, gold, .45 + .46 * strength);
    b.dot(X(u), Y(u, v), white);
  }
}


export const metamorphosis: PerformanceScene = (cast, _, medium = 'land') => b => {
  const actor = cast(b);
  const drift = medium === 'land' ? undefined : atmosphere(b, medium);
  if (!drift) {
    b.space(11, [86, 67, 144]);
    b.glow(251, 131, 197, iris, .74);
    b.mountain(142, 49, 5, [dark, [47, 42, 87], cool]);
    ridge(b, 142, 19, teal);
  }
  return t => {
    drift?.(t);
    const seal = ease(t / 4), change = ease((t - 3.5) / 3);
    const y = 100 - 30 * ease((t - 4) / 5);
    b.glow(200, y, 78, iris, .65);
    actor(t, 200, y + 37, 91, { alpha: 1 - change, light: aqua });
    if (change > 0) starborn(b, 200, y, .92 * change, t, .08, sin(PI * change));
    // A translucent rind closes from the base. The highlight stays on
    // the outer skin while the new shell grows into view beneath it.
    for (let j = 0; j <= 88 * seal; j++) {
      const row = y + 44 - j, f = j / 88;
      const w = 39 * sqrt(4 * f * (1 - f)) * (1.12 - .25 * f);
      if (w < 1) continue;
      b.line(200 - w, row, 200 + w, row, teal, .11);
      for (const sign of [-1, 1]) {
        const edge = 200 + sign * w;
        const shine = max(0, 1 - abs(f - .76) * 7);
        const pearlEdge = sign < 0 ? aqua : cool;
        b.line(edge, row, edge - sign * 5, row, pearlEdge, .29);
        b.dot(edge, row, white, .9);
        b.dot(edge - sign * 2, row, pearlEdge);
        b.line(edge - sign * 6, row, edge - sign * (6 + shine * 6), row, white, shine * .71);
        for (let i = 0; i < 4; i++) {
          const a = i * .79 + 2.4 * f;
          const u = 200 + sign * w * cos(a);
          b.dot(u, row, pearlEdge, .12 + .48 * cos(a) ** 4);
          if ((j + i * 7) % 17 === 0) b.dot(u, row, gold, .7);
        }
      }
    }
    const crown = y + 44 - 88 * seal;
    b.glow(200, crown, 24, gold, .71 * seal, 10);
    b.glow(184, y - 32, 24, aqua, seal * .47);
    b.glow(200, y, 49, white, sin(PI * change) * .92);
    motes(b, t, aqua, 63);
  };
};

export const unfurl: PixelScene = b => {
  b.space(29, [80, 66, 161]);
  const home = b.globe(60, .8, -.46, -.26, .24);
  b.sun(317, 41, .9);
  return t => {
    home(75, 141, t, false);
    const open = ease((t - .6) / 5);
    starborn(b, 212 + 2.9 * t, 100 - 1.6 * t, 1.04, t, open);
  };
};

function signal(t: number) {
  const pulse = (offset: number) => ease(1 - abs(t - offset) / .34);
  return pulse(0) + pulse(.82);
}

export const firstBrood: PixelScene = b => {
  b.space(85, [91, 83, 169]);
  const home = b.globe(46, -.88, -.5, .15, -.4);
  return t => {
    home(322, 158, t, false);
    // A gentle push at separation, then both bodies coast apart.
    const dt = max(0, t - .8);
    const drift = dt < 1 ? .5 * dt * dt : dt - .5;
    const separation = 1 - 1 / (1 + drift * drift * .24);
    starborn(b, 178 - 1.8 * drift, 86 + .55 * drift, .98, t + 9, 1, signal(t - 6.75));
    starborn(b, 180 + 67 * separation + 5.4 * drift, 113 - 4.8 * drift, .54, t, ease((t - 2.6) / 4.4), signal(t - 8.65), -1);
  };
};
