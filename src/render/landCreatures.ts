import { ease } from './hazardLight.ts';
import { pixelBrush, tau } from './specimen.ts';

const { sin, cos, round, hypot, atan2, abs } = Math;
const ink = '#100f28';
type Point = [number, number];
type Palette = readonly [string, string, string, string];

// Grow each joint out from its attachment, keeping shared endpoints together.
function extend(base: Point, tip: Point, amount: number): Point {
  if (amount === 1) return tip;
  return [base[0] + (tip[0] - base[0]) * amount, base[1] + (tip[1] - base[1]) * amount];
}

function brushes(c: CanvasRenderingContext2D, offsetY = 0) {
  // The designs use a 180px square. Game sprites are centred at (0, 0).
  const brush = pixelBrush(c);
  const box = (x: number, y: number, w: number, h: number, color: string) =>
    brush.box(x - 90, y - 90 + offsetY, w, h, color);
  const oval = (x: number, y: number, w: number, h: number, color: string) =>
    brush.oval(x - 90, y - 90 + offsetY, w, h, color);
  const dot = (x: number, y: number, r: number, color: string) => brush.dot(x - 90, y - 90 + offsetY, r, color);
  function stroke(a: Point, b: Point, radius: number, color: string) {
    const n = Math.ceil(hypot(b[0] - a[0], b[1] - a[1])) || 1;
    for (let i = 0; i <= n; i++) dot(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, radius, color);
  }
  // Fill each scanline at native resolution, including the shared edges of facets.
  function facet(points: Point[], color: string) {
    const ys = points.map((p) => round(p[1]));
    for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
      const xs: number[] = [];
      points.forEach(([x], i) => {
        const j = (i + 1) % points.length;
        if (y < Math.min(ys[i], ys[j]) || y > Math.max(ys[i], ys[j])) return;
        if (ys[i] === ys[j]) xs.push(x, points[j][0]);
        else xs.push(x + ((points[j][0] - x) * (y - ys[i])) / (ys[j] - ys[i]));
      });
      const left = round(Math.min(...xs)),
        right = round(Math.max(...xs));
      if (xs.length) box(left, y, right - left + 1, 1, color);
    }
  }
  return { dot, oval, box, stroke, facet };
}

