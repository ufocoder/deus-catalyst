import { legPose } from './steps.ts';
import type { FormId } from '../game/formTraits.ts';
import type { SpecimenState } from './specimen.ts';

const branches = ['deepSinger', 'lightTrap', 'network', 'polyp', 'upright', 'fanWing', 'lightSail'] as const;
type Branch = (typeof branches)[number];
export function hasBranch(id?: FormId): id is Branch {
  return branches.some((branch) => branch === id);
}

// Before the niche, only a completed history knows which organs will develop.
// Negative values draw the four pre-niche portraits. The remaining landmarks
// follow the same adaptation clock as the live wildlife scene.
export function branchGrowth(b: readonly number[], growth: number, maturity: number) {
  if (b[27] == null) {
    for (let i = 16; i >= 13; i--) if (b[i] != null) return -0.99 + (i - 13) * 0.32;
    return undefined;
  }
  if (b[28] == null) return 0.04;
  if (growth < 0.31) return 0.04 + (0.14 * growth) / 0.31;
  if (growth < 0.49) return 0.18 + (0.14 * (growth - 0.31)) / 0.18;
  if (growth < 0.68) return 0.32 + (0.13 * (growth - 0.49)) / 0.19;
  return 0.45 + 0.55 * maturity;
}

export function branchPalette(id: Branch) {
  return id === 'lightSail'
    ? ['#092135', '#0e5c52', '#20ac7c', '#99ef89', '#ffffc1', '#ffac53']
    : id === 'upright' || id === 'fanWing'
      ? ['#30162a', '#763328', '#c45c31', '#ffad58', '#ffedaa', '#bcf08a']
      : id === 'deepSinger' || id === 'lightTrap'
        ? ['#111836', '#303e82', '#598dcd', '#a7e5ff', '#f4ffff', '#67ffea']
        : ['#0b1337', '#194388', '#108fa9', '#56e6ce', '#ddfff9', '#c6f57e'];
}

