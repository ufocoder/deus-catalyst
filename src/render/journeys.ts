import { crossingLength, isPassage } from '../game/journeys';
import { settlementPlan, type SettlementPlan } from '../game/settlements';
import { drawBiome } from './biomes';
import { drawCreature } from './creature';
import { light, ease } from './hazardLight';
import { hash } from './noise';
import { pixelBrush, tau, type SpecimenState } from './specimen';

type Context = CanvasRenderingContext2D;
type Medium = SettlementPlan['medium'];
type Point = { x: number; y: number };
const { cos, sin, round, PI } = Math;
export const landmarks = Array.from({ length: 9 }, (_, i) => ({
  x: 130 + (i % 3) * 110 + 10 * sin(i * 2.3),
  y: 66 + Math.floor(i / 3) * 94 + 8 * cos(i * 2.3),
}));
const start = { x: 43, y: 160 }, food = { x: 437, y: 160 };
export const crossingPoint = (column: number, lane: number) => ({ x: 92 + column * 66, y: 66 + lane * 94 });

function along(a: Point, b: Point, fraction: number) {
  const u = ease(fraction);
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u - 10 * sin(PI * u) };
}

function trail(c: Context, a: Point, b: Point) {
  const { dot } = pixelBrush(c);
  for (let i = 0; i <= 42; i++) {
    const { x, y } = along(a, b, i / 42);
    dot(x, y, 3, '#4bc8ce17');
    dot(x, y, 1, '#aaffec');
  }
}

function halo(c: Context, { x, y }: Point, r: number, color: string, t: number) {
  light(c, x, y, r * 1.65, color, .44);
  const { dot } = pixelBrush(c);
  for (let j = 0; j < 80; j++) {
    const angle = j * tau / 80 + (j % 20 ? 0 : t);
    dot(x + r * cos(angle), y + r * sin(angle), j % 20 ? 0 : 2, color);
  }
}

// A curved spine with a tapered blade, shaded on both sides of the vein.
function frond(c: Context, x: number, y: number, a: number, length: number, width: number,
  bend: number, colors: readonly string[]) {
  const { dot } = pixelBrush(c);
  const dx = cos(a), dy = sin(a);
  for (let i = 0; i <= length; i += .6) {
    const u = i / length, curve = bend * sin(u * PI);
    const span = round(width * sin(PI * u) ** .68);
    for (let j = -span; j <= span; j++) {
      const col = j === -span ? colors[0] : j < 0 ? colors[1] : j === 0 ? colors[2] : colors[3];
      dot(x + dx * i - dy * (j + curve), y + dy * i + dx * (j + curve), 0, col);
    }
  }
}

const foliage = ['#b2ffb5', '#379989', '#89eb99', '#20586d'];
const petals = [
  ['#ffd7af', '#ed7e74', '#ffbc8f', '#9c3d6c'],
  ['#f4edff', '#a689eb', '#faddee', '#614eab'],
  ['#b2ffff', '#319ec1', '#80f0fb', '#36599e'],
];

