import { nextGeneration } from './nextGeneration.ts';
import { projects } from '../game/horizons.ts';
import { ease } from './hazardLight.ts';
import { hash } from './noise.ts';
import {
  type Color,
  type Point,
  type PixelScene,
  blend,
  clamp,
  white,
  cool,
  warm,
  dark,
  field,
} from './pixelScene.ts';

const { sin, cos, sqrt, abs, floor, round, max } = Math;
const iron = [32, 43, 70],
  steel = [98, 127, 154],
  silver = [181, 212, 218],
  copper = [178, 82, 39];
type Brush = Parameters<PixelScene>[0];

// Both generations have the same silhouette. The new probe unfolds its radiators before leaving the cradle.
function probe(
  { dot, line, glow, glint }: Brush,
  x: number,
  y: number,
  r: number,
  a: number,
  thrust: number,
  ready = 1,
) {
  const engineGap = 13 * (1 - ease(ready * 3));
  const dishGap = 13 * (1 - ease((ready - 0.12) * 2.6));
  const pt = (u: number, v: number): Point => [
    x + r * (u * cos(a) - v * sin(a)),
    y + r * (u * sin(a) + v * cos(a)),
  ];
  const stroke = (u: number, v: number, h: number, k: number, c: Color) => line(...pt(u, v), ...pt(h, k), c);
  if (thrust > 0) {
    for (let i = 0; i < 36; i++) {
      const len = i * thrust,
        w = 2.8 * (1 - i / 36);
      line(...pt(-31 - len, -w), ...pt(-31 - len, w), cool, (1 - i / 36) * thrust);
    }
    glow(...pt(-32, 0), 24 * r, cool, 0.95 * thrust);
    glow(...pt(-33, 0), 9 * r, white, 1.3 * thrust);
  }
  for (const s of [-1, 1]) {
    stroke(-6, 0, -6, s * 17, silver);
    const reach = 12 + 24 * ease((ready - 0.48) * 2);
    for (let i = 10; i < reach; i += 0.42) {
      const offset = -(i - 10) * 0.31;
      stroke(-15 + offset, s * i, 4 + offset, s * i, floor(i) % 6 === 0 ? steel : iron);
      stroke(-14 + offset, s * i, 3 + offset, s * i, floor(i) % 6 === 0 ? silver : [39, 71, 126]);
      for (let j = -15; j <= 4; j += 6) dot(...pt(j + offset, s * i), j === -15 ? warm : dark);
    }
    stroke(2, s * 10, 3 - (reach - 10) * 0.31, s * reach, silver);
    stroke(-19 - engineGap, 0, -29 - engineGap, s * 4, steel);
  }
  for (let i = -31; i < 18; i += 0.32) {
    const pos = i < -13 ? i - engineGap : i;
    const w = i < -22 ? 5 - (i + 31) * 0.27 : i < -13 ? 4 : i < 7 ? 10 : 7;
    const c = i < -13 ? steel : i < 7 ? warm : silver;
    const seam = abs(i + 13) < 1 || abs(i - 6) < 1 || abs(i + 22) < 1;
    stroke(pos, -w, pos, w, dark);
    stroke(pos, -w + 1, pos, w * 0.61, seam ? iron : i < -13 ? iron : i < 7 ? copper : steel);
    stroke(pos, -w + 1, pos, -w * 0.31, seam ? dark : c);
    dot(...pt(pos, -w), white);
    if (i > -12 && i < 5 && floor(i) % 4 === 0) stroke(i, -2, i, 5, iron);
  }
  stroke(-9, -5, 1, -5, white);
  stroke(-9, 2, 2, 2, dark);
  for (let i = -8; i < 2; i += 4) dot(...pt(i, 2), cool);
  const dish = (u: number, v: number) => pt(u + dishGap, v);
  const rib = (u: number, v: number, h: number, k: number, c: Color) => line(...dish(u, v), ...dish(h, k), c);
  for (let i = -15; i <= 15; i += 0.35) {
    const w = 3.6 * sqrt(max(0, 1 - (i / 15) ** 2));
    rib(15 + 0.032 * i * i, i, 23 + w, i, iron);
    rib(22 - w, i, 23 + w, i, steel);
    rib(23 - w, i, 23 + w, i, dark);
    dot(...dish(23 + w, i), white);
    dot(...dish(23 - w, i), warm);
  }
  for (const i of [-13, 0, 13]) rib(24, i, 33, 0, silver);
  glint(...dish(33, 0), warm, 0.93 * r);
}