function echolov(c: CanvasRenderingContext2D, seconds: number, growth: number) {
  // The mantle settles onto its roots as the first stalk pushes upwards.
  const spread = ease((growth - 0.09) / 0.56);
  const { dot, oval, box, stroke } = brushes(c, round(-26 * (1 - spread)));
  const t = (tau * seconds) / 6,
    sway = round(2 * sin(t)),
    lift = round(1.5 * sin(2 * t));
  const plum = '#5e1837',
    berry = '#aa2d43',
    coral = '#ef5340',
    peach = '#ff9352';
  const rust = '#96251f',
    fire = '#ed5418',
    amber = '#ff9d24',
    sun = '#ffe186';
  const deep = '#063940',
    sea = '#007878',
    foam = '#21d5b0',
    mint = '#abffce';
  function root(i: number, back: boolean) {
    const u = i / 5,
      phase = 3 * t + i * 0.83 + (back ? Math.PI : 0);
    const step = Math.max(0, sin(phase));
    const reach = ease((growth - 0.07 - 0.1 * abs(u)) / 0.55);
    const hip: Point = [90 + u * (16 + 14 * spread) + sway, 118 + lift];
    const knee = extend(hip, [90 + u * 43 + 3 * cos(phase), 118 + 6 * abs(u) - step * 5 + (back ? -6 : 2)], reach);
    const toe = extend(
      knee,
      [90 + u * 61 + step * 4 * cos(phase), 144 - 8 * u * u - 8 * step - (back ? 10 : 0)],
      reach,
    );
    const joint: Point = [toe[0] - (u * 5 + 3) * reach, toe[1] - 6 * reach];
    for (const border of [true, false]) {
      stroke(hip, knee, border ? 6 : 4, border ? ink : back ? plum : berry);
      stroke(knee, joint, border ? 4 : 2, border ? ink : back ? plum : coral);
      stroke(joint, toe, border ? 2 : 1, border ? ink : back ? berry : coral);
    }
    if (!back) {
      stroke([hip[0], hip[1] - 3], [knee[0], knee[1] - 3], 1, coral);
      stroke([knee[0], knee[1] - 2], [joint[0], joint[1] - 2], 0, peach);
      dot(...knee, 2, peach);
      dot(...toe, 1, sun);
    }
  }
  for (let i = -5; i <= 5; i += 2) root(i, true);
  oval(90 + sway, 118 + lift, 24 + 14 * spread, 17, ink);
  oval(90 + sway, 117 + lift, 22 + 14 * spread, 15, plum);
  oval(90 + sway, 112 + lift, 18 + 14 * spread, 10, berry);
  function trumpet(base: number, cx: number, cy: number, r: number, lean: number, phase: number, onset: number) {
    const stem = ease((growth - onset) / 0.6);
    const bloom = ease((growth - onset - 0.11) / 0.57);
    r = round(r * (0.18 * stem + 0.62 * bloom + 0.2 * growth));
    if (r < 2) return;
    cx = base + (cx - base) * stem;
    cy = 115 + (cy - 115) * (0.8 * stem + 0.2 * growth);
    const listen = sin(t + phase);
    const angle = lean + 0.13 * listen,
      cs = cos(angle),
      sn = sin(angle);
    const x = round(cx + 4 * listen),
      y = round(cy + 2 * cos(t * 2 + phase));
    const endX = x - sn * r * 0.8,
      endY = y + cs * r * 0.8;
    for (let pass = 0; pass < 4; pass++)
      for (let i = 0; i <= 48; i++) {
        const u = i / 48,
          bend = sin(u * Math.PI);
        const px = base + sway + (endX - base - sway) * u + 7 * stem * bend * sin(phase + t);
        const py = 115 + lift + (endY - 115 - lift) * u;
        const w = round(r * (0.29 - 0.105 * bend + 0.17 * u * u));
        if (pass === 0) dot(px, py, w + 1, ink);
        if (pass === 1) dot(px, py, w, rust);
        if (pass === 2) dot(px - 1, py, Math.max(1, w - 2), fire);
        if (pass === 3) {
          if (i % 10 === 0) stroke([px - w + 1, py], [px + w - 1, py + 1], 0, rust);
          else box(px - w * 0.55, py, 2, 2, amber);
        }
      }
    const h = r * (0.48 + 0.06 * sin(2 * t + phase));
    // Local ear coordinates: the cone tapers to the stalk, the membrane faces out.
    for (let j = -r - 3; j < r * 1.6; j++)
      for (let i = -r * 1.5; i < r * 1.5; i++) {
        const a = (i * cs + j * sn) / r,
          b = (-i * sn + j * cs) / r;
        const v = (b * r) / h,
          dist = hypot(a, v);
        const depth = b - 0.14 * (1 - a * a);
        let color = '';
        if (depth >= 0 && depth < 0.88 && abs(a) < 1 - depth * 0.78) {
          const edge = a / (1 - depth * 0.78);
          color = abs(edge) > 0.91 ? ink : edge > 0.51 || depth > 0.77 ? rust : edge < -0.36 ? amber : fire;
          if (abs(edge) < 0.94 && sin(28 * depth) < -0.5) color = rust;
        }
        if (dist < 1.09) {
          color = dist > 1.015 ? ink : dist > 0.93 ? (v < -0.4 ? sun : amber) : dist > 0.81 ? fire : deep;
          if (dist < 0.72) {
            const radius = hypot(a, v - 0.42),
              ray = atan2(a, 0.42 - v);
            color = dist > 0.61 ? deep : radius < 0.23 ? mint : radius < 0.55 ? foam : sea;
            if (abs(sin(ray * 8)) < 0.2) color = radius < 0.65 ? mint : foam;
            if (abs(radius - (0.5 + 0.4 * sin(3 * t + phase))) < 0.043) color = mint;
          }
        }
        if (color) box(x + i, y + j, 1, 1, color);
      }
  }
  trumpet(106, 132, 64, 19, 0.43, 1.8, 0.21);
  trumpet(91, 70, 43, 29, -0.5, 0, 0.1);
  trumpet(70, 46, 87, 14, -0.38, 4, 0.32);
  for (let i = -5; i <= 5; i++) root(i, false);
}

