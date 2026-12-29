import { drawLandCreature } from './landCreatures.ts';
import { drawHalo } from './halo.ts';
import { drawIceForm, drawWalkerEye } from './iceForms.ts';
import { drawStonebloom } from './stonebloom.ts';
import { drawCloudForm, drawThunderBuds } from './cloudForms.ts';
import { drawYoungNautilus } from './lineageSprites.ts';
import { msg } from '../locales/index.ts';
import { appearance, type Appearance } from './appearance.ts';
import { ease } from './hazardLight.ts';
import { pixelBrush, type SpecimenState } from './specimen.ts';

// Keep the same pigments as the sensory organs while the habitat colours take over.
export function juvenilePalette(p: SpecimenState, look: Appearance, progress: number) {
  const parent = appearance({ ...p, stage: 3, biology: p.biology.slice(0, 27) });
  const amount = 0.24 + 0.76 * ease(progress / 0.48);
  const colors = mixPigments(parent.colors, look.colors, amount);
  return { ...look, colors };
}

export function mixPigments(from: Appearance['colors'], to: readonly string[], amount: number): Appearance['colors'] {
  const channel = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  function colour(j: number) {
    return (
      '#' +
      [1, 3, 5]
        .map((i) => {
          const start = channel(from[j], i);
          return Math.round(start + amount * (channel(to[j], i) - start))
            .toString(16)
            .padStart(2, '0');
        })
        .join('')
    );
  }
  return [colour(0), colour(1), colour(2), colour(3), colour(4)];
}

