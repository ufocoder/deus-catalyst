import { pixelBrush } from './specimen.ts';

const ice = ['#111d44', '#284377', '#4669a7', '#749fd4', '#b7edff', '#f4ffff', '#73fff5', '#ffbd68'];
const sea = ['#06152c', '#10375e', '#15688a', '#16aaa8', '#62e6cb', '#dffff1', '#ffbc65', '#fa7977'];
const soil = ['#28132b', '#602440', '#a44032', '#d76a36', '#ffaf52', '#fff1ac', '#c3e66e', '#56b797'];
const sky = ['#261631', '#672544', '#b7473b', '#ec7545', '#ffb954', '#ffefad', '#b9ed84', '#55dcb5'];
type Colour = number | string;
function brush(c: CanvasRenderingContext2D, p: string[]) {
  const { ceil, min, max } = Math;
  const pixels = pixelBrush(c);
  const colour = (k: Colour) => (typeof k === 'number' ? p[k] : k);
  function box(x: number, y: number, w: number, h: number, k: Colour) {
    pixels.box(x, y, w, h, colour(k));
  }
  function oval(x: number, y: number, w: number, h: number, k: Colour) {
    pixels.oval(x, y, round(w), round(h), colour(k));
  }
  function dot(x: number, y: number, r: number, k: Colour) {
    oval(x, y, r, r, k);
  }
  function line(x: number, y: number, u: number, v: number, r: number, k: Colour) {
    const n = max(1, ceil(max(abs(x - u), abs(y - v))));
    for (let i = 0; i <= n; i++) dot(x + ((u - x) * i) / n, y + ((v - y) * i) / n, r, k);
  }
  function poly(k: Colour, ...a: number[]) {
    const pts = a.map(round),
      ys = pts.filter((_, i) => i % 2);
    c.fillStyle = colour(k);
    for (let y = min(...ys); y <= max(...ys); y++) {
      const cuts = [];
      for (let j = 0; j < pts.length; j += 2) {
        const h = (j + 2) % pts.length,
          v = pts[j + 1],
          w = pts[h + 1];
        if ((v <= y && w > y) || (v > y && w <= y)) cuts.push(round(pts[j] + ((y - v) * (pts[h] - pts[j])) / (w - v)));
      }
      cuts.sort((a, b) => a - b);
      for (let i = 0; i < cuts.length; i += 2) c.fillRect(cuts[i], y, cuts[i + 1] - cuts[i] + 1, 1);
    }
  }
  function ball(x: number, y: number, w: number, h: number, k = 3) {
    oval(x, y, w + 1, h + 1, 0);
    oval(x, y, w, h, 1);
    oval(x, y - h * 0.16, w - 1, h * 0.78, k);
    oval(x - 1, y - h * 0.5, w * 0.73, h * 0.39, 4);
    oval(x - w * 0.26, y - h * 0.67, w * 0.35, h * 0.12, 5);
  }
  function eye(x: number, y: number, r: number, t: number, k = 4) {
    dot(x, y, r + 2, 0);
    dot(x, y, r + 1, k);
    if (Math.cos(1.7 * t) < -0.984) {
      box(x - r, y - 1, r * 2 + 1, 2, 0);
      return;
    }
    dot(x, y, r, '#040c22');
    oval(x, y + r * 0.58, r * 0.61, 1, 2);
    dot(x - r * 0.35, y - r * 0.38, r >= 6 ? 2 : 1, 5);
    dot(x + r * 0.5, y, 0, 5);
  }
  function tube(fn: (f: number) => [number, number, number, number?], n = 52) {
    const a = Array.from({ length: n + 1 }, (_, i) => fn(i / n));
    for (let pass = 0; pass < 3; pass++)
      for (const [x, y, r, k = 3] of a)
        if (pass < 2) dot(x, y, r + 1 - pass, pass ? k : 0);
        else if (r >= 2) dot(x - 1, y - r * 0.45, r * 0.22, 4);
  }
  return { oval, box, dot, line, poly, ball, eye, tube };
}
const { sin, cos, PI, round, abs } = Math;
const sides = [-1, 1];

