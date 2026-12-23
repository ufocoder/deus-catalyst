import type { Medium } from '../game/settlements.ts';
import { atmosphere } from './epilogueHabitat.ts';
import { gold, motes, ridge, type Brush, type PerformanceScene } from './epilogueStage.ts';
import { ease } from './hazardLight.ts';
import { hash, noise } from './noise.ts';
import { aqua, blend, cool, dark, mix, warm, white, type PixelScene } from './pixelScene.ts';

const { sin, cos, abs, PI, round } = Math;
const jade = [22, 126, 128], iris = [124, 81, 169], coral = [255, 119, 108];

// The same translucent seed chamber is visible through the folded and open sails.
function chamber(b: Brush, x: number, y: number, size: number, t: number, gap = 0) {
  const pulse = .5 + .5 * sin(t * 2.8);
  const height = 37 * size;
  b.glow(x, y, 44 * size, jade, .58, 60 * size);
  b.oval(x, y, 14 * size, 27 * size, dark);
  b.glow(x, y, 21 * size, coral, .86, 35 * size);
  for (let i = 0; i < 10; i++) {
    const row = i / 9;
    const px = x + (i % 2 ? 1 : -1) * size * 4 * sin(PI * row);
    const py = y + (row - .5) * 37 * size;
    b.oval(px, py, 3 * size, 4 * size, warm, .65);
    b.glow(px, py, 5 * size, white, .7 + .28 * sin(i + t * 2));
  }
  for (let j = -round(height); j <= round(height); j++) {
    const v = j / height;
    const r = Math.max(0, 1 - v * v) ** .72 * (1 + .14 * v);
    const w = size * (18 + pulse) * r;
    for (const sign of [-1, 1]) {
      const px = x + sign * w, seam = x + sign * w * (.08 + .73 * gap);
      b.line(seam, y + j, px, y + j, jade, .42 + .24 * cos(v * 12));
      for (let k = 1; k <= 4; k++) {
        const u = mix(seam, px, (k / 4) ** .72);
        b.dot(u, y + j, k === 4 ? aqua : cool, k === 4 ? .88 : .43);
      }
      b.dot(seam, y + j, gold, .8);
      if (j % Math.max(2, round(size * 5)) === 0) b.dot(px, y + j, white);
    }
  }
  b.glow(x, y - 10 * size, 10 * size, gold, .46 + .25 * pulse, 22 * size);
}

// The veins follow the expanding leading edge. Light travels out along each rib.
function ark(b: Brush, x: number, y: number, size: number, t: number, open: number, gap = 0) {
  const spread = size * (17 + 125 * open);
  for (const side of [-1, 1]) {
    const unfurl = ease(open * 3);
    for (let i = 0; i < 3; i++) {
      let px = x, py = y;
      for (let j = 0; j <= 55; j++) {
        const u = j / 55, curl = sin(u * 6 - t * 1.4 + i);
        const a = x + side * size * (6 + unfurl * (5 * i + u * (12 + 16 * i + 6 * curl)));
        const v = y + size * (18 + u * (12 + unfurl * (41 - 11 * i + 5 * cos(t + i))));
        b.line(px, py, a, v, i === 1 ? gold : aqua, .65);
        px = a; py = v;
      }
      b.glint(px, py, i === 1 ? gold : aqua, .54 * size);
    }
    for (let j = 0; j <= spread; j++) {
      const u = j / spread, px = x + side * j;
      const arc = sin(PI * u);
      const top = y + size * (-16 - 37 * open * sin(u * 2.2) + 6 * u * sin(t + u * 3));
      const wave = 6 * u + .36 * sin(u * 6);
      const h = size * (1 - u ** 3) ** .6 * (28 + (17 + 36 * unfurl) * arc + 5 * abs(sin(PI * wave)));
      const rib = abs(sin(PI * wave));
      const beam = Math.max(0, cos(u * 5 - t * 2)) ** 9;
      const edge = blend(aqua, gold, u ** 3);
      const film = blend(iris, jade, .5 + .46 * cos(wave * PI * 2));
      b.line(px, top, px, top + h, film, .62);
      for (let k = 0; k < h; k++) {
        const v = k / h;
        const vein = abs(sin(PI * (wave + .37 * sin(PI * v) - .32 * v)));
        const shimmer = .11 + .16 * (1 - v) + .24 * beam;
        b.dot(px, top + k, edge, vein < .065 ? .92 : shimmer * (1 - vein * .8));
        if (v > .74 && v < .81) b.dot(px, top + k, coral, .45 * rib);
        if (hash(round(u * 155), round(v * 80)) > .986) b.dot(px, top + k, white, .48 + .42 * beam);
      }
      b.dot(px, top, white);
      b.dot(px, top + 1, edge);
      b.dot(px, top + h, edge, .83);
      if (rib < .09 && j > 6) b.glow(px, top + 1, 7 * size, aqua, .48 + .4 * beam);
    }
  }
  chamber(b, x, y, size, t, gap);
}

