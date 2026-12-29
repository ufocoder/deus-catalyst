import type { Medium } from '../game/settlements.ts';
import { atmosphere } from './epilogueHabitat.ts';
import { gold, motes, ridge, type Brush, type PerformanceScene } from './epilogueStage.ts';
import { ease } from './hazardLight.ts';
import { hash, noise } from './noise.ts';
import { aqua, blend, cool, dark, mix, warm, white, type PixelScene } from './pixelScene.ts';

const { sin, cos, abs, PI, round } = Math;
const jade = [22, 126, 128], coral = [255, 119, 108];

// The amber chambers remain visible through the nacreous casing in flight.
function chamber(b: Brush, x: number, y: number, size: number, t: number, gap: number) {
  const pulse = .5 + .5 * sin(t * 2.8);
  const height = 41 * size;
  b.glow(x, y, 56 * size, jade, .58, 70 * size);
  b.oval(x, y, 15 * size, 27 * size, dark);
  b.glow(x, y, 25 * size, coral, .76, 35 * size);
  for (let j = -round(height); j <= round(height); j++) {
    const v = j / height;
    const r = Math.max(0, 1 - v * v) ** .81 * (1 + .24 * v);
    const w = size * 21 * r;
    for (const sign of [-1, 1]) {
      const px = x + sign * w, seam = x + sign * w * (.36 + .48 * gap);
      b.line(seam, y + j, px, y + j, dark, .94);
      const shell = mix(seam, px, .52 + .31 * sin(v * 11));
      b.line(shell, y + j, px, y + j, jade, .79);
      b.dot(shell, y + j, cool, .84);
      b.dot(mix(seam, px, .23), y + j, white, .56);
      b.dot(px, y + j, aqua);
      b.dot(seam, y + j, gold, .86);
    }
  }
  for (let i = 0; i < 9; i++) {
    const offset = (i - 4) / 4;
    const px = x + (i % 2 ? 1 : -1) * size * 5 * (1 - offset * offset);
    const py = y + offset * 21 * size;
    const r = (4.3 - abs(offset) * 1.65) * size;
    b.oval(px, py, r, r * 1.2, dark);
    b.oval(px, py, r * .86, r, [161, 52, 73]);
    b.oval(px - r * .18, py - r * .15, r * .55, r * .64, coral);
    b.oval(px, py, r * .43, r * .51, warm);
    b.glow(px, py, 7 * size, gold, .57 + .27 * sin(i + t * 1.5));
    b.dot(px - size, py - size, white);
  }
  // Glassy, overlapping folds seal the chambers around the passengers.
  for (let j = -round(height); j < height; j++) {
    const v = j / height;
    const span = 18 * size * Math.max(0, 1 - v * v) ** .82;
    for (const side of [-1, 1]) {
      const rim = x + side * span * (.6 + .24 * cos(8 * v + side));
      b.line(x + side * span, y + j, rim, y + j, jade, .44 * (1 - gap));
      b.dot(rim, y + j, aqua, .86 * (1 - gap));
      b.dot(x + side * span * .88, y + j, white, .48 * (1 - gap));
    }
  }
  b.glow(x, y - 10 * size, 10 * size, gold, .24 + .21 * pulse, 22 * size);
}