export function drawBeaconfish(c: CanvasRenderingContext2D, t: number, grip = 0, age = 1) {
  const { dot, line, poly, ball, eye, tube } = brush(c, ice);
  const a = sin(t * 2),
    wave = sin(t * 3),
    pulse = 0.5 + 0.5 * sin(t * 2.7),
    hit = Math.max(grip, Math.max(0, cos(t * 1.95)) ** 8);
  function orb(x: number, y: number, r: number) {
    dot(x, y, r + 5, '#73fff51b');
    dot(x, y, r + 2, '#73fff54a');
    dot(x, y, r, 6);
    dot(x - 1, y - 1, r * 0.56, 5);
  }

  const j = round(hit * 12),
    tip = 13 * a;
  poly(0, 20, 0, 69, -23 + tip, 64, tip, 73, 23 + tip, 21, 13);
  poly(3, 24, 3, 66, -19 + tip, 59, tip, 68, 19 + tip, 23, 11);
  for (let i = -2; i <= 2; i++) line(32, 7, 60, tip + 7 * i, 0, 4);
  for (let i = 0; i < 6; i++) poly(2, -24 + i * 10, -19, 1 + i * 8, -37 + 2 * i + 3 * wave, -12 + i * 9, -14);
  ball(-7, 4, 46, 34, 2);
  for (let i = 0; i < 8; i++) {
    let x = -4 + i * 5,
      y = -14 + i * i * 0.46;
    dot(x, y, 2, 1);
    dot(x, y, 1, i % 3 ? 4 : 6);
  }
  poly(1, -57, -5, -49, 39 + j, -18, 28, -34, 2);
  poly(0, -53, -6, -5, 9, -14, 23, -49, 39 + j, -38, 15);
  poly('#401c48', -49, -3, -9, 10, -16, 20, -45, 35 + j, -36, 14);
  for (let i = 0; i < 6; i++) {
    let x = -47 + i * 6,
      y = -3 + i * 2;
    poly(5, x, y, x + 4, y + 1, x + 6, y + 9 - i * 0.65);
    y = 34 + j - i * (3 + j / 6);
    poly(4, x, y, x + 5, y - 1, x + 4, y - 10 + i * 0.7);
  }
  tube((f) => [-49 + 36 * f, 38 + j - (16 + j) * f, 3 + 2 * sin(f * PI), 3]);
  eye(-26, -10, 8, t, 6);
  const tx = -39 - 26 * age + a * 6,
    ty = -24 + 4 * wave;
  tube((f) => [-8 + (tx + 8) * f, -25 - (17 + 18 * age) * sin(PI * f) + (ty + 25) * f, 1.4, 3]);
  orb(tx, ty, 3 + 3 * age + pulse);
  poly(0, 2, 9, 25, 11, 29, 39 + wave * 5, 10, 30);
  poly(3, 4, 10, 23, 13, 26, 35 + wave * 5, 11, 28);
  for (let i = 0; i < 3; i++) line(9 + i * 5, 14, 14 + i * 5, 26 + i * 2 + wave * 4, 0, 4);
  for (let i = 0; i < 5; i++) dot(-2 + i * 8, 3 + sin(i) * 3, 2, cos(t * 4 - i) > 0.2 ? 6 : 3);
}

// Keep motion deterministic when the same animal appears in several portraits.
const armRates = [1.32, 1.57, 1.19, 1.46, 1.25, 1.64, 1.39, 1.51];

function drawArms(c: CanvasRenderingContext2D, t: number, reach: number, spread: number, thickness: number,
  target?: { x: number; y: number }) {
  const { tube } = brush(c, sea);
  for (let i = 0; i < armRates.length; i++) {
    const k = i - 3.5;
    const phase = t * armRates[i] + i * 1.73;
    const curl = .5 + .5 * sin(phase + .8);
    const grip = i === 3 && target;
    tube(f => {
      // A bend travels outwards. Only the free end curls back towards the head.
      const bend = sin(phase - 8 * f) * f * (1 - .5 * f);
      const radius = thickness - (thickness - 1) * f;
      if (grip) {
        const bow = sin(PI * f) * (6 + 8 * bend);
        return [-17 + f * (grip.x + 17), 15 + f * (grip.y - 15) + bow, radius];
      }
      const tip = f ** 5 * curl;
      return [
        -17 - reach * (f - .19 * tip) + 2 * f * sin(phase - 5 * f),
        15 + k * (2 + f * spread) + spread * (1.05 * bend + .62 * tip * Math.sign(k)),
        radius,
      ];
    }, 72);
  }
}