function landmark(c: Context, medium: Medium, p: Point, i: number, t: number) {
  const { dot, oval } = pixelBrush(c), { x, y } = p;
  const form = (i * 2 + Math.floor(i / 3)) % 3;
  const sway = sin(t * 1.7 + i) * .09, tint = petals[form];
  light(c, x, y, 33, tint[1], .45);
  oval(x, y + 20, 21, 4, '#09122c66');
  if (medium === 'water' && form === 1) {
    // A curled shell with a striped outer lip.
    for (let j = 0; j < 5; j++) frond(c, x, y + 16, -2.95 + j * .65, 27, 4, 4, foliage);
    dot(x, y, 22, '#211948');
    dot(x, y - 1, 21, tint[3]);
    dot(x - 2, y - 4, 17, tint[1]);
    for (let j = 0; j < 170; j++) {
      const a = j * .08, r = 1 + j * .115;
      const u = x + r * cos(a), v = y + r * sin(a);
      dot(u, v + 2, 2, '#37245e');
      dot(u, v, 1, tint[0]);
    }
    oval(x + 11, y + 15, 11, 8, tint[0]);
    oval(x + 12, y + 16, 8, 6, '#331d52');
    dot(x + 10, y + 16, 4, '#a693fc');
    dot(x + 9, y + 15, 2, '#fffada');
    return;
  } else if (medium === 'water' && form === 2) {
    for (let j = -2; j <= 2; j++) {
      const h = 40 - 4 * Math.abs(j);
      for (let n = 0; n <= h; n++) {
        const u = x + j * n * .28 + sin(n * .24 + t + j) * 2;
        const v = y + 20 - n;
        dot(u, v, 3, tint[3]);
        dot(u - 1, v, 2, tint[1]);
        dot(u - 2, v, 1, tint[0]);
        if (n === h) {
          dot(u, v, 5, tint[1]);
          dot(u, v - 1, 3, '#fff1aa');
        }
      }
    }
    oval(x, y + 18, 19, 5, tint[3]);
  } else if (medium === 'water') {
    // Fluted nacre and a pearl resting between the two lips of the shell.
    for (let j = -4; j <= 4; j++) {
      const a = -PI / 2 + j * .32 + sway;
      const r = 30 - Math.abs(j) * 2;
      dot(x + cos(a) * r, y + 10 + sin(a) * r, 4, tint[0]);
      frond(c, x, y + 11, a, r + 2, 6, 0, tint);
    }
    oval(x, y + 8, 22, 8, '#251e49');
    oval(x, y + 13, 19, 6, tint[3]);
    oval(x, y + 11, 20, 3, tint[0]);
  } else if (medium === 'land') {
    for (const d of [-1, 1]) frond(c, x, y + 18, -1.57 + d, 29, 6, d * 4, foliage);
    const count = 5 + i % 3;
    for (let j = 0; j < count; j++) frond(c, x, y, j * tau / count + sway, 21, 7, 3, tint);
  } else if (medium === 'air') {
    for (const d of [-1, 1]) {
      for (let j = 0; j < 5; j++)
        frond(c, x, y, -1.57 + d * (.3 + form * .42 + j * .3 + sway), 32 - j * 4, 3, d * 4, tint);
      for (let j = 0; j < 24; j++) dot(x + d * (3 + sin(j * .31 + t) * 2), y + j, 0, tint[0]);
    }
  } else {
    for (let j = -3; j <= 3; j++) {
      const a = -1.57 + j * (.29 + form * .11);
      const length = 25 + round(9 * hash(j, i));
      frond(c, x, y + 12, a, length, 5, 0, j % 2 ? petals[2] : tint);
      dot(x + cos(a) * length, y + 12 + sin(a) * length, 1, '#f2ffff');
    }
    oval(x, y + 14, 18, 5, '#89d8ee');
    oval(x, y + 12, 16, 3, '#e6feff');
  }
  dot(x, y + 3, 8, '#532d59');
  dot(x, y + 2, 7, tint[1]);
  dot(x - 1, y, 5, tint[0]);
  dot(x - 3, y - 2, 2, '#fffefa');
  light(c, x - 2, y - 1, 15, '#fff4da', .54);
}

function fruit(c: Context, t: number) {
  const { x, y } = food, { dot } = pixelBrush(c);
  light(c, x, y, 53 + sin(t * 3) * 5, '#ff962e', .75);
  for (const d of [-1, 1]) frond(c, x, y, -PI / 2 + .75 * d, 32, 7, d * 5, foliage);
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4, u = x + 12 * cos(a), v = y + i * 4 + sin(a) * 6 - 6;
    dot(u, v, 9, '#893f38');
    dot(u, v - 1, 8, '#f68b2e');
    dot(u - 1, v - 3, 6, '#ffcf50');
    dot(u - 3, v - 5, 2, '#fffde1');
  }
}

