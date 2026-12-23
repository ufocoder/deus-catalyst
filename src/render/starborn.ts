import { atmosphere } from './epilogueHabitat.ts';
import { gold, motes, ridge, type Brush, type PerformanceScene } from './epilogueStage.ts';
import { ease } from './hazardLight.ts';
import { aqua, blend, cool, dark, mix, white, type PixelScene } from './pixelScene.ts';

const { sin, cos, PI, abs, round } = Math;
const iris = [133, 87, 206], teal = [22, 149, 172];

// A folded mantle opens into two translucent, scalloped fins. The same
// heartbeat lights the veins of both generations, offset by the reply.
function swimmer(b: Brush, x: number, y: number, scale: number, t: number, spread: number, flash = 0) {
  const pulse = .5 + .5 * sin(2.8 * t);
  const light = blend(aqua, gold, flash);
  b.glow(x, y, 56 * scale, teal, .4 + .25 * pulse);
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      let px = x, py = y;
      for (let j = 0; j <= 56; j++) {
        const f = j / 56, curl = sin(i * .83 + f * 7 - t * 1.7);
        const u = x + sign * scale * (3 + 2 * i + f * (6 + i * 5 + curl * 6));
        const v = y + scale * (4 + f * (65 - 7 * i + 2 * curl));
        b.line(px, py, u, v, i === 1 ? gold : cool, .46 + .4 * cos(f * 9 - t * 3));
        px = u;
        py = v;
      }
      b.glow(px, py, 4 * scale, light, .65);
      b.dot(px, py, light);
    }
    const width = round(scale * (15 + 59 * spread));
    for (let j = 0; j <= width; j++) {
      const f = j / width, u = x + sign * j;
      const swell = sin(PI * f);
      const rib = abs(sin(PI * (5 * f + .17 * sin(7 * f))));
      const edge = y + scale * (-10 - 13 * swell - 11 * f + f * 11 * sin(1.7 * t - 4 * f));
      const end = edge + scale * (1 - f * f) ** .68 * (27 + 17 * swell + 6 * rib);
      const wave = Math.max(0, cos(f * 6 - t * 3)) ** 8;
      b.line(u, edge, u, end, blend(iris, teal, rib), .48 + wave * .22);
      b.line(u, edge, u, mix(edge, end, .27), light, .24 + flash * .24);
      b.dot(u, edge, white, .84);
      b.dot(u, end, light);
      if (rib < .12) b.line(u, edge, u, end, light, .75);
      if (j % 4 === 1) b.dot(u, mix(edge, end, .75), gold, .55 + .45 * wave);
    }
  }
  // The bell contracts slightly as the long sensory threads trail behind it.
  for (let j = -26; j <= 19; j++) {
    const f = (j + 26) / 45;
    const r = scale * sin(PI * f) ** .65 * (19 - 12 * f + pulse * 1.5);
    const v = y + j * scale;
    b.line(x - r, v, x + r, v, blend(teal, dark, f), .92);
    for (const side of [-1, 1]) {
      b.dot(x + side * r, v, light);
      b.dot(x + side * r * .68, v, cool, .58);
    }
  }
  for (const side of [-1, 1]) {
    b.oval(x + 6 * side * scale, y - 10 * scale, 3 * scale, 4 * scale, dark);
    b.dot(x + 6 * side * scale, y - 11 * scale, white);
  }
  b.glow(x, y + scale, (11 + flash * 22) * scale, gold, .73 + .24 * pulse);
  b.oval(x, y + scale, 4 * scale, (5 + pulse) * scale, white);
  if (flash > .1) b.glint(x, y + scale, white, flash * scale * 2);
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
    if (change > 0) swimmer(b, 200, y, .72 * change, t, .19, change * .6);
    for (let i = 0; i < 12; i++) {
      let x = 200, v = y + 44;
      for (let j = 1; j <= 96 * seal; j++) {
        const angle = j * PI / 96, a = i * PI / 6 + angle * .9 + t * .26;
        const u = 200 + 41 * cos(a) * sin(angle), h = y + 44 * cos(angle);
        b.line(x, v, u, h, i % 3 ? aqua : gold, .21 + .45 * cos(a) ** 6);
        x = u;
        v = h;
      }
      b.dot(x, v, white);
    }
    b.glow(200, y, 49, white, sin(PI * change) * .92);
    motes(b, t, aqua, 63);
  };
};

export const unfurl: PixelScene = b => {
  b.space(29, [80, 66, 161]);
  const home = b.globe(60, .8, -.46, -.26, .24);
  b.sun(304, 52, .9);
  return t => {
    home(92, 136, t, false);
    const open = ease((t - .6) / 5);
    const y = 99 - 24 * open + 4 * sin(t * 1.3);
    swimmer(b, 204 + 2 * t, y, .77 + .43 * open, t, open, .5 * open);
  };
};

export const firstBrood: PixelScene = b => {
  b.space(85, [91, 83, 169]);
  const home = b.globe(46, -.88, -.5, .15, -.4);
  return t => {
    home(322, 158, t, false);
    const release = ease((t - .8) / 6);
    const x = 180 - release * 38, y = 79 + 4 * sin(t);
    const signal = (start: number) => Math.max(0, 1 - abs(t - start) * 2.8, 1 - abs(t - start - .72) * 2.8);
    swimmer(b, x, y, 1.14, t, 1, signal(6.75));
    swimmer(b, x + 36 + 89 * release, y + 25 - 38 * release + sin(t * 2) * 3,
      .26 + .22 * release, t + 1, release, signal(8.65));
  };
};