export const boarding: PerformanceScene = (cast, _, medium = 'land') => b => {
  const actor = cast(b);
  const drift = medium === 'land' ? undefined : atmosphere(b, medium, 113);
  if (!drift) {
    b.space(73, [120, 81, 152]);
    b.glow(142, 112, 204, coral, .62, 90);
    b.sun(116, 95, 1.15);
    b.mountain(144, 52, 33, [dark, [66, 52, 93], gold]);
    ridge(b, 142, 8, jade);
  }
  return t => {
    drift?.(t);
    const enter = ease((t - 1) / 5), close = ease((t - 5.7) / 2.4);
    const y = 90 + sin(t * 1.3) * 2 - 12 * close;
    ark(b, 234, y, 1.36, t, .19 * (1 - close), 1 - close);
    const x = mix(124, 234, enter);
    const ground = mix(143, y + 22, enter) - 7 * sin(enter * PI);
    // A cradle grows out to the passenger and withdraws with them.
    const cradle = ease(t / 1.2) * (1 - close);
    for (let i = 0; i < 5; i++) {
      const row = ground + i;
      b.line(x - 18 * cradle, row, x + 18 * cradle, row, i ? jade : aqua, cradle);
      b.line(x + 18 * cradle, row, 234, y + 20 + i, i ? jade : gold, cradle);
    }
    actor(t, x, ground, 76 - 22 * enter, { alpha: 1 - close, light: gold });
    motes(b, t, aqua, 41);
    b.glow(234, y, 33, gold, .58 * close);
  };
};

export function ascent(medium: Medium): PixelScene {
  return b => {
    b.space(91, [78, 42, 114]);
    const rim = medium === 'air' ? coral : medium === 'ice' ? white : cool;
    b.glow(200, 125, 232, rim, .53, 63);
    for (let x = 0; x < 400; x++) {
      const edge = 109 + (x - 200) ** 2 / 840;
      for (let y = round(edge); y < 180; y++) {
        const v = y - edge, cloud = noise(x / 27, v / 6) + .32 * noise(x / 8, v / 2);
        b.dot(x, y, blend(dark, rim, Math.exp(-v / 19) * (.35 + cloud * .54)));
        if (v < 2) b.dot(x, y, white, .84);
      }
    }
    b.sun(114, 110, 1.03);
    return t => {
      const u = t / 8, x = 182 + 50 * u, y = 116 - 106 * u;
      for (let j = 0; j < 380; j++) {
        const f = (hash(j, 8) + t * .64) % 1;
        const w = (hash(j, 2) - .5) * (8 + 61 * f);
        const px = x + w - f * 27, py = y + 22 + f * 80;
        b.dot(px, py, white, (1 - f) * .75);
        if (j % 4 === 0) b.glow(px, py, 4 + 8 * f, rim, .14 * (1 - f));
      }
      ark(b, x, y, .76, t, 0);
    };
  };
}

export const wings: PixelScene = b => {
  b.space(65, [84, 55, 152]);
  b.sun(91, 56, .85);
  b.glow(216, 92, 153, [21, 100, 125], .43, 74);
  return t => {
    const open = ease((t - .5) / 6);
    ark(b, 202, 86 + 3 * sin(.9 * t), .96, t, open);
    motes(b, t, gold, 23, 32);
  };
};

export const dawn: PixelScene = b => {
  b.space(113, [166, 82, 147]);
  const globe = b.globe(49, -.8, -.46, -.2, .24);
  return t => {
    const wake = ease(t / 8);
    b.sun(242, 74 - 24 * wake, .84 + wake * .66);
    globe(286, 97, t, false);
    for (let i = 0; i < 5; i++) {
      const x = [73, 104, 158, 194, 179][i] + 39 * wake;
      const y = [68, 118, 89, 128, 51][i] - 18 * wake + 2 * sin(i + t * .6);
      ark(b, x, y, (.11 + (i === 1 ? .28 : i === 2 ? .11 : .02)) * (1 - wake * .39), t + i, 1);
    }
  };
};