function hazard(c: Context, { x, y }: Point, medium: Medium, t: number) {
  const { dot, oval } = pixelBrush(c);
  light(c, x, y, 41, '#ff442a', .75);
  if (medium === 'air') {
    for (let i = 0; i < 6; i++) {
      const u = x - 17 + 7 * i, v = y - 11 + sin(t * 2 + i) * 3;
      dot(u, v, 10, '#df7962');
      dot(u, v + 3, 10, '#572752');
    }
    for (let i = 0; i < 36; i++) {
      const u = x + 5 - i * .72 + (i > 16 ? 12 : 0) + sin(i / 5 + t * 4);
      dot(u, y - 11 + i, 3, '#ff6b39');
      dot(u, y - 12 + i, 1, '#fffcd2');
    }
  } else {
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4, r = 8 + (t * 13 + i * 7) % 21;
      dot(x + r * cos(a), y + r * sin(a), i % 2, '#ffac72');
    }
    oval(x, y + 13, 19, 6, '#27122f');
    for (let j = -1; j <= 1; j++) {
      const a = -PI / 2 + j * .54;
      frond(c, x, y + 14, a, j ? 27 : 36, 8, -2, ['#ffe199', '#e74e2c', '#ff9241', '#86314a']);
    }
  }
}


export function journeyRenderer(c: Context, specimen: SpecimenState) {
  const plan = settlementPlan(specimen.home, specimen.biology);
  const buffer = document.createElement('canvas');
  buffer.width = buffer.height = 180;
  const sprite = buffer.getContext('2d')!;
  const actor = { ...specimen, kind: 'creature', solitary: true } as const;
  const { dot } = pixelBrush(c);
  function paint(t: number, walking = false) {
    c.imageSmoothingEnabled = false;
    c.fillStyle = '#09132c';
    c.fillRect(0, 0, 480, 320);
    c.save();
    c.scale(2, 2);
    drawBiome(c, plan, 2);
    c.restore();
    c.fillStyle = '#030c2680';
    c.fillRect(0, 0, 480, 320);
    for (let i = 0; i < 80; i++) dot((hash(i, 2) * 480 + t * 5) % 480, hash(i, 4) * 320, i % 2, '#fff9dd67');
    sprite.clearRect(0, 0, 180, 180);
    drawCreature(sprite, { ...actor, walking }, t);
  }
  function animal(x: number, y: number, size: number) {
    c.drawImage(buffer, round(x - size / 2), round(y - size / 2), size, size);
  }
  function lesson(t: number, path: readonly number[], position: number, demo: boolean, wrong: number) {
    paint(t);
    const route = [start, ...path.map(i => landmarks[i]), food];
    const step = Math.min(path.length, Math.floor(position));
    const pos = along(route[step], route[step + 1], position - step);
    for (let i = 0; i < step; i++) trail(c, route[i], route[i + 1]);
    if (position > step) trail(c, route[step], pos);
    landmarks.forEach((p, i) => {
      const visited = path.indexOf(i);
      if (visited >= 0 && visited < step) halo(c, p, 33, '#78ffcf', t);
      if (i === wrong) halo(c, p, 33, '#ff825c', t);
      landmark(c, plan.medium, p, i, t);
    });
    fruit(c, t);
    animal(start.x, demo ? 228 : 91, demo ? 68 : 98);
    animal(pos.x, Math.max(43, pos.y - 33 * ease(position)), demo ? 100 : 70);
  }

  function rescue(t: number, route: readonly number[], mirror: boolean, progress: number) {
    paint(t, progress > 0 && progress < 1);
    const turn = route.length - 1;
    const pos = (i: number) => crossingPoint(i, route[i]);
    const lead = turn ? along(pos(turn - 1), pos(turn), progress) : pos(0);
    for (let i = 0; i < turn; i++) trail(c, pos(i), i === turn - 1 ? lead : pos(i + 1));
    for (let col = turn; col < crossingLength; col++) {
      c.globalAlpha = col === turn ? 1 : .45;
      for (let lane = 0; lane < 3; lane++) {
        const p = crossingPoint(col + 1, lane);
        if (isPassage(col, lane, turn, mirror)) {
          halo(c, p, 21, '#8afae4', t);
          for (let j = -7; j <= 7; j++) dot(p.x + 3 - Math.abs(j), p.y + j, 1, '#c2ffef');
        } else hazard(c, p, plan.medium, t);
      }
    }
    c.globalAlpha = 1;
    light(c, lead.x, lead.y, 65, '#7cefff', .27);
    for (const d of [-1, 1]) animal(lead.x - 52, lead.y + d * 32 + 3 * sin(t * 3 + d), 66);
    animal(lead.x, lead.y, 92);
    if (turn === crossingLength) halo(c, { x: lead.x - 24, y: lead.y }, 63, '#91ffca', t);
  }
  return { lesson, rescue };
}