function observer(
  { box, line, oval, dot, glow }: Brush,
  x: number,
  y: number,
  r: number,
  side: number,
  tilt: number,
) {
  const p = (u: number, v: number): Point => [x + side * u * r, y + v * r];
  const beam = (u: number, v: number, a: number, b: number, c: Color) => line(...p(u, v), ...p(a, b), c);
  const rim = side > 0 ? warm : cool;
  for (let j = 12; j < 89; j += 0.5) {
    const w = j < 26 ? 8 : Math.min(39, 14 + (j - 26) * 1.95);
    beam(-w, j, w, j, dark);
    if (j < 26 && j % 3 === 0) beam(-7, j, 7, j, steel);
    beam(w * 0.75, j, w, j, iron);
    dot(...p(w, j), rim);
    if (j >= 26 && j < 30) beam(-w, j, w, j, steel);
    if (j >= 33 && j < 39) beam(-w, j, -w + 9, j, iron);
  }
  box(x - 11 * r, y + 41 * r, 22 * r, 10 * r, iron);
  for (let k = 0; k < 4; k++) beam(-8, 43 + k * 2, 8, 43 + k * 2, dark);
  for (let j = -21; j <= 20; j += 0.5) {
    const u = j / 21,
      w = round(21 * sqrt(1 - u * u));
    const dx = j * tilt;
    beam(dx - w, j, dx + w, j, dark);
    beam(dx - w * 0.78, j, dx + w * 0.77, j, iron);
    if (j < -10) beam(dx - w * 0.7, j, dx + w * 0.85, j, steel);
    if (j > -8 && j < 6) beam(dx + 4, j, dx + w, j, dark);
    dot(...p(dx + w, j), rim);
    if (j < -13) dot(...p(dx - w, j), silver);
  }
  beam(7, -3, 20, -3, cool);
  beam(9, -2, 20, -2, white);
  glow(...p(16, -3), 9 * r, cool, 0.48);
  for (const [w, c] of [
    [10, dark],
    [8, steel],
    [7, iron],
    [4, dark],
    [2, rim],
  ] as const)
    oval(...p(-5, 2), w * r, w * r, c);
  beam(-12, -7, -15, -28, steel);
  dot(...p(-15, -28), rim);
}

const departure: PixelScene = (brush) => {
  const { space, sun, globe, line, glow, box } = brush;
  space(8, [54, 78, 125]);
  const earth = globe(244, 0.41, -0.49, -0.82, 0.52);
  return (t) => {
    const f = ease(t / 12),
      ignite = ease((t - 1.6) / 1.4);
    sun(267, 105 - 14 * f, 1.2, 0.91);
    earth(255, 348, t * 0.43);
    glow(267, 103, 112, warm, 0.59, 8);
    probe(
      brush,
      171 + 62 * f,
      87 - 38 * f,
      1.2 - 0.55 * f,
      -0.34 - 0.18 * f,
      ignite * (0.92 + 0.07 * sin(t * 4)),
    );
    // A window frame and the two observers stay in the foreground.
    for (const s of [-1, 1]) {
      for (let i = 0; i < 24; i++)
        line(200 + s * (105 + i), 0, 200 + s * (184 + i), 128, i === 0 ? steel : i === 6 ? iron : dark);
      for (let i = 0; i < 6; i++)
        line(200 + s * (115 + i * 10), 15 + i * 16, 200 + s * (118 + i * 10), 20 + i * 16, cool, 0.72);
    }
    box(0, 142, 400, 38, dark);
    for (let j = 0; j < 4; j++) line(0, 142 + j, 399, 142 + j, j === 0 ? cool : iron);
    for (let i = 0; i < 19; i++) box(102 + i * 11, 151, 7, 2, i % 5 ? steel : warm);
    observer(brush, 100 - 4 * f, 106, 1.25, 1, -0.05 + 0.28 * f);
    observer(brush, 301 + 3 * f, 118, 0.95, -1, 0.12 + 0.24 * f);
  };
};

function manipulator(
  { line, oval, dot, glow }: Brush,
  shoulder: Point,
  elbow: Point,
  wrist: Point,
  side: number,
  weld: number,
) {
  function beam([x, y]: Point, [u, v]: Point, w: number) {
    const length = Math.hypot(u - x, v - y);
    const dx = (v - y) / length,
      dy = (x - u) / length;
    for (let i = -w; i <= w; i += 0.5) {
      const offset = i * side;
      const color = abs(i) >= w - 1 ? dark : i > w - 2 ? warm : i < 0 ? iron : steel;
      line(x + dx * offset, y + dy * offset, u + dx * offset, v + dy * offset, color);
    }
    line(x, y, u, v, dark);
  }
  beam(shoulder, elbow, 5);
  beam(elbow, wrist, 3);
  for (const [x, y] of [shoulder, elbow]) {
    oval(x, y, 7, 7, dark);
    oval(x, y, 5, 5, steel);
    oval(x, y, 4, 4, iron);
    oval(x, y, 2, 2, copper);
    dot(x, y, warm);
  }
  const [x, y] = wrist;
  oval(x, y, 4, 4, dark);
  oval(x, y, 2, 2, silver);
  for (const s of [-1, 1]) {
    line(x, y, x + side * 5, y + s * 4, steel);
    line(x + side * 5, y + s * 4, x + side * 9, y + s * 4, silver);
  }
  glow(x + side * 8, y, 19, cool, weld);
  glow(x + side * 8, y, 6, white, 1.5 * weld);
}

