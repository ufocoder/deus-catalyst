import { drawStonebloom } from './stonebloom.ts';
import { drawThunderBuds } from './cloudForms.ts';
import { drawYoungNautilus } from './lineageSprites.ts';
import { msg } from '../locales/index.ts';
import { appearance, type Appearance } from './appearance.ts';
import { ease } from './hazardLight.ts';
import { pixelBrush, type SpecimenState } from './specimen.ts';

// Keep the same pigments as the sensory organs while the habitat colours take over.
export function juvenilePalette(p: SpecimenState, look: Appearance, progress: number) {
  const parent = appearance({ ...p, stage: 3, biology: p.biology.slice(0, 27) });
  const amount = 0.24 + 0.76 * ease(progress / 0.48);
  const channel = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  function colour(j: number) {
    return (
      '#' +
      [1, 3, 5]
        .map((i) => {
          const start = channel(parent.colors[j], i);
          return Math.round(start + amount * (channel(look.colors[j], i) - start))
            .toString(16)
            .padStart(2, '0');
        })
        .join('')
    );
  }
  const colors: Appearance['colors'] = [colour(0), colour(1), colour(2), colour(3), colour(4)];
  return { ...look, colors };
}

// These paired folds depend only on the chosen environment. No future gait is assumed.
export function drawFolds(c: CanvasRenderingContext2D, look: Appearance, t: number, length: number) {
  const { dot } = pixelBrush(c);
  const {
    colors: [ink, , skin, light],
    pigment,
    env,
  } = look;
  for (const s of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i <= 24 * length; i++) {
        const f = i / 24;
        const x = s * (10 + j * 9 + f * (env === 'land' ? 12 : 33));
        const y =
          env === 'land'
            ? 8 + j * 4 + f * (33 + 3 * Math.sin(t * 4 + s + j))
            : (j ? 1 : -1) * (6 + f * (24 + 4 * Math.sin(t * 3 + s)));
        const r = Math.round(7 - 4 * f);
        dot(x, y, r + 1, ink);
        dot(x, y, r, skin);
        dot(x - 1, y - 2, r - 2, i === 24 ? pigment : light);
      }
    }
  }
}

