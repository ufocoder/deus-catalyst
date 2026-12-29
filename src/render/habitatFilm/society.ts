import type { SocietyFilm } from '../../game/films';
import type { SpecimenState } from '../specimen';
import { settlementArt } from '../settlement';
import { filmCreature } from './filmCreature';
import { layer, W, H } from './landscape';
import { filmStage } from './stage';

const { sin, cos, PI, round, abs } = Math;

export function societyFilm(
  output: CanvasRenderingContext2D,
  specimen: SpecimenState,
  scene: SocietyFilm,
  choices: readonly number[],
) {
  const p = { ...specimen, stage: 10, phase: 4 };
  const { c, start, finish, plan, land, smooth, glow, oval, line, box, mix, alpha, flare } = filmStage(output, p);
  const animal = filmCreature(c, p);
  const decision = choices.at(-1)!;
  const dark = '#241637',
    gold = '#ffae49',
    pearl = '#fff4af';

  function member(t: number, x: number, y: number, size: number, direction: number) {
    const lean = sin(t * 3 + x * 0.02);
    if (land) oval(x, y, size * 45, 3, '#09092194');
    animal(t, x, y + (land ? 0 : 4 * lean), size, land ? 0 : lean * 0.075, land, direction < 0);
  }

  function food(x: number, y: number) {
    glow(x, y, 15, '#ffb93599');
    oval(x, y, 5, 5, dark);
    oval(x, y, 4, 4, '#e95c30');
    oval(x - 1, y - 1, 3, 3, gold);
    oval(x - 2, y - 2, 1, 1, pearl);
  }

  function gathering(t: number) {
    start(t, 0.08 * smooth(0.2, 4.7, t));
    const crowd = decision === 0;
    const hunting = decision === 1;
    const arrive = smooth(0.15, 2.85, t);
    const leave = smooth(3.75, 6.25, t);
    const near = arrive - leave * (crowd ? 0 : hunting ? 0.72 : 1);
    const floor = land ? 186 : 137;
    const count = crowd ? 5 : 4;
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1;
      const front = i >= 2 && i < 4;
      const shift = side * mix(front ? 132 : 169, front ? 53 : 116, near);
      const x = i === 4 ? 200 : 200 + shift;
      const y = land
        ? floor - (front ? 0 : 5)
        : i === 4
          ? floor - 49 - 38 * (1 - near)
          : floor - (front ? 0 : 30);
      const size = front ? 0.62 : 0.44;
      member(t, x, y, i === 4 && land ? 0.3 + 0.14 * arrive : size, side * (leave > 0.15 && !crowd ? 1 : -1));
      if (hunting && leave > 0) food(mix(200, x, leave), floor - 7 - leave * (front ? 4 : 33));
    }
    const supply = 1 - (hunting ? smooth(2.6, 4, t) : 0);
    for (let i = 0; i < 9 * supply; i++) {
      food(200 + 12 * cos(i * 2.4), floor - 3 - 4 * (i % 3) + sin(i) * 3);
    }
    finish(t);
  }

  function succession(t: number) {
    start(t, 0.06 * smooth(0, 5, t));
    // The amber staff marks the current speaker. Votes travel towards the elected representative.
    const heir = decision === 0;
    const elect = decision === 1;
    const count = heir ? 4 : 5;
    const floor = land ? 186 : 146;
    const points = Array.from({ length: count }, (_, i) => ({
      x: (heir ? 74 : 52) + i * (heir ? 84 : 74),
      y: floor - (land ? 4 : 16) * sin((i * PI) / (count - 1)),
    }));
    const turns = heir ? [1, 2] : elect ? [0, 2] : [0, 1, 2, 3, 4];
    const cycle = smooth(elect ? 2.5 : 0.6, 5.2, t) * (turns.length - 1);
    const k = Math.min(turns.length - 2, Math.floor(cycle));
    const f = smooth(0.12, 0.88, cycle - k);
    const a = points[turns[k]],
      b = points[turns[k + 1]];
    const x = mix(a.x, b.x, f);
    const arc = sin(f * PI);
    const y = mix(a.y, b.y, f) - (land ? 60 : 46) - 38 * arc;
    const side = (i: number) => i < 2 ? 1 : -1;
    const offset = mix(side(turns[k]), side(turns[k + 1]), f) * (land ? 22 : 34);
    points.forEach((v, i) => {
      const active = (i === turns[k] ? 1 - f : i === turns[k + 1] ? f : 0);
      alpha(active, () => {
        glow(v.x, v.y - (land ? 33 : 0), 55, '#ffb84a99');
        if (land) oval(v.x, v.y, 22, 2, '#ffc35d');
      });
      member(t, v.x, v.y, heir && i === 2 ? 0.33 + 0.15 * f : 0.51 + 0.1 * active, i < 2 ? 1 : -1);
      if (elect && i !== 2) {
        const vote = smooth(0.65 + i * 0.24, 2.4 + i * 0.24, t);
        const vx = mix(v.x, 200 + (i - 2) * 6, vote);
        const vy = mix(v.y - 40, floor + 1, vote) - 15 * sin(PI * vote);
        alpha(smooth(0.45, 0.8, t) - smooth(3.1, 4.35, t), () => {
          glow(vx, vy, 14, '#6dffef99');
          oval(vx, vy, 4, 4, dark);
          oval(vx, vy, 3, 3, '#adfff8');
        });
      }
    });
    // A bronze fork holds a faceted crystal. Tilt the staff in transit,
    // keeping the grip beside the speaker when the handover is complete.
    c.save();
    c.translate(round(x + offset), round(y + 1.5 * sin(t * 3)));
    c.rotate(.33 * arc - .08 * offset / 30);
    glow(0, -3, 25 + 4 * sin(t * 4), '#61ffee7a');
    box(-2, 5, 5, 37, dark);
    box(-1, 6, 3, 35, '#854229');
    box(-1, 7, 1, 33, gold);
    for (let i = 0; i < 4; i++) line(-1, 20 + i * 3, 1, 19 + i * 3, '#421e29');
    for (const h of [8, 12, 17, 31, 39]) {
      box(-3, h, 7, 4, dark);
      box(-2, h, 5, 3, '#ca642c');
      box(-2, h, 4, 1, pearl);
    }
    for (const d of [-1, 1]) {
      for (const [w, color] of [[5, dark], [3, gold], [1, pearl]] as const) {
        const r = (w - 1) / 2;
        line(-r, 8-r, d*9-r, -1-r, color, w);
        line(d*9-r, -1-r, d*8-r, -9-r, color, w);
      }
    }
    for (let j = -9; j <= 9; j++) {
      const w = round((9 - abs(j)) * .64);
      box(-w-1, j-5, 2*w+3, 1, dark);
      box(-w, j-5, 2*w+1, 1, j < 0 ? '#31becb' : '#12688b');
      box(-w, j-5, w+1, 1, j < 0 ? '#b5fff3' : '#51e3d2');
    }
    flare(-2, -7, 1 + 3 * Math.max(0, cos(t * 4)) ** 8, '#ffffff');
    c.restore();
    finish(t);
  }

  if (scene === 'sharing') return (t: number) => {
    start(t, .07 * smooth(.2, 5, t));
    const floor = land ? 183 : 149;
    const approach = smooth(.15, 1.65, t);
    const leave = smooth(4.5, 6.25, t);
    const left = 43 + 48 * approach - (decision === 2 ? 52 * leave : 0);
    const right = 349 - 46 * approach + (decision ? 38 * leave : 0);
    member(t, left, floor, .64, decision === 2 && leave > 0 ? -1 : 1);
    member(t, 200, floor - (land ? 2 : 34), .57, -1);
    member(t, right, floor, .56, decision && leave > 0 ? 1 : -1);
    member(t, right + 26, floor + 3, .31, -1);
    // Two hunters and a caregiver. Six portions end up 2/2/2, 3/3/0 or 6/0/0.
    for (let i = 0; i < 6; i++) {
      const group = Math.floor(i / [2, 3, 6][decision]);
      const move = smooth(1.45 + i * .32, 2.75 + i * .32, t);
      const x = [left + 14, 200, right - 16][group] + (i % (decision === 0 ? 2 : 3) - (decision === 0 ? .5 : 1)) * 11;
      const y = floor - (group === 1 && !land ? 19 : -4) - (i > 2 && !group ? 10 : 0);
      food(mix(173 + i * 11, x, move), mix(floor + 7, y, move) - 25 * sin(PI * move));
    }
    finish(t);
  };
  if (scene === 'gathering') return gathering;
  if (scene === 'succession') return succession;

  // Cache each building separately. A rising construction front reveals it once.
  const nomadic = decision === 2;
  const spread = decision === 1;
  const ground = layer();
  if (land) settlementArt(ground, plan, p.home.terrainSeed, W, H).ledge(200, 179, 212);
  const sites = nomadic
    ? [
        [55, 143, 13],
        [338, 137, 13],
      ]
    : spread
      ? [
          [68, 138, 20],
          [199, 110, 22],
          [334, 139, 20],
        ]
      : [
          [200, 125, 29],
          [136, 146, 19],
          [262, 146, 19],
          [87, 161, 13],
          [313, 161, 13],
        ];
  const homes = sites.map(([x, y, r]) => {
    const house = layer(),
      base = layer();
    const art = settlementArt(house, plan, p.home.terrainSeed, W, H);
    const terrain = settlementArt(base, plan, p.home.terrainSeed, W, H);
    terrain.ledge(x, y, r + 12, H);
    art.build(x, y, r);
    return { x, y, r, house, base };
  });

  return (t: number) => {
    start(t, 0.12 * (1 - smooth(0, 5.6, t)));
    for (let i = 0; i < homes.length; i++) {
      const { x, y, r, house, base } = homes[i];
      c.drawImage(base.canvas, 0, 0);
      if (spread && i) {
        const prev = homes[i - 1];
        for (let j = 0; j < 82 * smooth(2 + i * 0.6, 4 + i * 0.5, t); j++) {
          const u = mix(prev.x, x, j / 82),
            v = mix(prev.y, y, j / 82) + 22 * sin((PI * j) / 82);
          line(u, v, u, v + 3, dark, 2);
          oval(u, v, 1, 1, j % 4 ? '#c7693d' : pearl);
        }
      }
      const progress = nomadic
        ? i
          ? smooth(2.7, 4.9, t)
          : 1 - smooth(0.6, 2.5, t)
        : smooth(0.35 + i * 0.65, 2.55 + i * 0.65, t);
      if (!progress) continue;
      const top = round(mix(y + r, Math.max(0, y - 4 * r), progress));
      c.drawImage(house.canvas, 0, top, W, H - top, 0, top, W, H - top);
      if (progress < 0.9) glow(x, top, r + 9, '#ffbf525e');
      if (progress > 0.8) glow(x, y - r / 2, r + 6 * sin(t * 2 + i), '#ff9c364d');
    }
    if (land) c.drawImage(ground.canvas, 0, 0);
    for (let i = 0; i < 5; i++) {
      const f = smooth(i * 0.32, 4.75 + i * 0.32, t);
      const x = nomadic ? mix(65, 345 - 29 * i, f) : mix(200 + (i % 2 ? -1 : 1) * 168, 96 + i * 52, f);
      member(t, x, land ? 182 : 167 + 10 * sin(i), 0.28 + 0.06 * (i % 2), nomadic || i % 2 ? 1 : -1);
    }
    finish(t);
  };
}