// The first coil is soft and blue. Chambers and coral pigment appear as it hardens.
export function drawYoungNautilus(c: CanvasRenderingContext2D, t: number, stage: number,
  target?: { x: number; y: number }) {
  const { ball, eye, dot } = brush(c, sea);
  drawArms(c, t, 24 + stage * 3, 3 + stage, 1.6 + stage * .24, target);
  ball(-16 - stage, 10, 12 + stage * 1.5, 12 + stage);
  if (stage >= 4) eye(-30, 6, 4, t);
  else if (stage >= 1) dot(-26, 7, 2, 4);
  const x = 9, y = -5, r = 24 + stage;
  dot(x, y, r + 2, 0);
  dot(x, y, r, 2);
  dot(x, y - 2, r - 3, 1);
  if (stage >= 2) {
    for (let i = 0; i < 12; i++) {
      const a = i * PI / 6;
      for (let j = r - stage * 3; j < r; j++) {
        const v = a + j * .025;
        dot(x + j * cos(v), y + j * sin(v), 1, stage === 5 ? '#e79da4' : 2);
      }
    }
  }
  for (let j = 0; j < 260; j++) {
    const angle = j * .052, d = 1 + j * (r - 3) / 260;
    dot(x + d * cos(angle), y + d * sin(angle), 2, stage === 5 && j > 145 ? 7 : 4);
  }
  if (stage >= 3) for (let i = 0; i < 5; i++) dot(x - 9 + i * 4, y - r + 7, 1, 5);
}

export function drawNautilus(c: CanvasRenderingContext2D, t: number, target?: { x: number; y: number }, age = 1) {
  const { ball, eye } = brush(c, sea);
  const h = 7 * Math.max(0, cos(t * 1.95)) ** 8;
  const reach = 39 + 27 * age;
  const thickness = 3 + 1.5 * age;
  drawArms(c, t, reach, 8 + 2 * age, thickness, target);
  ball(-25 + h, 10, 23, 22);
  eye(-38 + h, 5, 7, t, 6);
  // Share the rigid shell between the adult and its young. Only the soft parts move.
  if (!shell) {
    shell = document.createElement('canvas');
    shell.width = shell.height = 96;
    const layer = shell.getContext('2d')!;
    layer.translate(32, 54);
    drawShell(layer);
  }
  if (age === 1) c.drawImage(shell, -32, -54);
  else {
    const size = round(66 + 30 * age);
    c.imageSmoothingEnabled = false;
    c.drawImage(shell, -32, 2 - round(.58 * size), size, size);
  }
}

let shell: HTMLCanvasElement | undefined;
function drawShell(c: CanvasRenderingContext2D) {
  const { oval, dot } = brush(c, sea);
  const x = 16,
    y = -6;
  dot(x, y, 44, 0);
  dot(x, y, 42, 6);
  dot(x, y, 39, '#9b4860');
  for (let i = 0; i < 21; i++) {
    const u = (i * PI) / 10 + 0.25;
    for (let j = 5; j < 40; j++) {
      const v = u + j * 0.018;
      dot(x + j * cos(v), y + j * sin(v), j < 19 ? 1 : 2, 7);
    }
  }
  for (const thickness of [2, 1]) {
    for (let j = 0; j < 530; j++) {
      const angle = j * 0.027,
        radius = 1 + j * 0.077;
      dot(x + radius * cos(angle), y + radius * sin(angle), thickness, thickness === 2 ? 0 : 5);
    }
  }
  oval(5, -35, 11, 3, 5);
  dot(-10, -30, 2, 5);
  for (let i = 0; i < 6; i++) dot(-13 + i * 8, 27 + 5 * sin(i * 0.54), 2, 4);
}