// The two pairs of sails share an attachment point. Their ribs branch
// from a single leading vein, with smaller, darker fans behind the hull.
function sail(b: Brush, x: number, y: number, size: number, side: number, open: number, t: number, lower: boolean) {
  const spread = round(size * (18 + (lower ? 66 : 127) * open));
  for (let j = 0; j < spread; j++) {
    const u = j / spread, px = x + side * j;
    const arc = sin(PI * u);
    const crest = lower ? 16 + 52 * u - 39 * arc : -19 - 44 * u - 13 * arc + 5 * sin(u * 5);
    const top = y + size * mix(-17, crest, open);
    const wave = (lower ? 5 : 8) * u + .3 * sin(u * 6);
    const rib = abs(sin(PI * wave));
    const h = size * (1 - u ** 3) ** .72 * (29 + open * ((lower ? 30 : 35) * arc + 6 * rib));
    const beam = Math.max(0, cos(u * 5 - t * 1.34)) ** 8;
    const edge = blend(lower ? cool : aqua, gold, u ** 3);
    const film = blend(lower ? [54, 28, 102] : [21, 21, 75], jade, .36 + .42 * cos(wave * PI * 2));
    b.line(px, top, px, top + h, film, .76);
    for (let k = 0; k < h; k++) {
      const v = k / h;
      const vein = abs(sin(PI * (wave + .36 * sin(PI * v) - .59 * v)));
      const shimmer = .11 + .16 * (1 - v) + .26 * beam;
      b.dot(px, top + k, edge, vein < .065 ? .92 : shimmer * (1 - vein * .8));
      if (cos(32 * v - 4 * vein) > .89) b.dot(px, top + k, aqua, open * (.42 - .31 * vein));
      const band = .74 + .055 * cos(PI * wave * 2);
      if (abs(v - band) < .078) b.dot(px, top + k, coral, .58 * vein);
      if (abs(v - band) < .022) b.dot(px, top + k, gold, .88 * vein);
      if (hash(round(u * 155), round(v * 80)) > .986) b.dot(px, top + k, white, .48 + .42 * beam);
    }
    b.dot(px, top, white);
    b.dot(px, top + 1, edge);
    b.dot(px, top + h, edge, .83);
    if (rib < .09 && j > 6) b.glow(px, top + 1, 7 * size, aqua, .48 + .4 * beam);
  }
}

function ark(b: Brush, x: number, y: number, size: number, t: number, open: number, gap = 0) {
  for (const side of [-1, 1]) {
    const unfurl = ease(open * 3);
    for (let i = 0; i < 4; i++) {
      const antenna = i === 3;
      let px = x, py = y;
      for (let j = 0; j <= 55; j++) {
        const u = j / 55, curl = sin(u * 5 + i + open);
        const a = x + side * size * (6 + unfurl * (5 * i + u * (12 + 16 * i + 6 * curl)));
        const v = y + size * (antenna ? -18 - open * (45 * u + 16 * sin(PI * u)) :
          18 + u * (12 + unfurl * (44 - 11 * i + 5 * cos(open + i))));
        b.line(px, py, a, v, i % 2 ? gold : aqua, .65);
        px = a; py = v;
      }
      b.glint(px, py, i % 2 ? gold : aqua, .54 * size);
    }
    if (open > 0) sail(b, x, y, size, side, open, t, true);
    sail(b, x, y, size, side, open, t, false);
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
      const u = t / 8, x = 92 + 225 * u ** 1.65, y = 132 - 85 * (2*u - u*u);
      const tilt = 1.4 * ease(u);
      const dx = sin(tilt), dy = cos(tilt);
      const nozzleX = x - dx * 25, nozzleY = y + dy * 25;
      for (let j = 0; j < 380; j++) {
        const f = (hash(j, 8) + t * .64) % 1;
        const w = (hash(j, 2) - .5) * (8 + 61 * f);
        const px = nozzleX + w * dy - dx * f * 80, py = nozzleY + w * dx + dy * f * 80;
        b.dot(px, py, white, (1 - f) * .75);
        if (j % 4 === 0) b.glow(px, py, 4 + 8 * f, rim, .14 * (1 - f));
      }
      for (let i = 0; i < 13; i++) {
        const col = i < 3 || i > 9 ? gold : i < 6 ? white : cool;
        b.oval(nozzleX + dx * i, nozzleY - dy * i, 6, 6, col);
      }
      ark(b, x, y, .76, t, 0);
    };
  };
}

export const wings: PixelScene = b => {
  b.space(65, [84, 55, 152]);
  b.sun(93, 88, .99);
  b.glow(216, 92, 153, [21, 100, 125], .43, 74);
  return t => {
    const open = ease((t - .5) / 6);
    ark(b, 191 + t * 2, 91 - .8 * t, .96, t, open);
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
      const y = [68, 118, 89, 128, 51][i] - 18 * wake;
      ark(b, x, y, (.11 + (i === 1 ? .28 : i === 2 ? .11 : .02)) * (1 - wake * .39), t + i, 1);
    }
  };
};