// One opaque sprite per frame. Keep the limb roots behind the mantle and the eyes in front.
export function drawOrganBuds(
  c: CanvasRenderingContext2D,
  look: Appearance,
  name: string,
  t: number,
  progress: number,
) {
  const { dot, oval } = pixelBrush(c);
  const { sin, cos, round, PI } = Math;
  const f = msg.forms;
  const among = (...names: string[]) => names.includes(name);
  const wing = among(f.flapper, f.fourWinged, f.flipper);
  const leg = among(f.spider, f.crystalCrab, f.armoured);
  const column = among(f.upright, f.yeti, f.climber);
  const left = among(f.glider, f.iceSeal, f.iceWalker, f.iceBorer, f.deepSinger);
  const cold = look.env === 'water' || among(f.iceWalker, f.yeti);
  // Keep cool outlines beneath the first warm scales and inherited signal spots.
  const [ink, shade, base, lit, tip] = cold
    ? ['#101d44', '#254579', '#438dba', '#89def0', '#edffff']
    : [look.colors[0], '#663657', '#c45840', '#ffac57', look.colors[4]];
  const accent = cold ? '#62ffe2' : look.pigment;
  const k = 0.48 + 0.52 * progress,
    beat = sin(t * 3);
  function bulb(x: number, y: number, w: number, h: number) {
    x = round(x);
    y = round(y);
    w = round(w);
    h = round(h);
    oval(x, y, w + 2, h + 2, ink);
    oval(x, y, w, h, shade);
    oval(x, y - 2, w - 1, h - 2, base);
    oval(x - 2, y - h * 0.52, w * 0.72, h * 0.33, lit);
    oval(x - w * 0.35, y - h * 0.62, w * 0.25, 1, tip);
  }
  function bud(x: number, y: number, u: number, v: number, r: number, point = false) {
    const steps = Math.ceil(Math.hypot(u - x, v - y)) || 1;
    for (let pass = 0; pass < 3; pass++)
      for (let i = 0; i <= steps; i++) {
        const a = i / steps,
          b = round(r * (1 - (point ? 0.93 : 0.4) * a));
        if (b + 1 < pass) continue;
        dot(
          x + (u - x) * a,
          y + (v - y) * a - (pass === 2 ? 2 : 0),
          pass === 0 ? b + 2 : pass === 1 ? b : b * 0.55,
          [ink, base, lit][pass],
        );
      }
  }
  function cells(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      const u = i - (count - 1) / 2;
      const cy = y + 2 * sin(t * 2 + u);
      oval(x + u * 7, cy, 3, 3, shade);
      dot(x + u * 7, cy - 1, 2, i % 2 ? accent : tip);
    }
  }
  function eye(x: number, y: number) {
    dot(x, y, 6, ink);
    dot(x, y, 4, accent);
    dot(x, y, 3, ink);
    dot(x - 2, y - 2, 1, tip);
  }
  c.save();
  c.translate(0, name === f.iceWalker ? 0 : round(beat * 1.5));
  if (left) c.scale(-1, 1);
  if (name === f.sixLegged) {
    drawStonebloom(c, look, t, 0.08 + progress * 0.14);
  } else if (name === f.lightSail) {
    // Two air sacs flatten into veined leaves around the segmented axis.
    for (const side of [-1, 1]) {
      const span = round(30 + 15 * progress);
      for (let j = 0; j <= span; j++) {
        const u = j / span;
        const x = side * (7 + j);
        const y = 8 - (23 + progress * 12 + beat * 4) * u;
        const h = round(2 + 14 * sin(PI * u) ** 0.65);
        const vein = y - 0.33 * h;
        oval(x, y, 0, h + 2, ink);
        oval(x, y, 0, h, '#136858');
        oval(x, vein, 0, h * 0.65, '#37ad74');
        dot(x, y - h, 1, lit);
        dot(x, y, 1, '#e3ff94');
        if (j % 9 === 4) {
          for (let i = 1; i < h * 0.78; i++) dot(x - side * i * 0.55, y + i, 0, '#98ed9a');
        }
      }
      bulb(side * 20, -14, 10, 10);
      for (let i = 0; i < 3; i++) {
        const x = side * (12 + 5 * i);
        bud(x, 6, x + side * 4 + beat * 3, 25 - 4 * i, 2, true);
      }
    }
    for (let i = 4; i >= 0; i--) {
      const y = i * 10 - 13;
      const r = 14 - 2 * i;
      oval(0, y, r + 2, 8, ink);
      oval(0, y, r, 6, base);
      oval(0, y - 2, r - 2, 3, lit);
      dot(0, y - 2, 2, accent);
    }
    bulb(0, -21, 10, 9);
  } else if (name === f.thunder) {
    drawThunderBuds(c, t, progress);
  } else if (name === f.webbedOctopus) {
    drawYoungNautilus(c, t, 5);
  } else if (name === f.balloon || name === f.skyReef) {
    // The three lift chambers survive the transition, even as the colony spreads.
    const reef = name === f.skyReef;
    for (let i = -4; i <= 4; i++) {
      const length = round(37 - Math.abs(i) * 3 + progress * 6);
      for (let j = 0; j <= length; j++) {
        const x = i * (reef ? 10 : 7) + sin(t * 2 + i - j * 0.19) * j * 0.13;
        dot(x, j, 1, j % 9 === 1 ? tip : reef ? '#59d6bd' : lit);
        if (j === length) dot(x, j, 2, accent);
      }
    }
    for (const i of [-1, 1, 0]) {
      const x = i * (reef ? 22 : 24),
        y = i ? -10 : -18;
      bulb(x, y, i ? 16 : 21, reef ? 16 : 21 + 6 * k);
      for (const d of [-1, 0, 1]) dot(x + d * 5, y + 7 - d * d, 2, accent);
    }
    for (let i = -3; i <= 3; i++) {
      const x = i * (reef ? 14 : 10),
        y = 8 - i * i * 0.6 + beat;
      if (reef) {
        for (const d of [-1, 0, 1]) {
          const u = x + d * 5 + beat;
          bud(x, y, u, y - 15 + d * d * 5, 3, true);
          dot(u, y - 15 + d * d * 5, 3, '#ff9875');
        }
        oval(x, y, 12, 10, ink);
        oval(x, y - 1, 11, 8, '#287d87');
        oval(x - 2, y - 4, 7, 4, '#73dfbb');
      } else bulb(x, y, 7, 7);
    }
  } else if (name === f.vortex) {
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3 + t * 0.48,
        arc = 0.45 + 0.21 * k;
      for (let pass = 0; pass < 3; pass++)
        for (let j = 0; j <= 33; j++) {
          const u = j / 33,
            r = 10 + u * (28 + 7 * k),
            v = a - arc * u;
          const w = 2 + 8 * sin(PI * u);
          dot(r * cos(v), r * sin(v), pass === 0 ? w + 2 : pass === 1 ? w : w * 0.45, [ink, base, lit][pass]);
        }
      for (let j = 1; j <= 4; j++)
        dot((13 + 6 * j) * cos(a - (arc * j) / 5), (13 + 6 * j) * sin(a - (arc * j) / 5), 1, tip);
    }
    bulb(0, 0, 19, 17);
    for (const i of [-1, 0, 1]) bulb(i * 10, -6 + 4 * i * i, 7, 7);
    dot(0, 5, 5, accent);
  } else if (name === f.lightWeaver) {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 42; i++) {
        const x = s * (12 + 30 * sin(i * 0.04) + 4 * sin(t * 2 - i * 0.15));
        dot(x, i, 1, i % 9 < 3 ? accent : lit);
      }
    }
    bulb(0, -6, 32, 31);
    for (let j = -2; j <= 2; j++)
      for (let i = 0; i <= 60; i++) {
        const a = (PI * i) / 60;
        dot(14 * j * sin(a), -6 + 29 * cos(a), 1, i % 8 < 3 ? '#ffc9ef' : lit);
      }
    for (let i = -29; i <= 29; i++) dot(i, 2 - 0.01 * i * i + beat, 3, ink);
    for (let i = -29; i <= 29; i++) {
      const y = 2 - 0.01 * i * i + beat;
      dot(i, y, 1, sin(t * 2 + i * 0.2) > 0.4 ? tip : accent);
    }
  } else if (name === f.sail) {
    for (const d of [-1, 0, 1]) {
      const x = d * 38 * k + beat * 4,
        y = (d ? -28 : -46) * k;
      bud(0, 4, x, y, 13);
      for (let i = 1; i <= 5; i++) dot((x * i) / 6, 4 + ((y - 4) * i) / 6, 2, i % 2 ? shade : tip);
      bud(9 * d, 9, 26 * d * k + beat * 4, (d ? 34 : 45) * k, 4, true);
      dot(26 * d * k + beat * 4, (d ? 34 : 45) * k, 2, accent);
    }
    bulb(0, 7, 29, 14);
    for (let i = -2; i <= 2; i++) oval(i * 9, 7 + i * i, 3, 5, i ? accent : tip);
  } else if (wing || name === f.lightTrap) {
    const sieve = name === f.lightTrap;
    for (const s of [-1, 1]) {
      if (sieve) {
        for (let i = 0; i < 8; i++) {
          const x = s * (13 + i * 5),
            y = -40 + i * 3 + beat * 3;
          bud(9 * s, -6, x, y, 2, true);
          dot(x, y, 2, i % 2 ? accent : '#ffd77c');
        }
        for (let i = 0; i < 3; i++) bud(6 * s, 9, (11 + 6 * i) * s + beat * 4, 38 - i * 5, 3, true);
      } else {
        const four = name === f.fourWinged,
          flipper = name === f.flipper;
        for (let i = 0; i < (four ? 2 : 1); i++) {
          const x = s * (31 + 12 * k),
            y = (i ? 21 : flipper ? 16 : -19) + beat * 4;
          bud(8 * s, i ? 8 : -5, x, y, i ? 5 : 9);
          for (let j = 1; j <= 4; j++) {
            const u = j / 5;
            const px = s * 8 + (x - s * 8) * u,
              py = (i ? 8 : -5) * (1 - u) + y * u;
            oval(px, py, 1, 6, shade);
            dot(px, py - 5, 1, accent);
          }
        }
        if (four) for (let i = -1; i <= 1; i++) bud(8 * s, i * 7, 30 * s, 12 + i * 14, 3, true);
        else bud(4 * s, 10, 14 * s, 34 * k, 5, true);
        bud(s * 6, -15, s * 16, -34 + beat, 3, true);
        dot(s * 16, -34 + beat, 3, accent);
      }
    }
    for (let i = 3; i > 0; i--) bulb(0, 9 + i * 7, 13 - i, 6);
    bulb(0, 0, 17, 17);
    oval(0, 1, 8, 11, sieve ? '#43d2bf' : lit);
    bulb(0, -16, 18, 11);
    if (sieve) {
      oval(0, -15, 14, 7, ink);
      for (let j = -2; j <= 2; j++) oval(j * 5, -15, 1, 4, '#ffd77c');
    } else for (const s of [-1, 1]) eye(s * 11, -17);
    cells(0, 3, 3);
  } else if (leg) {
    const spider = name === f.spider,
      crab = name === f.crystalCrab;
    const n = spider ? 4 : 3;
    for (const s of [-1, 1]) {
      for (let i = 0; i < n; i++) {
        const y = (i - (n - 1) / 2) * 10;
        const x = s * (36 - Math.abs(y) * 0.4 + 5 * k);
        bud(s * 12, y * 0.6, x, y * 1.35, 5);
        bud(x, y * 1.35, x + s * 9, y * 1.6 + 12 + sin(t * 3 + i) * 3, 4, true);
        dot(x, y * 1.35, 3, lit);
      }
      if (!spider) {
        const x = s * 33;
        bud(s * 16, 1, x, -17, 9);
        for (const d of [-1, 1]) bud(x, -16, x + d * 8, -33 + beat, 6, true);
      }
    }
    bulb(0, spider ? -9 : 0, spider ? 23 : 30, spider ? 22 : 17);
    for (const d of [-1, 0, 1]) {
      if (crab) bud(d * 12, -8, d * 16, -29 + d * d * 8, 6, true);
      else bulb(d * 11, -12 + d * d * 5, 7, 7);
    }
    if (spider) bulb(0, 11, 19, 14);
    for (const s of [-1, 1]) {
      eye(s * (spider ? 8 : 13), spider ? 13 : 0);
      if (spider) {
        dot(s * 15, 7, 2, tip);
        bud(s * 5, 20, s * 6, 28, 3, true);
      }
    }
  } else if (column) {
    const fur = name === f.yeti,
      climb = name === f.climber;
    if (climb) {
      bud(0, 10, 32, 24 + beat * 6, 6);
      bud(32, 24 + beat * 6, 43, 6, 4, true);
    }
    for (const s of [-1, 1]) {
      bud(s * 8, 6, s * 14, 35 * k, 8);
      oval(s * 14, 35 * k, 9, 4, lit);
      const hand = s * (fur ? 33 : climb ? 31 : 26);
      bud(s * 12, -8, hand, 17 + beat * s * 3, fur ? 10 : 7);
      bulb(hand, 19 + beat * s * 3, 6, 6);
      bulb(s * 17, -7, 8, 9);
      if (fur) for (let j = 0; j < 3; j++) bud(19 * s, -7 + j * 7, (31 + j * 4) * s, 4 + j * 9, 5, true);
      if (climb) for (let j = -1; j <= 1; j++) bud(hand, 19 + beat * s * 3, hand + 5 * j, 28 + beat * s * 3, 2, true);
    }
    bulb(0, 1, 18, 20);
    for (let j = -1; j <= 1; j++) oval(0, 4 + j * 6, 10 - j, 2, j ? shade : accent);
    cells(0, 4, 3);
    bulb(0, -20, 17, 15);
    if (fur) for (let j = -2; j <= 2; j++) bud(j * 6, -26, j * 8, -39 + 2 * j * j, 5, true);
    oval(0, -18, 14, 8, ink);
    for (const s of [-1, 1]) oval(s * 6, -19, 3, 2, accent);
  } else {
    const whale = name === f.cloudWhale,
      seal = name === f.iceSeal,
      singer = name === f.deepSinger;
    const walker = name === f.iceWalker,
      scraper = name === f.iceBorer,
      dragon = name === f.glider;
    const bird = name === f.fanWing;
    if (walker) {
      for (const i of [-1, 0, 1]) {
        bud(i * 19, 3, i * 20, 24, 8);
        oval(i * 20, 24, 10, 3, lit);
        bud(i * 13, -5, i * 13 - 4, -28 * k, 5, true);
      }
    } else if (!scraper) {
      for (const s of [-1, 1]) {
        bud(-19, 0, -53, 16 * s + beat * 5, 9, true);
        if (dragon) {
          bud(4, 0, -14, 40 * s * k + beat * 4, 10);
          bud(-12, 0, -35, 31 * s * k + beat * 3, 7);
          for (let j = 0; j < 20; j++) {
            const u = j / 20;
            dot(-5 - 9 * u, (16 + 24 * u) * s * k + beat * 4, 2, '#4bd8bc');
            dot(-25 - 10 * u, (16 + 15 * u) * s * k + beat * 3, 1, '#91f4d0');
          }
        } else if (seal || whale || singer) bud(5 * s, 5, 17 * s - 12, 31 + beat * s * 4, 8, true);
        else bud(13 * s, 9, s * 17 + beat * 4, 30, 7);
      }
    }
    if (scraper)
      for (const d of [-1, 1])
        for (let i = -2; i <= 1; i++) {
          const x = i * 12;
          bud(x, 0, x - 6, (24 + beat * 2) * d, 4);
          dot(x - 6, (24 + beat * 2) * d, 2, accent);
        }
    if (singer) {
      bud(12, -5, 30, -32 * k, 4);
      dot(30, -32 * k, 6, accent);
      dot(30, -32 * k, 3, tip);
    }
    if (scraper)
      for (const d of [-1, 1]) {
        bud(20, 0, 42, d * 22, 6);
        oval(42, d * 22, 8, 5, '#ffb566');
        for (const i of [-1, 0, 1]) oval(42 + i * 4, d * 19, 1, 4, tip);
      }
    bulb(0, 0, 37, walker ? 21 : 18);
    if (whale) for (const j of [-1, 0, 1]) bulb(-8 + j * 14, -13 + j * j * 2, 9, 7);
    if (bird || name === f.combTail) {
      for (let j = 0; j < 3; j++) bud(1, 1, -29 - j * 4, 4 + j * 4, 5, true);
    }
    if (walker || scraper || dragon) {
      for (let i = -2; i <= 1; i++) {
        const y = walker ? -5 + i * i * 2 + round(beat) : 0;
        bulb(i * 12, y, 10, (walker ? 16 : 14) - Math.abs(i) * 2);
        dot(i * 12 + 2, y + 5, 2, accent);
      }
    }
    if (walker) {
      bulb(25, 1, 15, 11);
      oval(28, 0, 13, 6, ink);
      for (let i = -1; i <= 1; i++) oval(28 + i * 6, 0, 2, 3, accent);
    } else {
      if (bird) {
        bud(33, -10, 49, -6, 6, true);
        for (const i of [-1, 0, 1]) bud(17, -16, 8 + i * 7, -31 + i * 2, 3, true);
      }
      if (!whale) bulb(25, bird ? -13 : -3, seal ? 17 : 14, seal ? 16 : 13);
      if (whale || singer) {
        oval(21, 5, 15, 6, ink);
        for (let j = 0; j < 7; j++) oval(9 + j * 4, 5, 1, 4, '#95ffed');
      }
      eye(25, bird ? -14 : whale || singer ? -7 : -4);
      if (seal) for (let i = -1; i <= 1; i++) bud(33, 2 + i * 3, 49, 2 + i * 6, 1, true);
      if (name === f.combTail) for (let i = -2; i <= 1; i++) bud(i * 9, -11, i * 10 - 4, -24 + beat, 4, true);
      if (!scraper && !dragon) cells(-10, 1, 5);
    }
  }
  c.restore();
}