export function drawClawhorn(c: CanvasRenderingContext2D, t: number, grip?: number, age = 1) {
  const { dot, line, poly, ball, eye } = brush(c, soil);
  const gap = round(16 * (grip === undefined ? 0.5 + 0.5 * sin(t * 2.7) : 1 - grip));
  for (const s of sides) {
    for (let j = 0; j < 3; j++) {
      const y = 24 + j * 9 + round(6 * sin(4 * t + j * 2 + s));
      line(s * 11, j * 9, s * (34 + j * 3), 3 + j * 9, 3, 2);
      line(s * (34 + j * 3), 3 + j * 9, s * (53 + j * 4), y, 2, 3);
      dot(s * (53 + j * 4), y, 2, 5);
    }
    const lift = round((1 - age) * 23);
    line(s * 18, 9, s * 51, -13 + lift, 6, 1);
    c.save();
    c.translate(0, lift);
    ball(s * 52, -18, 14, 15);
    poly(4, s * 51, -24, s * 67, -24, s * 63, -42, s * 46, -56, s * 54, -38);
    poly(3, s * 37, -17, s * 48, -20, s * (42 - gap), -36, s * (43 - gap), -50, s * (33 - gap), -35);
    dot(s * 48, -52, 2, 5);
    dot(s * (43 - gap), -48, 2, 5);
    c.restore();
  }
  ball(0, 7, 32, 28, 2);
  for (const s of sides) {
    line(s * 13, -7, s * 16, -24, 3, 1);
    eye(s * 16, -22, 6, t, 6);
  }
  for (let i = 0; i < 4; i++) {
    const w = 18 - i * 3;
    line(-w, 1 + i * 7, 0, 6 + i * 7, 1, 3);
    line(0, 6 + i * 7, w, 1 + i * 7, 1, 4);
  }
}