const copy: PixelScene = (brush) => {
  const { space, globe, sun, glow, dot, box, line } = brush;
  space(39, [87, 53, 105]);
  const world = globe(38, 0.68, -0.58, -0.59, 0.18);
  sun(324, 58, 1.07, 0.95);
  glow(315, 59, 135, warm, 0.36, 5);
  // A low ridge catches the sunlight behind the darker foreground rock.
  for (let x = 0; x < 400; x++) {
    const ridge = round(124 + (x - 218) ** 2 * 0.00085 + 37 * (field(x / 35, 7) - 0.52));
    const edge = round(151 + (x - 190) ** 2 * 0.00052 + 32 * (field(x / 32, 11) - 0.5));
    for (let y = ridge; y < 180; y++) {
      const front = y >= edge;
      const depth = y - (front ? edge : ridge);
      const n = field((x + y * 0.6) / 15, y / 20);
      const light = clamp(0.17 + 0.85 * n + 0.13 * hash(x, y) - depth * 0.032);
      dot(x, y, blend([8, 8, 24], front ? [88, 49, 67] : [185, 95, 84], floor(light * 7) / 7));
    }
    dot(x, ridge, warm, 0.8);
    dot(x, edge, copper, 0.73);
  }
  // Trusses and a recessed rail join the two assembly cradles.
  for (let x = 83; x < 309; x += 20) {
    box(x, 141, 3, 18, iron);
    line(x, 141, x + 10, 155, steel);
    line(x + 10, 155, x + 20, 141, iron);
  }
  box(78, 133, 234, 10, dark);
  line(78, 133, 312, 133, silver);
  line(78, 142, 312, 142, steel);
  for (let x = 81; x < 312; x += 12) {
    box(x, 134, 9, 2, steel);
    box(x, 139, 5, 1, copper);
    dot(x, 139, warm);
  }
  for (const x of [126, 237]) {
    box(x - 22, 126, 44, 7, iron);
    box(x - 19, 123, 38, 4, steel);
    box(x - 18, 124, 36, 2, dark);
    for (let j = -16; j <= 16; j += 6) box(x + j, 128, 3, 4, dark);
    for (const s of [-1, 1]) {
      const foot = x + s * 16;
      box(foot - 3, 118, 7, 6, dark);
      box(foot - 3, 118, 7, 1, warm);
      glow(foot, 118, 12, warm, 0.42);
    }
  }
  return (t) => {
    world(65, 48, t * 0.26);
    const build = ease(t / 6),
      retract = ease((t - 4.4) / 2.3);
    const lift = ease((t - 7) / 4.2),
      travel = ease((t - 9) / 6);
    // The parent stays over the supply rail while the daughter receives its engine and antenna.
    probe(brush, 126, 86, 1, -0.15, 0);
    if (t < 6) {
      const feed = 128 + 106 * ((t / 2) % 1);
      box(feed, 137, 6, 2, warm);
      glow(feed, 138, 13, warm, 0.7);
    }
    const x = 237 + 48 * travel,
      y = 87 - 30 * lift - 15 * travel;
    const thrust = ease((t - 8.6) / 1.8);
    glow(x, y, 73, cool, 0.19 + 0.25 * thrust);
    probe(brush, x, y, 1.1 - 0.36 * travel, -0.15 - 0.27 * lift, thrust, build);
    for (const side of [-1, 1]) {
      const weld = (1 - ease((t - 3.8) / 0.8)) * ease((t - 0.6) / 1.1) * (0.78 + 0.18 * cos(t * 9 + side));
      const reach = side < 0 ? ease(build * 3) : ease((build - 0.12) * 2.6);
      const toolX = 237 + side * (47 - 14 * reach + 11 * retract);
      const toolY = 87 - side * 4 + 4 * sin(t * 3) * weld + 32 * retract;
      manipulator(
        brush,
        [237 + side * 45, 131],
        [237 + side * (57 + 6 * retract), 68 + 39 * retract],
        [toolX, toolY],
        -side,
        weld,
      );
    }
    glow(237, 88, 77, cool, 0.67 * Math.exp(-(((t - 6.7) / 0.36) ** 2)), 2);
  };
};

export const machineShots = [
  { name: 'Проводы', caption: projects.machines.caption, stillTime: 5, paint: departure },
  {
    name: 'Первая копия',
    caption: 'На астероиде зонд собирает свою копию. Новый зонд покидает мастерскую и отправляется дальше.',
    stillTime: 8.5,
    paint: copy,
  },
  {
    name: 'Новое поколение',
    caption: 'На астероиде оживает копия зонда. Она раскрывает панели и покидает площадку.',
    stillTime: 11.1,
    paint: nextGeneration,
  },
];