export function drawBranch(
  c: CanvasRenderingContext2D,
  id: Branch,
  t: number,
  g: number,
  p: { walking?: boolean; stepPhase?: number; portrait?: boolean; grip?: number; backView?: boolean; heavy?: boolean; palette?: string[]; emergence?: number } = {},
  reach?: SpecimenState['reach'],
) {
  const bud = 0.25 + 0.75 * g,
    limbGrowth = 0.4 + 0.6 * g;
  const { sin, cos, round, PI, sqrt } = Math;
  const [ink, shade, base, lit, tip, gem] = p.palette ?? branchPalette(id);
  const sides = [-1, 1];
  function oval(x: number, y: number, w: number, h: number, col: string) {
    c.fillStyle = col;
    x = round(x);
    y = round(y);
    h = Math.max(0, round(h));
    for (let i = -h; i <= h; i++) {
      let r = round(w * sqrt(Math.max(0, 1 - (i / (h || 1)) ** 2)));
      c.fillRect(x - r, y + i, r * 2 + 1, 1);
    }
  }
  const dot = (x: number, y: number, r: number, k: string) => oval(x, y, r, r, k);
  function pod(x: number, y: number, w: number, h: number, col = base) {
    oval(x, y, w + 1, h + 1, ink);
    oval(x, y, w, h, shade);
    oval(x, y - h * 0.17, w * 0.94, h * 0.79, col);
    oval(x - w * 0.13, y - h * 0.49, w * 0.72, h * 0.33, lit);
    oval(x - w * 0.23, y - h * 0.65, w * 0.32, h * 0.12, tip);
  }
  function arc(
    x: number,
    y: number,
    m: number,
    n: number,
    a: number,
    b: number,
    r: number,
    end = r,
    col = base,
    hi = lit,
  ) {
    const count = Math.ceil(Math.hypot(m - x, n - y) + Math.hypot(a - m, b - n)) || 1;
    for (let k = 0; k < 3; k++)
      for (let j = 0; j <= count; j++) {
        const u = j / count,
          v = 1 - u,
          X = x * v * v + 2 * m * u * v + a * u * u,
          Y = y * v * v + 2 * n * u * v + b * u * u,
          R = round(v * r + u * end);
        if (!k) dot(X, Y, R + 1, ink);
        else if (k === 1) dot(X, Y, R, col);
        else dot(X, Y - R * 0.45, Math.floor(R * 0.36), hi);
      }
  }
  function bulb(x: number, y: number, r: number, col = gem) {
    dot(x, y, r + 1, ink);
    dot(x, y, r, col);
    dot(x - 1, y - 1, r * 0.48, tip);
  }
  const wave = sin(t * 1.7);
  // Free-living juveniles. A complete feeding and locomotion apparatus for
  // each habitat, drawn directly on the native grid without a parent sprite.
  if (g < 0) {
    const instar = round((g + 0.99) / 0.32);
    const pulse = sin(3 * t);
    function ocellus(x: number, y: number) {
      dot(x, y, 7, ink);
      dot(x, y, 5, gem);
      dot(x, y, 4, ink);
      dot(x - 2, y - 2, 1, tip);
    }
    if (id === 'deepSinger') {
      // Swimming larva with lateral gills, a luminous chin and a forked tail.
      const bend = 8 + instar * 6;
      const back = (i: number) => bend * cos(i * 0.39) + 4 * sin(t * 3 - i * 0.52) - 5;
      for (const d of sides) arc(38, back(4), 54, back(4) + d * 15, 66, back(4) + d * 12 + pulse * 5, 7, 0);
      for (let i = 4; i >= -4; i--) {
        const x = i * 10,
          y = back(i),
          h = 17 - i * 2;
        if (i >= -2 && i <= instar) arc(x, y - 4, x + 4, y - h - 8, x + 11, y - h - 10 - instar * 2, 5, 0);
        pod(x, y, 14, h);
        bulb(x + 2, y, 2);
      }
      const y = back(-4);
      for (let d = 0; d <= instar; d++) {
        const a = -55 + d * 9 + pulse * 3,
          b = y + 25 + instar * 3 + d * 2;
        arc(-41, y + 8, -42 + d * 8, y + 23, a, b, 2, 0);
        bulb(a, b, 2);
      }
      pod(-41, y, 24, 17);
      arc(-59, y + 7, -47, y + 12, -39, y + 6, 1, 0, ink, ink);
      ocellus(-46, y - 2);
      for (let j = 0; j < 3; j++) arc(-30 + j * 5, y, -22 + j * 5, y + 7, -23 + j * 5, y + 15, 2, 0, shade, gem);
    } else if (id === 'network') {
      // Anchored ambush larva. The short sensory palps close over the mouth.
      for (const d of sides) {
        for (let i = 0; i < 3; i++) {
          const y = d * (14 + i * 10 + 4 * sin(t * 2 + i));
          arc(-14, 0, -38, y, -48 + i * 7, y, 4, 0);
          bulb(-48 + i * 7, y, 2);
        }
        const x = 34 + instar * 8,
          y = d * (12 + instar * 4 + pulse * 7);
        arc(-8, 0, 17, d * (38 + instar * 3), x, y, 11, 3);
        for (let j = 0; j < 2 + instar; j++) {
          const u = 0.33 + (j * 0.55) / (1 + instar),
            v = 1 - u;
          const a = -8 * v * v + 34 * u * v + x * u * u,
            b = d * (76 + 6 * instar) * u * v + y * u * u;
          arc(a, b, a, b - d * 9, a - 3, b - d * 13, 3, 0, lit, tip);
          bulb(a, b, 2);
        }
      }
      pod(-14, 0, 24, 23);
      // A single recessed sensory pit, oriented like the mature trap.
      oval(-13, 0, 11, 14, ink);
      for (const d of sides) bulb(-13, d * 5, 3, gem);
      if (instar === 3)
        for (let i = 0; i < 3; i++) arc(6 + 10 * i, -14, 9 + 10 * i, pulse, 6 + 10 * i, 12, 1, 0, shade, base);
    } else if (id === 'fanWing' || id === 'upright') {
      const tall = id === 'fanWing';
      if (tall) c.scale(-1, 1);
      const span = tall ? 30 : 18 - instar;
      const foot = 27 + instar * 5;
      for (const d of sides)
        for (let i = 0; i < (tall ? 3 : 1); i++) {
          const x = d * (span - 10 * i),
            k = x + d * ((tall ? 13 : 5) + (p.walking ? 3 * sin(t * 3 + i + d) : 0));
          arc(x, 0, k, 3, k, 16, 6, 4);
          arc(k, 16, k, foot, k - d * 6, foot, 4, 2);
          pod(k - d * 6, foot, 5, 2);
        }
      pod(0, 0, span + 6, 18);
      for (const d of sides) {
        if (tall) {
          if (d < 0) arc(-22, 0, -45, -18, -58, 2 + pulse * 5, 6, 0);
          for (let j = 0; j < instar; j++) pod(d * (6 + j * 8), -12 + j * 2, 6, 4);
        } else {
          const y = -9 + instar * 8 + pulse * 3;
          arc(d * 14, -6, d * 35, -13, d * 34, y, 5, 3);
          for (const j of [-1, 1]) arc(d * 34, y, d * 35, y + 4, d * 34 + j * 4, y + 7, 2, 0, lit, gem);
        }
      }
      const x = tall ? 32 + instar * 4 : 0,
        y = -17 - instar * 6 + pulse * 2;
      arc(tall ? 19 : 0, 0, x - 6, y + 9, x, y, 10, 7);
      pod(x, y, 17, 12);
      if (tall) {
        arc(x + 8, y + 2, x + 18, y + 3, x + 21, y + 7, 5, 2);
        ocellus(x + 6, y);
      } else for (const d of sides) ocellus(x + d * 8, y);
      if (tall) {
        oval(-3, 7, 18, 3, lit);
      } else {
        for (const d of sides) arc(0, 9, 7 * d, 8, 12 * d, 1, 2, 1, shade, lit);
      }
    } else {
      const root = id === 'polyp',
        sail = id === 'lightSail';
      for (const d of sides) {
        for (let i = 0; i < 3; i++) {
          const x = d * (12 + i * 9 + 4 * sin(t + i)),
            y = 37 - i * 6;
          arc(d * 6, 8, x + 5 * d, 24, x, y, 5, 1);
          if (!root) bulb(x, y, 2);
        }
        if (root) {
          for (let j = 0; j < (instar >= 2 ? 2 : 1); j++) {
            const x = d * (31 - 8 * j + instar * 3),
              y = 8 - j * 20;
            arc(0, y, x, y + 9, x, y - 9, 6, 3);
            for (const i of [-1, 0, 1]) {
              const a = x + i * 8 + pulse * 3,
                b = y - 23 + 4 * i * i;
              arc(x, y - 9, x, b, a, b, 3, 1);
              bulb(a, b, 4);
            }
          }
        } else {
          for (let i = 0; i < 4 + instar; i++) {
            const a = 0.25 + (i * 1.15) / (3 + instar),
              r = 35 + instar * (sail ? 6 : 1) + 5 * sin(2 * t + i * 0.6 + d);
            const x = d * (8 + r * sin(a)),
              y = -r * cos(a);
            arc(0, 5, x * 0.65, y + 10, x, y, sail ? 10 : 4, sail ? 5 : 1);
            bulb(x, y, 2);
          }
        }
      }
      for (let i = 3; i >= 0; i--) pod(0, 14 - i * 10, (root ? 14 : 20) - i, 10);
      pod(0, -12, root ? 14 : 22, 13);
      if (root) {
        for (let i = -1; i <= 1; i++) {
          arc(0, -18, i * 9, -24, i * 10, -33 - instar * 4 + pulse * 3, 4, 2);
          bulb(i * 10, -33 - instar * 4 + pulse * 3, 4);
        }
      } else if (!sail) {
        oval(0, -12, 12, 8, ink);
        for (let i = -2; i <= 2; i++) oval(i * 4, -12, 1, 4 + instar - Math.abs(i), gem);
      } else {
        oval(0, -10, 13, 5, shade);
        oval(0, -10, 10, 2, gem);
      }
    }
    return;
  }
  if (id === 'polyp') {
    for (const d of sides)
      for (let i = 0; i < 3; i++) arc(0, 44, d * (9 + i * 6), 57 - i * 4, d * (14 + i * 10), 65 - i * 3, 6, 1);
    const axis = (y: number) => (7 * sin(t * 1.45 + y * 0.04) * (55 - y)) / 110;
    for (let j = 0; j < 2 + Math.floor(g * 1.99); j++) {
      const y = 30 - j * 30;
      for (const d of sides) {
        const f = sin(t * 1.7 - j * 0.8 + d),
          x = axis(y) + d * (54 - j * 11 + 4 * f) * (0.47 + 0.53 * g),
          h = y - 17 + 6 * f;
        arc(axis(y), y, x * 0.9, y + 8, x, h, 6, 3);
        for (let i = -1; i <= 1; i++) {
          const u = x + i * (10 + f * 2),
            v = h - 16 + 4 * Math.abs(i) + f * 3;
          arc(x, h, u, h - 4, u, v, 3, 1);
          pod(u, v, 5, 6);
          oval(u, v - 4, 5, 2, gem);
          dot(u, v - 5, 1, tip);
        }
      }
    }
    for (let i = 0; i < 10; i++) {
      let y = 49 - i * (7 + 3 * g);
      pod(axis(y), y, 12 - i * 0.48, 10);
      dot(axis(y) + 3, y, 2, sin(t * 4 + i) > 0.3 ? gem : shade);
    }
    c.translate(0, round(27 * (1 - g)));
    for (let i = -2; i <= 2; i++) {
      let x = axis(-42) + i * 7;
      arc(axis(-42), -42, x, -52, x + wave * 4, -65 + Math.abs(i) * 4, 3, 1);
      bulb(x + wave * 4, -65 + Math.abs(i) * 4, 3);
    }
  }
  if (id === 'deepSinger') {
    const beat = (t * PI) / 2,
      nod = round(3 * sin(beat)),
      bite = round(4 * (p.grip == null ? Math.max(0, cos(beat * 2)) ** 3 : 1 - p.grip));
    // A wave travels down the neck, through the belly and out to the tail.
    // Trace an elliptical arc. The ripple moves mostly along its normal so
    // the belly stays round even when the head and tail move in opposition.
    const spine = (u: number) => {
      const angle = 2.98 * u - 1.51;
      const ripple = sin(beat - 5 * u);
      const depth = 36 + 27 * g;
      return [
        10 + (52 + 3 * u * ripple) * sin(angle),
        -21 - 9 * g + depth * (cos(angle) - cos(1.51)) + (3 + 3 * u) * ripple,
      ];
    };
    const radius = (u: number) => 3 + 8 * (1 - u) + 6 * sin(PI * u) ** 3;
    function point(u: number, v: number): [number, number] {
      const [x, y] = spine(u),
        [a, b] = spine(u + 0.001),
        r = (v * radius(u)) / Math.hypot(a - x, b - y);
      return [x + (y - b) * r, y + (a - x) * r];
    }
    function blade(x: number, y: number, dx: number, dy: number, w: number, bend: number, col = base, tail = false) {
      for (let pass = 0; pass < 3; pass++)
        for (let i = 0; i <= 60; i++) {
          const u = i / 60,
            X = x + dx * u + (tail ? (2 - dx) * u * (1 - u) : 0),
            Y = y + dy * u + bend * sin(u * PI),
            r = round(w * (0.3 * (1 - u) + sin(PI * u) ** 0.8));
          if (pass === 0) dot(X, Y, r + 1, ink);
          if (pass === 1) dot(X, Y, r, col);
          if (pass === 2) dot(X, Y - r * 0.55, r * 0.24, lit);
        }
    }
    const [tx, ty] = spine(1);
    for (let j = -1; j <= 1; j++) {
      const x = tx + 10 * j - 3 + 6 * cos(beat - 1),
        y = ty - 27 * limbGrowth + j * 5 + 5 * cos(beat - j);
      blade(tx, ty, x - tx, y - ty, 4, 2 * j, shade, true);
      arc(x, y, x + 7, y - 7, x + 4 + 5 * cos(beat + j), y - 13, 1, 0, base, gem);
      bulb(x + 4 + 5 * cos(beat + j), y - 13, 2);
    }
    for (let i = 0; i < 4 + Math.floor(5.9 * g); i++) {
      const u = 0.06 + i * 0.092,
        [x, y] = point(u, -0.68);
      const h = bud * (12 + 8 * sin(PI * u) + 2 * cos(beat - i * 0.4));
      blade(x, y, bud * (12 + 6 * sin(PI * u) - 25 * Math.max(0, (u - 0.53) / 0.34)), -h, 4.4 - i * .2, 3, shade);
    }
    for (const u of [0.26, 0.61]) {
      const [x, y] = spine(u);
      blade(x, y, -21, 23 + 5 * sin(beat - u * 6), 5, 5, shade);
    }
    // Composite the entire outline before painting each stripe.
    for (const [offset, width, color] of [
      [0, 1.08, ink],
      [0, 0.99, shade],
      [-0.2, 0.77, base],
      [0.53, 0.39, lit],
      [0.65, 0.18, tip],
    ] as const) {
      for (let i = 0; i <= 200; i++) {
        const u = i / 200;
        dot(...point(u, offset), round(radius(u) * width), color);
      }
    }
    // A single row of photophores along the flank.
    for (let i = 0; i < 10; i++) {
      const u = .09 + i * .087, [x, y] = point(u, -.12);
      const pulse = Math.max(0, cos(beat * 2 - u * 7));
      dot(x, y, 2, shade);
      dot(x, y, pulse > .5 ? 2 : 1, gem);
      if (pulse > .7) dot(x - 1, y - 1, 1, tip);
    }
    for (const u of [0.64, 0.32]) {
      const [x, y] = point(u, 0.28),
        f = sin(beat * 2 - u * 9);
      for (let i = 2; i >= 0; i--)
        blade(x, y, (15 + i * 8) * limbGrowth, (32 - i * 6 + f * 6) * limbGrowth, 5, 5, i === 1 ? base : shade);
    }
    c.save();
    c.translate(-46, -24 - round(9 * g) + nod);
    for (let j = 0; j < 1 + Math.floor(1.99 * g); j++) {
      const a = -9 + j * 9 + 5 * sin(beat - j),
        b = 20 + 24 * g - 5 * j + 4 * sin(beat + j);
      arc(-1, 11, -13 + j * 3, 32, a, b, 2, 0, base, gem);
      bulb(a, b, 2);
    }
    for (let j = 0; j < (g < 0.3 ? 1 : 2); j++) {
      const x = 5 + j * 11,
        y = -9 + j * 3;
      arc(x, y, x + 7 * bud, y - 16 * bud, x + 25 * bud, y - 24 * bud, 6, 2, base, lit);
      arc(x + 25 * bud, y - 24 * bud, x + 29 * bud, y - 25 * bud, x + 36 * bud, y - 36 * bud, 2, 0, lit, tip);
    }
    for (let i = 0; i < 3; i++) blade(9, -6 + i * 5, 25 - i * 3, -8 + i * 7, 5, -2, shade);
    pod(0, 0, 21, 17);
    arc(-4, 9, -14, 19 + bite, -28, 13 + bite, 7, 3, base, lit);
    oval(-19, 11, 14, 3 + bite, ink);
    arc(-8, 0, -18, 6, -32, 7, 9, 5, base, lit);
    oval(-31, 5, 6, 5, base);
    oval(-32, 4, 2, 1, ink);
    for (let j = 0; j < 3; j++) oval(-27 + 6 * j, 11 - j, 1, 2, tip);
    const blink = p.portrait ? 1 : Math.min(1, Math.abs(((t + 0.2) % 4) - 2) * 9);
    oval(-5, -3, 10, 7 * blink, ink);
    if (blink > 0.2) {
      oval(-7, -3, 6, 5 * blink, gem);
      oval(-8, -3, 2, 5 * blink, ink);
      dot(-10, -5, 1, tip);
    }
    arc(-16, -7, -5, -8, 8, -15, 2, 1, lit, tip);
    for (let i = 0; i < 3; i++) arc(6 + i * 4, -4, 12 + i * 4, 2, 9 + i * 4, 8 + i, 2, 0, shade, gem);
    const lureX = -30 + 4 * sin(beat), lureY = 30 + 4 * sin(beat * 2);
    arc(-24, 14, -39, 24, lureX, lureY, 1, 0, base, gem);
    bulb(lureX, lureY, 3 + round(cos(beat * 2)));
    c.restore();
  }
  if (id === 'upright') drawUpright();
  if (id === 'fanWing') {
    // Opposite tripods support a high trunk. A travelling bend runs up the neck.
    const phase = t / 3,
      beat = 2 * PI * phase,
      bob = 1.4 * cos(beat * 2);
    const hip = -5 + bob;
    function rod(x: number, y: number, a: number, b: number, near: boolean) {
      const n = Math.ceil(Math.hypot(a - x, b - y));
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          X = round(x + (a - x) * u),
          Y = round(y + (b - y) * u);
        c.fillStyle = near ? shade : '#56243a';
        c.fillRect(X - 1, Y, 3, 1);
        c.fillStyle = near ? (u < 0.22 ? lit : '#ec884d') : '#a55244';
        c.fillRect(X, Y, 1, 1);
      }
    }
    for (const near of [false, true])
      for (const j of [-1, 0, 1]) {
        const cycle = !p.walking ? .31 : (phase + ((j === 0) === near ? 0 : 0.5) + 1) % 1;
        const u = Math.max(0, (cycle - 0.62) / 0.38),
          lift = sin(PI * u) ** 2;
        const stride = cycle < 0.62 ? 1 - (2 * cycle) / 0.62 : -cos(PI * u);
        const x = j * 16 + (near ? -3 : 3) + 7,
          y = hip + j * 2;
        const a = j * 23 + (near ? -5 : 5) + 7 - 8 * stride,
          b = (near ? 75 : 70) * limbGrowth - 8 * lift;
        const dx = a - x,
          dy = b - y,
          len = Math.hypot(dx, dy);
        const reach = (near ? 83 : 78) * limbGrowth - 2 * j;
        const offset = 0.5 * sqrt(Math.max(0, reach * reach - len * len));
        const bend = j < 0 ? -1 : 1;
        const kx = (a + x) / 2 + (bend * offset * dy) / len,
          ky = (b + y) / 2 - (bend * offset * dx) / len;
        rod(x, y, kx, ky, near);
        rod(kx, ky, a, b - 3, near);
        arc(
          x,
          y,
          x + (kx - x) * 0.18,
          y + 6,
          x + (kx - x) * 0.4,
          y + (ky - y) * 0.4,
          4,
          1,
          near ? base : shade,
          near ? lit : base,
        );
        dot(kx, ky, 2, shade);
        dot(kx, ky - 1, 1, near ? lit : base);
        oval(a, b - 2, 2, 4, near ? base : shade);
        oval(a - 2, b + 1, 4, 1, near ? lit : base);
      }
    c.translate(0, round(bob));
    const tail = sin(beat - 0.4);
    arc(24, -14, 48, -17 + tail * 7, 48 + tail * 9, 8, 3, 0);
    for (let i = -1; i <= 1; i++)
      arc(48 + tail * 9, 7, 48 + i * 6 + tail * 9, 13, 44 + i * 5 + tail * 9, 19 - i * i * 3, 2, 0, lit, gem);
    for (let i = 0; i < 4; i++) {
      const x = -8 + 9 * i;
      arc(x, -16, x + 6, -27, x + 12, -34 + i * 3 + 2 * sin(beat + i * 0.3), 5, 0, shade, lit);
    }
    pod(7, -14, 27, 13);
    for (const x of [-10, 6, 22]) pod(x, -8 + x * 0.1, 8, 8);
    const neck = (u: number) => [
      -9 - 19 * limbGrowth * u + 4 * sin(2 * PI * u) + 3 * u * sin(beat - u),
      -14 - 49 * bud * u + 2 * u * cos(beat - u),
    ];
    for (let pass = 0; pass < 4; pass++)
      for (let i = 0; i <= 70; i++) {
        const u = i / 70,
          [x, y] = neck(u),
          r = round(4 + 8 * (1 - u) ** 2);
        if (!pass) dot(x, y, r + 1, ink);
        if (pass === 1) dot(x, y, r, shade);
        if (pass === 2) dot(x - 1, y, r - 1, base);
        if (pass === 3) dot(x - r + 2, y, 1, lit);
      }
    for (let i = 0; i < Math.ceil(6 * g); i++) {
      const [x, y] = neck(0.13 + 0.135 * i);
      oval(x, y, 3 - i * 0.24, 2, shade);
      dot(x + 1, y, 1, i % 2 ? lit : gem);
    }
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 5; i++) {
        const x = -4 + i * 6 + j * 3,
          y = -20 + j * 6 + i * 0.6;
        oval(x, y, 2, 2, shade);
        dot(x - 1, y - 1, 1, lit);
      }
    const [hx, hy] = neck(1);
    for (let j = 0; j < Math.ceil(3 * g); j++) {
      const x = hx + 5 + 7 * j,
        y = hy - 14 + 3 * j + sin(beat + j);
      arc(hx, hy - 3, x - 3, hy - 10, x, y, 2, 0, base, lit);
      bulb(x, y, 2, gem);
    }
    arc(hx, hy, hx - 12, hy + 1, hx - 21, hy + 7, 9, 5);
    pod(hx - 3, hy, 12, 10);
    const ex = hx - 6,
      ey = hy - 1;
    const lid = round(4 * Math.min(1, Math.abs(((t + 0.3) % 3) - 1.5) * 8));
    oval(ex, ey, 6, lid + 1, shade);
    oval(ex, ey, 5, lid, ink);
    if (lid > 0) {
      oval(ex, ey, 4, lid - 1, '#55dbca');
      oval(ex - 1, ey, 1, lid, ink);
      if (lid > 2) dot(ex - 2, ey - 2, 1, tip);
    }
    for (let i = 0; i < 3; i++) dot(hx + 1 + i * 2, hy + 3 - i, 1, lit);
    oval(hx - 21, hy + 7, 5, 3, shade);
    for (let j = 0; j < 2; j++)
      arc(hx - 22 + 5 * j, hy + 8, hx - 25 + 5 * j, hy + 13, hx - 22 + 6 * j + sin(beat) * 2, hy + 16, 1, 0, lit, gem);
  }
  if (id === 'network') {
    const phase = (t % 4) / 4;
    const ease = (u: number) => {
      u = Math.min(1, Math.max(0, u));
      return u * u * (3 - 2 * u);
    };
    const shut = ease((phase - 0.4) / 0.11) - ease((phase - 0.72) / 0.25),
      open = 1 - shut;
    const mid = (u: number) => 4 * sin(PI * 2 * phase - u * 2);
    const jaw = (u: number, d: number) => [-35 + 91 * u, mid(u) + d * (4 + open * (23 * u + 20 * sin(PI * u)))];
    for (const d of sides) {
      for (let j = 0; j < 3; j++) {
        const y = d * (7 + j * 11 + 4 * sin(phase * PI * 2 + j));
        arc(-39, 0, -68, y * 0.4, -74 + j * 4, y, 5, 0, j === 1 ? base : shade, lit);
      }
    }
    // The catch moves with its thread as the two valves lock.
    const pos = 0.78 - 0.71 * ease((phase - 0.44) / 0.28);
    for (let j = 0; j < 4 + Math.floor(4.99 * g); j++) {
      const u = 0.18 + (j * 0.108 * 8) / (4 + Math.floor(4.99 * g));
      const [x, y] = jaw(u, -1);
      for (const d of sides) {
        const [a, b] = jaw(u + 0.077 * d, 1);
        arc(x, y, x - 9 - 13 * shut, mid(u), a, b, 0, 0, base, j % 2 ? base : lit);
      }
    }
    if (phase < 0.72) {
      const x = -35 + 91 * pos + 36 * (1 - ease(phase / 0.4)),
        y = mid(pos) + open * 3 * sin(phase * 31);
      bulb(x, y, 3, '#ffb96a');
      dot(x + 5, y - 2, 1, '#ffb96a');
      dot(x + 5, y + 2, 1, '#ffb96a');
    }
    for (const d of sides) {
      for (let i = 0; i < 10; i++) {
        const u = i / 10,
          [x, y] = jaw(u, d),
          [a, b] = jaw(u + 0.1, d);
        arc(x, y, x, y, a, b, 6, 6, shade, lit);
        const z = sin(PI * u);
        arc(x, y, x - 4, y + d * (7 + 9 * z), x - 12 * z, y + d * bud * (10 + 14 * z), 6, 1, base, lit);
        dot(x, y, 2, cos(t * 3 + i * 0.62) > 0.35 ? gem : tip);
        if (i > 2 && i < 3 + 7 * g)
          arc(x + 3, y - d * 3, x + 4, y - d * 6, x + 1, y - d * (6 + 5 * open), 2, 0, lit, tip);
      }
      const [x, y] = jaw(1, d);
      arc(x, y, x + 13, y + d * 4, x + 14, y - d * (6 + 12 * open), 6, 0, lit, tip);
    }
    pod(-37, mid(0), 22, 20);
    oval(-32, mid(0), 13, 14, ink);
    for (let i = -1; i <= 1; i++) bulb(-29 - i * i * 4, i * 8 + mid(0), 3, shut > 0.7 ? tip : gem);
  }
  if (id === 'lightTrap') {
    const beat = (PI * t) / 2;
    // The two combs fold in succession, carrying suspended particles inward.
    for (const d of sides) {
      const phase = beat + d * 0.62,
        spread = 0.77 + 0.23 * sin(phase);
      for (let i = 0; i < 3; i++) {
        const x = d * (18 + i * 9 + 3 * sin(phase + i)),
          y = 45 - i * 9;
        arc(d * 7, 24 - i * 6, d * (27 + i * 8), 22 - i * 6, x, y, 4, 1, shade, base);
        arc(x, y, x + d * 2, y + 7, x - d * 6, y + 9, 2, 0, lit, tip);
      }
      const rib = (f: number, u: number): [number, number] => {
        const a = 0.23 + f * 1.14 * spread + 0.07 * cos(phase);
        const r = (53 + 16 * sin(f * PI) + 4 * cos(phase + f * 3)) * u * limbGrowth;
        return [
          d * (9 + r * sin(a) + 7 * sin(u * PI) * spread),
          2 - r * cos(a) - 6 * sin(u * PI) + 4 * u * u * sin(phase - f * 3),
        ];
      };
      for (let j = 0; j <= 12; j++) {
        if (j % 3 && g < j / 15) continue;
        const f = j / 12;
        for (let i = 0; i <= 64; i++) {
          const u = i / 64,
            [x, y] = rib(f, u);
          dot(x, y, j % 3 === 0 ? 2 : 1, ink);
          dot(x, y, j % 3 === 0 ? 1 : 0, j % 3 === 0 ? base : lit);
        }
      }
      for (let j = 0; j <= 12; j++) {
        if (j % 3 && g < j / 15) continue;
        const f = j / 12;
        for (let i = 0; i <= 64; i++) {
          const u = i / 64,
            [x, y] = rib(f, u);
          dot(x, y, j % 3 === 0 ? 1 : 0, j % 3 === 0 ? gem : lit);
          if (i > 10 && i % 9 === 0 && j < 12) {
            const [a, b] = rib(f + 1 / 12, u);
            dot((x + a) / 2, (y + b) / 2, 0, lit);
          }
        }
        const [x, y] = rib(f, 1);
        if (j % 3 === 0) bulb(x, y, 2, gem);
        else dot(x, y, 1, tip);
        if (j % 4 === 0) {
          const food = 1 - ((phase / (PI * 2) + j * 0.17 + 2) % 1);
          dot(...rib(f, food), 1, '#ffde87');
        }
      }
      const [x, y] = rib(1, 1);
      arc(d * 8, 6, d * 35, -2, x, y, 6, 1, base, lit);
    }
    for (let i = 3; i >= 0; i--) {
      const w = 17 - i * 3,
        y = 10 + 10 * i;
      pod(0, y, w, 12);
      oval(0, y + 3, w * 0.5, 2, shade);
      dot(0, y + 3, 1, gem);
    }
    pod(0, 0, 19, 15);
    oval(0, -2, 14, 9, ink);
    for (let i = -3; i <= 3; i++) {
      const h = round(6 - i * i * 0.4 + sin(beat + i * 0.7));
      oval(3 * i, -1, 1, h, i % 2 ? gem : lit);
    }
    for (const d of sides) arc(5 * d, 12, 17 * d, 6, 17 * d, -8, 3, 1, shade, tip);
  }
  if (id === 'lightSail') {
    c.translate(0, -6);
    // Retain the three paired collecting threads of the free-swimming larva.
    for (const d of sides) for (let j = 0; j < 3; j++) {
      const i = d * (j + .5);
      const x = i * 12 + sin(t + i) * 5;
      const y = 47 + 15 * g - j * (4 + 4 * g);
      arc(i * 5, 10, i * 16, 29 + 16 * g, x, y, 3, 1, shade, gem);
      bulb(x, y, 2);
    }
    for (let x = -70; x <= 70; x++) {
      const f = x / 70,
        y = -18 - 22 * bud * f * f + 8 * f * wave + 4 * sin(11 * f + t),
        h = (1 - f * f) * (41 + 4 * wave);
      c.fillStyle = ink;
      c.fillRect(x, round(y) - 1, 1, round(h) + 4);
      c.fillStyle = base;
      c.fillRect(x, round(y), 1, round(h) + 1);
      c.fillStyle = shade;
      c.fillRect(x, round(y + h * 0.45), 1, round(h * 0.5));
      dot(x, y, 1, lit);
    }
    for (let i = -6; i <= 6; i++) {
      if (i % 2 && g < Math.abs(i) / 6) continue;
      const f = i / 6,
        x = 70 * f,
        y = -18 - 22 * bud * f * f + 8 * f * wave + 4 * sin(11 * f + t);
      arc(0, 17, x * 0.8, 13 - f * f * 19, x, y, 2, 0, base, lit);
      bulb(x, y, 2, tip);
    }
    pod(0, 19, 17, 12);
    oval(0, 18, 11, 3, gem);
  }
  function drawUpright() {
    const [skin, light, gleam, pigment] = [base, lit, tip, gem],
      age = g,
      heavy = p.heavy;
    const box = (x: number, y: number, w: number, h: number, col: string) => {
      c.fillStyle = col;
      c.fillRect(round(x), round(y), round(w), round(h));
    };
    const breath = Math.round(Math.sin(t * 2));
    const gaze = Math.round(Math.sin(t * 0.9) * 2);
    const blink = !p.portrait && Math.cos(t * 1.65) > 0.993;

    // Taper each limb between its joints, keeping the feet planted.
    function limb(x: number, y: number, u: number, v: number, start: number, end: number) {
      const steps = Math.ceil(Math.hypot(u - x, v - y));
      for (let i = 0; i <= steps; i++) {
        const f = i / steps;
        const r = Math.round(start + (end - start) * f);
        const px = x + (u - x) * f;
        const py = y + (v - y) * f;
        box(px - r, py, 2 * r + 1, 2, ink);
        box(px - r + 1, py, 2 * r - 1, 1, shade);
        box(px - r + 1, py, r, 1, skin);
        box(px - r + 1, py, 1, 1, light);
      }
    }

    c.save();
    const kneeY = 10 + Math.round(18 * age),
      footY = 22 + Math.round(36 * age);
    oval(0, footY + 2, 29, 4, '#03091988');
    for (const side of [-1, 1]) {
      const { shift, lift, bend } = legPose(side, p.stepPhase ?? (p.walking ? t * 1.5 : undefined));
      {
        const knee = side * (heavy ? 16 : 12) + bend;
        limb(side * 5, 2, knee, kneeY - lift * .55, 5, 3);
        limb(knee, kneeY - lift * .55, side * 14 + shift, footY - lift - 2, 3.5, 2.5);
        oval(knee, kneeY - lift * .55, 3, 4, skin);
        oval(knee - 1, kneeY - lift * .55 - 2, 1, 1, light);
        oval(side * 17 + shift, footY - lift, 7, 3, ink);
        oval(side * 17 + shift, footY - lift - 1, 6, 2, skin);
      }
      if (reach && side > 0) {
        const { x, y } = c.getTransform().inverse().transformPoint(reach);
        limb(11, -28 + breath, (11 + x) / 2 - 4, y / 2 - 5, 4, 3);
        limb((11 + x) / 2 - 4, y / 2 - 5, x, y, 3, 2);
        oval(x, y, 4, 4, skin);
        for (let i = -1; i <= 1; i++) dot(x + 3, y + i * 3, 1, light);
        continue;
      }
      const wrist = side * (21 + Math.round(2 * Math.sin(t * 1.7 + side))) - shift * .65;
      limb(side * 11, -28 + breath, side * 17, -6, 4, 2.5);
      limb(side * 17, -6, wrist, 13 + breath, 3, 2);
      oval(wrist, 16 + breath, 3, 4, skin);
      for (const digit of [-1, 0, 1]) {
        const length = digit === -side ? 20 : digit === 0 ? 25 : 23;
        box(wrist + digit * 3 - 1, 17 + breath, 2, length - 17, light);
        dot(wrist + digit * 3 - 1, length + breath, 1, pigment);
      }
    }

    oval(0, 2, 9, 6, shade);
    oval(0, -6, 6, 12, shade);
    oval(-1, -7, 4, 10, skin);
    c.translate(0, breath - round(8 * g));
    pod(0, -13, 10, 16);
    for (const d of sides) {
      oval(d * 11, -18, 4, 7, skin);
      oval(d * 11, -21, 3, 3, light);
      arc(d * 11, -19, d * 8, -8, d * 3, -6, 3, 1, base, lit);
      for (let i = 0; i < Math.ceil(g * 3); i++) dot(d * (10 - i * 2), -21 + i * 3, 1, pigment);
    }
    arc(0, -34, 0, -29, 0, -22, 4, 4, base, lit);
    for (let i = 0; i < 3; i++) oval(0, -18 + i * 4, 2 - i * 0.45, 1, pigment);
    if (p.backView) {
      pod(0, -46, 15, 17);
      c.restore();
      return;
    }
    c.translate(gaze, 0);
    oval(0, -46, 15, 17, ink);
    oval(0, -47, 14, 15, skin);
    oval(-2, -52, 11, 9, light);
    oval(-4, -58, 5, 1, gleam);
    oval(0, -40, 11, 10, shade);
    oval(0, -37, 8, 5, skin);
    for (const side of [-1, 1]) {
      oval(side * 7, -44, 6, blink ? 1 : 5, '#081222');
      if (!blink) {
        oval(side * 7 + gaze, -44, 2, 3, pigment);
        dot(side * 7 + gaze - 1, -46, 1, gleam);
      }
      box(side * 8, -38, 2, 1, pigment);
    }
    oval(0, -35, 3, 1, shade);
    c.restore();
  }
}