const stone: Palette = ['#30234f', '#52457b', '#827cb0', '#bfc9ed'];
const distant: Palette = ['#281e41', '#49396a', '#70649d', '#a99ed8'];
const amber = '#ffac2d',
  bright = '#fff298';

function kamnezvon(c: CanvasRenderingContext2D, seconds: number, growth: number) {
  const { box, stroke, facet, dot, oval } = brushes(c);
  const t = (tau * seconds) / 6,
    x = 89 + round(2 * sin(t)),
    y = 88 + round(2 * cos(2 * t));
  const shell = ease((growth - 0.05) / 0.62);
  const veins = ease((growth - 0.44) / 0.48);
  function link(a: Point, b: Point, w: number, p: Palette, seam = false) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      len = hypot(dx, dy) || 1;
    const at = (u: number, v: number): Point => [
      a[0] + u * dx - (v * w * dy) / len,
      a[1] + u * dy + (v * w * dx) / len,
    ];
    stroke(a, b, w + 1, ink);
    const ridge = at(0.43, 0.34);
    facet([a, at(0.2, -1), at(0.68, -0.95), b, at(0.8, 1), at(0.22, 1)], p[0]);
    facet([a, at(0.2, -1), at(0.68, -0.95), b, ridge], p[1]);
    facet([a, ridge, b, at(0.78, 0.89), at(0.22, 1)], p[2]);
    facet([a, at(0.22, 1), at(0.45, 0.7)], p[3]);
    if (seam && veins > 0) {
      stroke(extend(at(0.48, 0), at(0.28, -0.85), veins), at(0.48, 0), 0, amber);
      stroke(at(0.48, 0), extend(at(0.48, 0), at(0.44, 0.8), veins), 0, amber);
    }
  }
  function leg(side: number, back: boolean, front = false) {
    const phase = t * 2 + (side < 0 ? Math.PI : 0) + (back ? Math.PI : 0);
    const step = Math.max(0, sin(phase));
    const p = back ? distant : stone;
    const target: Point = [front ? 86 : 90 + side * (back ? 60 : 54), front ? 145 : back ? 105 : 134];
    target[0] += round(4 * sin(2 * phase) * step);
    target[1] -= round(6 * step);
    const onset = back ? 0.17 : front ? 0.23 : 0.09;
    const reach = ease((growth - onset) / 0.52);
    const hip: Point = [x + (front ? 0 : side * (13 + 12 * shell)), y + (front ? 11 : back ? -8 : 7)];
    const knee = extend(
      hip,
      [
        front ? x + 3 * cos(t * 2) : x + side * (back ? 42 : 46) + 2 * cos(phase),
        (front ? 119 : back ? 49 : 95) - step * 4,
      ],
      reach,
    );
    const foot = extend(knee, target, ease((growth - onset - 0.07) / 0.52));
    const ankle: Point = [foot[0], foot[1] - 7 * reach];
    link(hip, knee, back ? 7 : 9, p, !back);
    link(knee, ankle, back ? 5 : 6, p, !back);
    dot(...knee, back ? 5 : 6, p[0]);
    dot(knee[0] - 1, knee[1] - 1, back ? 3 : 4, p[1]);
    stroke([knee[0] - 3, knee[1] - 2], [knee[0], knee[1] - 4], 1, p[2]);
    for (const dir of [-1, 0, 1]) {
      const toe: Point = [foot[0] + dir * 8 * reach, foot[1] - (dir ? 2 : 0)];
      stroke(ankle, toe, 3, ink);
      stroke(ankle, toe, 2, p[1]);
      dot(toe[0] - 1, toe[1] - 1, 1, p[3]);
    }
  }
  leg(-1, true);
  leg(1, true);
  const arm = ease((growth - 0.26) / 0.54);
  const claw = ease((growth - 0.39) / 0.5);
  const elbow = extend([x + 15, y], [x + 44, y - 12], arm);
  const wrist = extend(elbow, [137 + 3 * cos(t), 48 - 6 * sin(t)], claw);
  link([x + 22, y], elbow, 7, stone);
  link(elbow, wrist, 6, stone, true);
  const gem: Point = [wrist[0] + 5 * claw, wrist[1] - 19 * claw];
  for (const s of [-1, 1]) {
    const bend: Point = [wrist[0] + (s * 10 + 3) * claw, wrist[1] - 11 * claw];
    link(wrist, bend, 3, stone);
    link(bend, [gem[0] + s * 4 * claw, gem[1]], 2, stone);
  }
  const crystal = ease((growth - 0.53) / 0.47);
  if (crystal > 0) {
    const [gx, gy] = gem;
    facet(
      [
        [gx, gy - 8 * crystal],
        [gx + 5 * crystal, gy],
        [gx, gy + 7 * crystal],
        [gx - 5 * crystal, gy],
      ],
      '#0d9fc6',
    );
    facet(
      [
        [gx, gy - 8 * crystal],
        [gx, gy + 6 * crystal],
        [gx - 5 * crystal, gy],
      ],
      '#4ff6ee',
    );
    dot(gx - 1, gy - 3 * crystal, 1, '#e2ffff');
  }
  oval(x, y + 3, 24 + 16 * shell, 22, ink);
  oval(x, y + 3, 21 + 16 * shell, 20, stone[0]);
  const hub: Point = [x, y - 8];
  const rim: Point[] = [
    [-40, -4],
    [-28, -22],
    [-7, -31],
    [16, -26],
    [35, -14],
    [40, 3],
    [22, 15],
    [-9, 18],
    [-33, 11],
  ].map(([u, v]) => [x + u * (0.56 + 0.44 * shell), y + v * (0.72 + 0.28 * shell)]);
  rim.forEach((a, i) => {
    const b = rim[(i + 1) % rim.length];
    const ridge: Point = [(a[0] + b[0] + x) / 3, (a[1] + b[1] + y) / 3 - 8];
    facet([a, b, hub], stone[i < 4 ? 2 : 1]);
    facet([a, ridge, hub], stone[i < 4 ? 1 : 0]);
    stroke(a, b, 1, ink);
    stroke(a, hub, 1, stone[0]);
    stroke(a, hub, 0, i % 2 ? amber : ink);
    stroke(a, ridge, 0, stone[3]);
  });
  const pulse = (0.5 + 0.5 * cos(t * 3)) ** 4;
  const [hx, hy] = hub;
  oval(hx, hy, 8 + 6 * growth, 6 + 4 * growth, ink);
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5,
      r = 6 + growth * (4 + pulse * 3);
    const point = (angle: number, k: number): Point => [hx + k * sin(angle), hy - k * cos(angle) * 0.8];
    facet([hub, point(a - 0.48, 6), point(a, r), point(a + 0.48, 6)], '#d96219');
    facet([hub, point(a - 0.48, 6), point(a, r), point(a, 7)], pulse > 0.4 ? bright : amber);
    stroke(hub, point(a, r - 2), 0, amber);
  }
  box(hx - 1, hy - 1, 3, 3, bright);
  leg(-1, false);
  leg(1, false);
  leg(1, false, true);
}

export function drawLandCreature(c: CanvasRenderingContext2D, id: 'kamnezvon' | 'echolov', t: number, growth: number) {
  if (id === 'kamnezvon') kamnezvon(c, t, growth);
  else echolov(c, t, growth);
}