export function drawDragonfly(c: CanvasRenderingContext2D, t: number, age = 1) {
  const { oval, dot, line, poly, ball, eye } = brush(c, sky);

  const beat = 5.1 * t,
    sway = 2.5 * t,
    neck = round(3 * sin(sway)),
    hx = -51,
    hy = -5 + neck;
  const pine = '#13566a',
    jade = '#199e93',
    mint = '#68e7bd',
    glow = '#d3ffe2';
  // Wing spars and cross veins follow the same curved leading edge as the membrane.
  function wing(side: number, rear: boolean) {
    const phase = beat - (rear ? 1.65 : 0),
      lift = sin(phase);
    const span = ((rear ? 42 : 59) + (rear ? 10 : 12) * lift) * (.55 + .45 * age);
    const root = rear ? -9 : -23,
      sweep = ((rear ? 57 : 22) + 6 * cos(phase)) * (.57 + .43 * age);
    function pos(f: number, v: number): [number, number] {
      const w = (rear ? 11 : 12) * Math.pow(Math.max(0, sin(PI * f)), 0.68);
      return [
        root + sweep * f + v * w + 5 * sin(PI * f),
        side * (5 + span * f - v * w * (rear ? 0.87 : 0.24) + 3 * sin(f * PI + phase) * f),
      ];
    }
    function rib(u: number, v: number, x: number, y: number, k: Colour, r = 0) {
      const n = round(1 + 90 * abs(x - u) + 22 * abs(y - v));
      for (let i = 0; i <= n; i++) dot(...pos(u + ((x - u) * i) / n, v + ((y - v) * i) / n), r, k);
    }
    function membrane(left: number, right: number, color: Colour) {
      const edge = [];
      for (let i = 0; i <= 32; i++) edge.push(...pos(i / 32, left));
      for (let i = 32; i >= 0; i--) edge.push(...pos(i / 32, right));
      poly(color, ...edge);
    }
    membrane(-1, 1, pine);
    membrane(-0.96, 0.89, rear ? jade : mint);
    membrane(-0.88, -0.3, rear ? mint : glow);
    membrane(0.37, 0.88, rear ? pine : jade);
    rib(0, -1, 1, -1, glow);
    rib(0, 0, 1, -0.18, pine);
    for (let j = 1; j <= 5; j++) {
      const f = 0.12 + j * 0.13;
      rib(f, -0.1, f + 0.09, 0.95, pine);
      rib(f, -0.1, f + 0.06, -0.9, jade);
    }
    rib(0.78, -0.9, 0.86, -0.9, 4, 1);
    dot(...pos(0.93, 0), 1, 5);
  }
  wing(-1, true);
  wing(-1, false);
  // The travelling bend continues into two independently flexing tail vanes.
  function spine(f: number) {
    return [2 + 64 * f, 5 + 16 * sin(f * 4.8 - sway) * f + 10 * sin(f * PI) - 5 * f];
  }
  const [tx, ty] = spine(1);
  for (const s of sides) {
    const v = ty + 11 * s + 5 * cos(4.8 - sway);
    poly(0, tx - 6, ty, tx + 5, ty + 10 * s, 82, v, tx + 8, ty + 2 * s);
    poly(3, tx - 4, ty, tx + 5, ty + 8 * s, 80, v, tx + 8, ty + 3 * s);
    line(tx, ty, 78, v, 0, 5);
  }
  for (let i = 9; i >= 0; i--) {
    const f = i / 10,
      [x, y] = spine(f),
      [u, v] = spine(f + 0.1),
      w = round(8 - 5 * f);
    line(x, y, u, v, w + 1, 0);
    line(x, y, u, v, w, 1);
    line(x, y - 1, u, v - 1, w - 1, 2);
    line(x, y - w * 0.47, u, v - w * 0.47, Math.max(1, w * 0.26), 3);
    dot(x, y - w * 0.55, 1, 4);
  }
  for (let i = 1; i <= 9; i++) {
    const [x, y] = spine((i + 0.5) / 10),
      lit = cos(sway * 2 - i * 0.74) > 0.48;
    dot(x, y, 2, 1);
    dot(x, y, 1, lit ? glow : 4);
  }
  for (let j = 0; j < 3; j++) {
    const x = -29 + 7 * j,
      y = 20 + 2 * sin(beat + j);
    line(x, 6, x - 5, y, 1, 0);
    line(x - 5, y, x + 4, y + 4, 1, 2);
    dot(x + 4, y + 4, 1, 4);
  }
  ball(-16, 2, 24, 12, 2);
  for (let j = 0; j < 4; j++) line(-24 + j * 6, -5, -19 + j * 6, 5, 1, 4);
  wing(1, true);
  wing(1, false);
  ball(-31, 0, 11, 11, 2);
  dot(-31, 0, 5, 0);
  dot(-31, 0, 3, mint);
  dot(-32, -1, 1, 5);
  c.save();
  c.translate(hx, hy);
  for (let j = 0; j < 3; j++) {
    const v = -26 + 12 * j + 2 * sin(sway + j);
    poly(0, 1, -12 + j * 6, 27, v, 12, 6 + j * 3);
    poly(j === 1 ? 4 : 3, 4, -10 + j * 6, 24, v, 12, 3 + j * 3);
    line(9, -6 + j * 6, 21, v, 0, 5);
  }
  ball(0, 0, 17, 14, 3);
  poly(0, -7, -3, -23, 1, -21, 9, -7, 14, 3, 9);
  poly(4, -8, -2, -21, 2, -19, 8, -7, 12, 3, 8);
  oval(-18, 3, 2, 1, 1);
  line(-20, 7, -8, 8, 0, 1);
  line(-8, 8, -5, 6, 0, 1);
  for (let j = 0; j < 2; j++) {
    const x = -5 + j * 11;
    line(x, -11, x + 7, -23, 2, 1);
    line(x, -12, x + 7, -23, 1, 4);
    line(x + 7, -23, x + 14, -28 - j * 3, 1, 5);
    line(x + 6, -22, x + 5, -30, 1, 4);
  }
  eye(-5, -3, 7, t, 7);
  for (let i = 0; i < 3; i++) dot(7 + i * 3, 3 - i * 2, 1, 5);
  for (let i = 0; i <= 38; i++) {
    const f = i / 38;
    dot(-16 - 8 * sin(f * PI * 1.6) + 10 * f, 6 + 25 * f + 5 * f * sin(4 * f - sway), 0, 4);
  }
  c.restore();
}