// One opaque sprite per frame. Keep the limb roots behind the mantle and the eyes in front.
export function drawOrganBuds(
  c: CanvasRenderingContext2D,
  look: Appearance,
  name: string,
  t: number,
  progress: number,
  pigments?: Appearance['colors'],
) {
  const { dot, oval } = pixelBrush(c);
  const { sin, cos, round, PI } = Math;
  const f = msg.forms;
  if (name === f.kamnezvon || name === f.echolov)
    return drawLandCreature(c, name === f.kamnezvon ? 'kamnezvon' : 'echolov', t, progress * .3);
  const among = (...names: string[]) => names.includes(name);
  const wing = among(f.flapper, f.fourWinged, f.flipper);
  const leg = among(f.spider, f.crystalCrab, f.armoured);
  const column = among(f.upright, f.yeti, f.climber);
  if (name === f.iceSeal) return drawIceForm(c, t, 'iceSeal', look, 0, 0, false, progress);
  if (name === f.halo) return drawHalo(c, t, progress < .5 ? 0 : 1);
  const left = among(f.glider, f.iceWalker, f.iceBorer, f.deepSinger);
  const cold = look.env === 'water' || among(f.iceWalker, f.yeti);
  // Keep cool outlines beneath the first warm scales and inherited signal spots.
  const [ink, shade, base, lit, tip] =
    (name === f.yeti ? ['#10162f', '#465680', '#92b8d5', '#c9e6ef', '#fffbee'] : pigments) ??
    (cold
      ? ['#101d44', '#254579', '#438dba', '#89def0', '#edffff']
      : [look.colors[0], '#663657', '#c45840', '#ffac57', look.colors[4]]);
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
  } else if (name === f.cloudWhale) {
    drawCloudForm(c, t, 'cloudWhale', look, 0, -1 + progress * 0.95);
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
      const x = d * (18 + 22 * k) + beat * 4,
        y = (d ? -30 : -49) * (0.5 + 0.5 * k);
      bud(0, 4, x, y, 9);
      for (let i = 1; i <= 5; i++) dot((x * i) / 6, 4 + ((y - 4) * i) / 6, 2, i % 2 ? shade : tip);
      bud(9 * d, 9, 26 * d * k + beat * 4, (d ? 32 : 43) + 6 * progress, 4, true);
      dot(26 * d * k + beat * 4, (d ? 32 : 43) + 6 * progress, 2, accent);
    }
    bulb(0, 7, 23, 12);
    eye(0, 6);
    for (const d of [-1, 1]) {
      dot(d * 12, 9, 4, ink);
      dot(d * 12, 9, 3, '#74f6d2');
      dot(d * 12, 9, 1 + progress, ink);
    }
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
        if (four) for (let i = -1; i <= 1; i++) {
          const knee = s * (i ? 23 : 31);
          const y = i * 23;
          bud(8 * s, i * 7, knee, y, 2);
          bud(knee, y, knee + s * 9, y + (i < 0 ? -12 : 12) + 2 * beat, 2, true);
        }
        else bud(4 * s, 12, 19 * s, 34 + 9 * progress, 5, true);
        for (let i = 0; i < (four ? 2 : 1); i++) {
          const x = s * (flipper ? 48 + 6 * k : 31 + 12 * k),
            y = (i ? 21 : flipper ? 3 + progress * 14 : -19) + beat * 4;
          bud(8 * s, i ? 8 : -5, x, y, flipper ? 14 : i ? 5 : 9);
          for (let j = 1; j <= 4; j++) {
            const u = j / 5;
            const px = s * 8 + (x - s * 8) * u,
              py = (i ? 8 : -5) * (1 - u) + y * u;
            oval(px, py, 1, flipper ? 9 : 6, shade);
            dot(px, py - (flipper ? 8 : 5), 1, accent);
            if (flipper) dot(px, py + 6, 2, tip);
          }
        }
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
    oval(-2, -2, 4, 3, tip);
  } else if (leg) {
    const spider = name === f.spider,
      crab = name === f.crystalCrab;
    const n = spider ? 4 : 3;
    for (const s of [-1, 1]) {
      for (let i = 0; i < n; i++) {
        // Fan the walking legs out below the claws instead of hiding the first pair behind them.
        const y = spider ? (i - 1.5) * 13.5 : 2 + i * 8;
        const x = s * (spider ? 36 - Math.abs(y) * .3 + 5 * k : 42 - i * 6 + 4 * k);
        const foot = x + s * (spider ? 9 : 12 - i * 4);
        bud(s * 12, y * .5, x, y, 4);
        bud(x, y, foot, y + 13, 4, true);
        dot(x, y, 3, lit);
      }
      if (!spider) {
        const x = s * (28 + 7 * progress);
        bud(s * 16, 1, x, -17, 9);
        for (const d of [-1, 1]) bud(x, -16, x + d * (4 + 5 * progress), -24 - 10 * progress + beat, 6, true);
      }
    }
    bulb(0, spider ? -9 : 0, spider ? 23 : 30, spider ? 22 : 17);
    for (const d of [-1, 0, 1]) {
      if (crab) bud(d * 12, -8, d * 16, -29 + d * d * 8, 6, true);
      else bulb(d * 11, -12 + d * d * 5, 7, 7);
    }
    if (spider) bulb(0, 11, 19, 14);
    if (crab) {
      for (let i = -2; i <= 2; i++) {
        const x = i * 10, y = 1 + i * i, r = 5 - Math.abs(i);
        dot(x, y, r, ink);
        dot(x, y, r - 1, accent);
        dot(x, y, r - 2, ink);
        dot(x - 1, y - 1, 1, tip);
      }
    }
    for (const s of [-1, 1]) {
      if (!crab) eye(s * (spider ? 8 : 13), spider ? 13 : 0);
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
      bud(32, 24 + beat * 6, 47, 1, 4, true);
    }
    for (const s of [-1, 1]) {
      bud(s * 8, 6, s * 14, 29 + 10 * progress, 8);
      oval(s * 14, 29 + 10 * progress, 9, 4, lit);
      const hand = s * (fur ? 33 : climb ? 31 : 26);
      bud(s * 12, -8, hand, 17 + beat * s * 3, fur ? 10 : 7);
      bulb(hand, 19 + beat * s * 3, 6, 6);
      bulb(s * 17, -7, 8, 9);
      if (fur) {
        for (let j = 0; j < 3; j++) {
          const x = s * (18 + 5 * j);
          oval(x, j * 5 - 3, 6, 9, lit);
          oval(x - 1, j * 5 - 6, 4, 5, tip);
        }
      }
      if (climb) for (let j = -1; j <= 1; j++) bud(hand, 19 + beat * s * 3, hand + 5 * j, 28 + beat * s * 3, 2, true);
    }
    bulb(0, 1, 18, 20);
    if (fur) {
      // A soft ruff meets the shoulder fur and tapers down the chest.
      for (let j = -14; j <= 14; j++) {
        const d = Math.abs(j);
        const hem = round(13 - .63 * d + 2 * cos(j * 1.25) + beat);
        for (let y = -8; y <= hem; y++) {
          const edge = hem - y;
          dot(j, y, 0, edge < 2 ? base : edge < 5 || d > 11 ? lit : tip);
        }
      }
    } else {
      oval(0, 4, 11, 12, base);
      oval(0, 2, 9, 9, lit);
    }
    bulb(0, -20, 17, 15);
    if (fur) {
      for (let j = -2; j <= 2; j++) {
        oval(j * 6, -32 + j * j * 2, 6, 5 + progress * 3, lit);
        oval(j * 6 - 1, -34 + j * j * 2, 4, 3, tip);
      }
    }
    oval(0, -18, 15, 11, fur ? '#283354' : lit);
    for (const s of [-1, 1]) {
      const x = s * 7;
      dot(x, -21, 4, ink);
      dot(x, -21, 2, fur ? '#ffbe66' : '#522437');
      dot(x - 1, -22, 1, tip);
      if (climb) bulb(s * 17, -19, 4, 5);
    }
    oval(0, -15, 6, 4, fur ? shade : base);
    oval(0, -16, 3, 2, ink);
  } else if (name === f.glider) {
    // Young dragonflies have two independent wing pairs and a forked tail.
    const sway = sin(t * 2.5);
    for (const side of [-1, 1]) {
      for (let pair = 0; pair < 2; pair++) {
        const flap = sin(t * 5.1 - pair * 1.65);
        const length = round((pair ? 23 : 30) + 10 * progress + 4 * flap);
        for (let j = 0; j <= length; j++) {
          const u = j / length;
          const x = 12 - pair * 17 - (10 + 16 * pair) * u;
          const y = side * (4 + j);
          const r = 1 + 8 * sin(PI * u) ** .7;
          oval(x, y, r + 1, 1, '#13566a');
          oval(x, y, r, 1, pair ? '#199e93' : '#68e7bd');
          dot(x + r * .4, y, 1, '#d3ffe2');
          if (j % 6 === 1) oval(x - r * .36, y, r * .6, 0, '#13566a');
        }
      }
      bud(-41 - 10 * progress, sway * 5, -56 - 10 * progress, side * 9 + sway * 5, 5, true);
      bud(26 + side * 6, -8, 18 + side * 6, -25 - progress * 5 + beat, 3, true);
    }
    for (let i = 5; i > 0; i--) {
      const u = i / 5;
      bulb(-u * (41 + 10 * progress), u * (sway * 5 + 6 * sin(PI*u)), 7, 11 - i);
    }
    for (let i = 0; i < 3; i++) bud(3 + 7*i, 9, 8 + 7*i, 21 + 2*sin(5*t+i), 3, true);
    bulb(5, 0, 20, 15);
    bulb(28, -3, 16, 13);
    bulb(41, 2, 8, 5);
    eye(32, -5);
    oval(4, -2, 9, 3, lit);
  } else if (name === f.combTail) {
    // The crest grows from the back. Keep the flank clear between the two leg pairs.
    const crest = 5 + round(2 * progress);
    const tailLength = round(31 + 12 * progress);
    for (let i = tailLength; i >= 0; i--) {
      const u = i / tailLength;
      const y = 3 + 9 * sin(PI * u) + 6 * u * sin(3*t + u * 2);
      const r = round(10 - 8 * u);
      oval(-23-i, y, 2, r + 2, ink);
      oval(-23-i, y, 2, r, base);
      dot(-23-i, y-r+1, 1, lit);
    }
    function legs(front: boolean) {
      for (const d of [-1, 1]) {
        const hip = 19*d - 4;
        const foot = hip + (front ? 1 : -1) * 9;
        const knee = (hip + foot)/2 - 7;
        const y = front ? 30 : 26;
        bud(hip, 5, knee, 19, 7);
        bud(knee, 19, foot, y, 5);
        oval(foot + 3, y, 8, 3, ink);
        oval(foot + 3, y - 1, 7, 2, front ? lit : shade);
      }
    }
    legs(false);
    for (let i = 0; i < crest; i++) {
      const u = i / (crest - 1);
      const x = -26 + u * 46;
      const y = -14 - (10 + 3 * progress) * sin(PI * u);
      bud(x, -6, x - 5, y, 5, true);
      dot(x-5, y, 2, accent);
    }
    bulb(-3, 0, 35, 16);
    oval(-3, 7, 25, 4, lit);
    legs(true);
    bulb(32, -6, 17, 13);
    bud(39, -5, 50 + 6 * progress, -3, 7);
    oval(45 + 3 * progress, 0, 9 + 3 * progress, 1, ink);
    dot(49 + 6 * progress, -5, 1, shade);
    eye(34, -9);
  } else {
    const singer = name === f.deepSinger;
    const walker = name === f.iceWalker,
      scraper = name === f.iceBorer;
    const bird = name === f.fanWing;
    if (walker) {
      for (const i of [-1, 0, 1]) {
        bud(i * 19, 3, i * 22, 30, 8);
        oval(i * 22, 30, 10, 3, lit);
        bud(i * 13, -5, i * 13 - 4, -28 * k, 5, true);
      }
    } else if (!scraper) {
      for (const s of [-1, 1]) {
        bud(-19, 0, -53, 16 * s + beat * 5, 9, true);
        if (singer) bud(5 * s, 5, 17 * s - 12, 31 + beat * s * 4, 8, true);
        else {
          const foot = s * 17;
          bud(13 * s, 9, foot, 30, 7);
          bud(foot, 30, foot + 9, 31, 4, true);
        }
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
    if (bird) {
      for (let j = 0; j < 3; j++) bud(1, 1, -29 - j * 4, 4 + j * 4, 5, true);
    }
    if (walker || scraper) {
      for (let i = -2; i <= 1; i++) {
        const y = walker ? -5 + i * i * 2 + round(beat) : 0;
        bulb(i * 12, y, 10, (walker ? 16 : 14) - Math.abs(i) * 2);
        dot(i * 12 + 2, y + 5, 2, accent);
      }
    }
    if (walker) {
      bulb(25, 1, 15, 11);
      drawWalkerEye(c, t, 28, 0, true);
    } else {
      if (bird) {
        bud(33, -10, 49, -6, 6, true);
        for (const i of [-1, 0, 1]) bud(17, -16, 8 + i * 7, -31 + i * 2, 3, true);
      }
      bulb(25, bird ? -13 : -3, 14, 13);
      if (singer) {
        oval(21, 5, 15, 6, ink);
        for (let j = 0; j < 7; j++) oval(9 + j * 4, 5, 1, 4, '#95ffed');
      }
      eye(25, bird ? -14 : singer ? -7 : -4);
    }
  }
  c.restore();
}

// The fin membranes trail the leading edge. Each moult extends the tail and fin rays.
function drawFlipperLarva(c: CanvasRenderingContext2D, look: Appearance, t: number, instar: number) {
  const { box, dot, oval } = pixelBrush(c);
  const [ink, shade, skin, light, tip] = look.colors;
  const { sin, PI } = Math;
  const beat = t * 3;
  const span = 28 + instar * 6;
  for (const side of [-1, 1]) {
    for (let i = 0; i <= span; i++) {
      const f = i / span;
      const x = side * (8 + i);
      const lead = -12 + 19 * f * f + 9 * f * sin(beat - 2 * f);
      const depth = 1 + (1 - f) * 13 + 9 * sin(PI * f);
      box(x, lead, 1, depth + 2, ink);
      box(x, lead + 1, 1, depth, shade);
      box(x, lead + 1, 1, depth * .62, skin);
      for (let j = 1; j <= instar + 3; j++) {
        const y = lead + depth * j / (instar + 4);
        dot(x, y, 0, j % 2 ? light : shade);
      }
      dot(x, lead + 1, 0, light);
      if (i % 6 === 2) dot(x, lead + 2, 0, tip);
    }
    for (let i = 0; i < 21; i++) {
      const x = side * (5 + i * .65 + sin(t + i * .16) * i * .17);
      dot(x, -19 - i, i < 7 ? 1 : 0, i < 12 ? skin : light);
    }
  }

  const segments = 4 + instar;
  for (let i = segments; i >= 0; i--) {
    const x = sin(beat - i * .48) * i * .82;
    const y = 5 + i * 5;
    const r = 11 - i;
    if (i === segments) {
      for (const side of [-1, 1]) {
        for (let j = 0; j < 12; j++) {
          const u = x + side * j * .8;
          oval(u, y + j, 1, 5 - j * .35, shade);
          dot(u, y + j - 1, 1, light);
        }
      }
    }
    oval(x, y, r + 1, 5, ink);
    oval(x, y, r, 4, shade);
    oval(x, y - 1, r - 2, 3, skin);
    oval(x, y + 1, r - 3, 1, light);
  }

  oval(0, -9, 15, 20, ink);
  oval(0, -10, 14, 18, shade);
  oval(0, -12, 12, 16, skin);
  oval(0, -15, 8, 12, light);
  oval(0, -11, 5, 14, skin);
  for (const side of [-1, 1]) {
    const x = side * 11;
    oval(x, -18, 3, 5, ink);
    oval(x, -18, 2, 3, shade);
    dot(x, -19, 1, ink);
    dot(x - 1, -20, 0, tip);
    for (let i = 0; i < 4; i++) {
      const y = -10 + i * 4;
      for (let j = 0; j < 6; j++) dot(side * (5 + j), y - j * .5, 0, shade);
      dot(side * 11, y, 0, tip);
    }
  }
}

export function drawPlanktonLarva(
  c: CanvasRenderingContext2D,
  look: Appearance,
  t: number,
  crab: boolean,
  instar: number,
) {
  if (!crab) return drawFlipperLarva(c, look, t, instar);
  const { dot, oval } = pixelBrush(c);
  const [ink, shade, skin, light, tip] = look.colors;
  const { sin } = Math;
  const rim = instar >= 2 ? '#ffb55e' : light;
  const signal = '#ddff89';
  for (const side of [-1, 1]) {
    // Three walking legs and one pincer.
    for (let j = 0; j < 4; j++) {
      const beat = sin(3 * t + j + side * .3);
      const root = j * 7 - 11;
      const length = 24 + instar * 3;
      for (let i = 0; i <= length; i++) {
        const f = i / length;
        const x = side * (15 + i);
        const sweep = j ? (j - 1) * 5 + 6 : -14;
        const y = root + f * (beat * 4 + sweep);
        const h = 3 - f;
        oval(x, y, 1, h + 1, ink);
        oval(x, y, 1, h, skin);
        dot(x, y - h + 1, 1, rim);
        if (i % 8 === 4) dot(x, y, 1, signal);
        if (i === length) {
          dot(x, y, 3, rim);
          if (!j && instar)
            for (const d of [-1, 1]) for (let n = 0; n < instar * 3; n++) dot(x + n * d * .6, y - n, 2, rim);
        }
      }
    }
    const a = side * (14 + instar * 2 + sin(t) * 3);
    for (let i = 0; i < 20; i++) dot((a * i) / 20, -11 - i, 1, skin);
    dot(a, -31, 3, signal);
  }
  for (let i = 0; i < instar + 1; i++) {
    const y = 15 + i * 5,
      w = 13 - i * 2;
    oval(0, y, w + 1, 6, ink);
    oval(0, y, w, 4, skin);
    oval(0, y, w - 2, 1, light);
  }
  const w = 30;
  oval(0, 0, w + 2, 20, ink);
  oval(0, 0, w, 18, rim);
  oval(0, 0, w - 2, 16, shade);
  oval(0, -3, w - 4, 12, skin);
  for (const d of [-1, 1]) {
    const x = d * (w - 9);
    dot(x, -6, 5 + instar, ink);
    dot(x, -6, 3 + instar, signal);
    dot(x, -6, 2 + instar, ink);
    dot(x - 1, -8, 1, tip);
    for (let i = 0; i < 3; i++) dot(d * (7 + i * 4), 5 + i, 1, rim);
  }
  oval(0, 5, 6, 5, light);
  dot(0, 4, 3, signal);
}
